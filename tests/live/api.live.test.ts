/**
 * Read-only live contract against https://api.avianart.games/v1/.
 * GET only — fetch is wrapped so any POST (or other non-GET) fails the suite.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import config from '@/config.json';
import API from '@/scripts/api/api';
import type { SeedResponse } from '@/scripts/types';

const PROD_API_URL = 'https://api.avianart.games/v1/';

/** HomeView.vue permlinks that currently return usable seed JSON. */
const HEALTHY_PERMLINKS = [
    'Cfu6NPAt0',
    'v1FiZ72J0vH',
] as const;

/**
 * HomeView.vue permlinks that currently hit production API defects in
 * avianart-api Z3DR spoiler formatting (HTTP 500, or 200 with PHP warnings
 * prepended so the body is not parseable JSON). Coverage still GETs them;
 * when the API is fixed these tests tighten to full UI field asserts.
 */
const KNOWN_BROKEN_PERMLINKS = [
    'yZkTNYg2A',
    'DlzjxA6tM',
    'yMolyP7fC',
    'CL8PNCpPW',
    'mtrcJF95i',
    '2aKtU4sRb',
    'KJG39oxzv3',
] as const;

const LEGACY_HASHES = new Set(['CL8PNCpPW', 'mtrcJF95i', '2aKtU4sRb']);
const RACE_HASHES = new Set(['DlzjxA6tM', '2aKtU4sRb']);

const BRANCH_SLUGS = config.branches.map((branch) => branch.slug);

const realFetch = globalThis.fetch.bind(globalThis);

function makeApi(): API {
    const api = new API();
    api.apiUrl = PROD_API_URL;
    return api;
}

function isRaceSeed(seed: SeedResponse): boolean {
    const race = seed.spoiler?.meta?.race ?? seed.meta?.race;
    if(race === false || race === 0 || race === '0' || race === 'No' || race == null || race === '') {
        return false;
    }
    return true;
}

function isLegacySeed(seed: SeedResponse): boolean {
    return seed.type === 'legacy' || !!seed.legacy;
}

function assertSeedUiFields(seed: SeedResponse, hash: string): void {
    expect(seed, `empty seed for ${hash}`).toBeTruthy();
    expect(typeof seed.type === 'string' || typeof seed.status === 'string' || seed.vt === true).toBe(true);
    const hasPatchOrStatus = seed.patch != null
        || seed.basepatch != null
        || seed.seedpatch != null
        || typeof seed.status === 'string';
    expect(hasPatchOrStatus, `${hash} missing patch/basepatch/status`).toBe(true);

    if(LEGACY_HASHES.has(hash)) {
        expect(isLegacySeed(seed), `${hash} should be legacy`).toBe(true);
    }
    if(RACE_HASHES.has(hash)) {
        expect(isRaceSeed(seed), `${hash} should be race`).toBe(true);
    }
}

function looksLikeKnownApiDefectBody(body: string): boolean {
    return /<\s*br\s*\/?\s*>/i.test(body)
        || /<b>\s*Warning\s*<\/b>/i.test(body)
        || /Slim Application Error/i.test(body)
        || /Undefined array key/i.test(body);
}

/**
 * Live GET for a hash known to be broken on production.
 * Accepts a UI-shaped seed if the API is fixed, otherwise the observed
 * defect modes: HTTP 500, or 200 with non-JSON / PHP-warning body.
 */
async function expectSeedOrKnownApiDefect(hash: string): Promise<void> {
    const response = await fetch(`${PROD_API_URL}perm/${encodeURIComponent(hash)}`);
    const body = await response.text();

    if(response.status === 500) {
        expect(looksLikeKnownApiDefectBody(body) || body.length > 0).toBe(true);
        return;
    }

    if(response.ok) {
        const trimmed = body.trimStart();
        if(trimmed.startsWith('{')) {
            let seed: SeedResponse;
            try {
                seed = JSON.parse(trimmed) as SeedResponse;
            } catch {
                expect(
                    looksLikeKnownApiDefectBody(body),
                    `${hash}: 200 body starts with '{' but is not JSON and not a known PHP-warning defect`,
                ).toBe(true);
                return;
            }
            assertSeedUiFields(seed, hash);
            return;
        }

        expect(
            looksLikeKnownApiDefectBody(body),
            `${hash}: unexpected HTTP ${response.status} non-JSON body (not a known API defect)`,
        ).toBe(true);
        return;
    }

    expect.fail(`perm/${hash}: unexpected HTTP ${response.status} (expected 200 seed, 500, or 200 non-JSON defect)`);
}

