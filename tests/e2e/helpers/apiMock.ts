import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page, Request, Route } from '@playwright/test';

const fixturesRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../fixtures',
);

function loadJson<T>(relativePath: string): T {
    const fullPath = path.join(fixturesRoot, relativePath);
    return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
}

const presetsAvianart = loadJson<object>('api/presets-avianart.json');
const presetKeysanity = loadJson<object>('api/preset-keysanity.json');
const tabsDrUnstable = loadJson<object>('api/tabs-DRUnstable.json');
const spritesArray = loadJson<object>('api/sprites-array.json');
const mmmmtabs = loadJson<object>('api/mmmmtabs.json');
const generateQueued = loadJson<object>('api/generate-queued.json');
const seedGenerating = loadJson<object>('seeds/Cfu6NPAt0-generating.json');
const seedComplete = loadJson<object>('seeds/Cfu6NPAt0-complete.json');
const seedCurrent = loadJson<object>('seeds/current.json');

export type ApiMockState = {
    generatePosts: Array<{ url: string, body: unknown }>
    escapedGeneratePosts: string[]
    permPollCount: number
    /** After a generate POST, the next GET perm returns in-progress once. */
    pendingGeneratingPolls: number
};

function isApiRequest(url: string): boolean {
    try {
        const parsed = new URL(url);
        if(parsed.hostname === 'api.avianart.games') {
            return true;
        }
        return parsed.pathname.includes('/v1/');
    } catch {
        return false;
    }
}

function apiPath(url: string): string {
    const parsed = new URL(url);
    if(parsed.hostname === 'api.avianart.games') {
        return parsed.pathname.replace(/^\/v1\/?/, '').replace(/\/$/, '');
    }
    const marker = '/v1/';
    const idx = parsed.pathname.indexOf(marker);
    if(idx === -1) {
        return '';
    }
    return parsed.pathname.slice(idx + marker.length).replace(/\/$/, '');
}

async function fulfillJson(route: Route, body: object, status = 200): Promise<void> {
    await route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
    });
}

/**
 * Intercept every `/v1/**` (and any direct api.avianart.games) call.
 * Generate POSTs are always mocked — never continued to the network.
 */
export async function installApiMocks(page: Page): Promise<ApiMockState> {
    const state: ApiMockState = {
        generatePosts: [],
        escapedGeneratePosts: [],
        permPollCount: 0,
        pendingGeneratingPolls: 0,
    };

    const handleApi = async (route: Route, request: Request) => {
        const method = request.method().toUpperCase();
        const url = request.url();
        const routePath = apiPath(url);

        if(method === 'POST' && routePath.startsWith('generate')) {
            let body: unknown = null;
            try {
                body = request.postDataJSON();
            } catch {
                body = request.postData();
            }
            state.generatePosts.push({ url, body });
            state.pendingGeneratingPolls = 1;
            // Never continue — a continue here would queue a real seed.
            await fulfillJson(route, generateQueued);
            return;
        }

        if(method === 'GET' && routePath === 'presets/avianart') {
            await fulfillJson(route, presetsAvianart);
            return;
        }

        if(method === 'GET' && routePath.startsWith('preset/')) {
            await fulfillJson(route, presetKeysanity);
            return;
        }

        if(method === 'GET' && routePath.startsWith('tabs/')) {
            await fulfillJson(route, tabsDrUnstable);
            return;
        }

        if(method === 'GET' && routePath === 'sprites') {
            await fulfillJson(route, spritesArray);
            return;
        }

        if(method === 'GET' && routePath === 'mmmmtabs') {
            await fulfillJson(route, mmmmtabs);
            return;
        }

        if(method === 'GET' && routePath.startsWith('perm/')) {
            state.permPollCount += 1;
            const hash = decodeURIComponent(routePath.slice('perm/'.length));
            if(hash === 'Cfu6NPAt0') {
                // After generate: one in-progress poll, then finished seed for poll + permlink load.
                if(state.pendingGeneratingPolls > 0) {
                    state.pendingGeneratingPolls -= 1;
                    await fulfillJson(route, seedGenerating);
                    return;
                }
                await fulfillJson(route, seedComplete);
                return;
            }
            await fulfillJson(route, seedCurrent);
            return;
        }

        // Unknown API traffic must not reach the live backend.
        await fulfillJson(route, { error: `unmocked ${method} ${routePath}` }, 404);
    };

    await page.route((url) => isApiRequest(url.toString()), async (route) => {
        const request = route.request();
        const url = request.url();
        const method = request.method().toUpperCase();
        const routePath = apiPath(url);

        // Hard fail path: if Playwright ever tried to continue a generate POST,
        // record it. We never call continue() for API URLs below.
        if(method === 'POST' && routePath.startsWith('generate') && url.includes('api.avianart.games')) {
            state.escapedGeneratePosts.push(url);
            await fulfillJson(route, generateQueued);
            return;
        }

        await handleApi(route, request);
    });

    return state;
}

/** Seed pinia `romStore` so Permlink shows patch options (Choices.js) without uploading a ROM. */
export async function seedCachedRom(page: Page): Promise<void> {
    await page.addInitScript(() => {
        const settings = {
            spriteUrl: 'https://alttpr-assets.s3.us-east-2.amazonaws.com/001.link.1.zspr',
            heartBeep: 'normal',
            heartColor: 'red',
            music: true,
            msu1Resume: true,
            quickswap: false,
            reduceFlashing: true,
            pseudoboots: false,
            freeLampCone: false,
            overworldPalettes: 'none',
            underworldPalettes: 'none',
            shuffleSfx: false,
            shuffleSfxInstruments: false,
            shuffleSongInstruments: false,
        };
        // Tiny non-empty payload — enough for hasRom; patcher is not exercised here.
        const jpRomBase64 = btoa(String.fromCharCode(...Array.from({ length: 32 }, (_, i) => i)));
        localStorage.setItem('romStore', JSON.stringify({ jpRomBase64, settings }));
    });
}

export function assertNoEscapedGenerate(state: ApiMockState): void {
    if(state.escapedGeneratePosts.length > 0) {
        throw new Error(
            `Generate POST escaped to the live API: ${state.escapedGeneratePosts.join(', ')}`,
        );
    }
}