describe('live API GET contract', () => {
    beforeAll(() => {
        globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
            const method = String(init?.method ?? 'GET').toUpperCase();
            if(method !== 'GET') {
                throw new Error(`Live suite forbids non-GET HTTP methods; got ${method}`);
            }
            return realFetch(input, init);
        }) as typeof fetch;
    });

    afterAll(() => {
        globalThis.fetch = realFetch;
    });

    it('forbids POST even if a test tries to queue generate', async () => {
        const api = makeApi();
        await expect(api.generatePreset('keysanity', { race: false })).rejects.toThrow(
            /forbids non-GET|got POST/i,
        );
    });

    it('GET presets/avianart returns presets with UI fields', async () => {
        const presets = await makeApi().getPresets('avianart');
        expect(presets.length).toBeGreaterThan(0);
        for(const preset of presets) {
            expect(typeof preset.slug).toBe('string');
            expect(preset.slug.length).toBeGreaterThan(0);
            expect(typeof preset.name).toBe('string');
            expect(preset.name.length).toBeGreaterThan(0);
            expect(typeof preset.category).toBe('string');
            expect(typeof preset.branch).toBe('string');
            expect(preset.branch.length).toBeGreaterThan(0);
        }
        expect(presets.some((preset) => preset.slug === 'keysanity')).toBe(true);
    });

    it('GET preset/avianart/keysanity returns the known preset', async () => {
        const preset = await makeApi().getPreset('avianart', 'keysanity');
        expect(preset.slug).toBe('keysanity');
        expect(preset.name).toBeTruthy();
        expect(typeof preset.category).toBe('string');
        expect(typeof preset.branch).toBe('string');
        expect(preset.branch.length).toBeGreaterThan(0);
    });

    it.each(BRANCH_SLUGS)('GET tabs/%s returns named GUI tabs', async (branch) => {
        const tabs = await makeApi().getGuiTabs(branch);
        const names = Object.values(tabs.tabs)
            .filter((tab) => tab != null)
            .map((tab) => tab.name);
        expect(names.length).toBeGreaterThan(0);
        expect(names).toEqual(expect.arrayContaining(['item', 'generation']));
        expect(tabs.meta?.branch).toBe(branch);
        expect(typeof tabs.meta?.version).toBe('string');
    });

    it('GET sprites returns sprite entries the UI can list', async () => {
        const sprites = await makeApi().getSprites();
        expect(sprites.length).toBeGreaterThan(0);
        const first = sprites[0];
        expect(typeof first.name).toBe('string');
        expect(first.name.length).toBeGreaterThan(0);
        expect(typeof first.file).toBe('string');
        expect(first.file.length).toBeGreaterThan(0);
        expect(typeof first.preview).toBe('string');
    });

    it('GET mmmmtabs returns weighted flag options', async () => {
        const tabs = await makeApi().getMmmmtabs();
        const flags = Object.keys(tabs);
        expect(flags.length).toBeGreaterThan(0);
        const firstFlag = tabs[flags[0]];
        const options = Object.keys(firstFlag);
        expect(options.length).toBeGreaterThan(0);
        const sample = firstFlag[options[0]];
        expect(sample).toBeTruthy();
        expect(typeof sample.weight === 'number' || sample.weight === undefined).toBe(true);
    });

    it.each(HEALTHY_PERMLINKS)('GET perm/%s returns seed fields the UI reads', async (hash) => {
        const seed = await makeApi().getSeed(hash);
        assertSeedUiFields(seed, hash);
    });

    // Known production API defects — still GET live; pass on 500 / non-JSON or full seed.
    it.each(KNOWN_BROKEN_PERMLINKS)(
        'GET perm/%s known production API defect (500 or non-JSON) or UI seed',
        async (hash) => {
            await expectSeedOrKnownApiDefect(hash);
        },
    );
});
