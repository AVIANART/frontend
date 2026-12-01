import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import presetsAvianart from '../fixtures/api/presets-avianart.json';
import presetsCustomNs from '../fixtures/api/presets-custom-ns.json';
import presetKeysanity from '../fixtures/api/preset-keysanity.json';
import presetCustom from '../fixtures/api/preset-custom.json';
import tabsDRUnstable from '../fixtures/api/tabs-DRUnstable.json';
import spritesArray from '../fixtures/api/sprites-array.json';
import spritesMap from '../fixtures/api/sprites-map.json';
import mmmmtabs from '../fixtures/api/mmmmtabs.json';
import generateQueued from '../fixtures/api/generate-queued.json';
import seedComplete from '../fixtures/seeds/Cfu6NPAt0-complete.json';

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
    return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        ...init,
    });
}

describe('API', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
        vi.resetModules();
    });

    async function loadApi() {
        const mod = await import('@/scripts/api/api');
        return mod.default;
    }

    it('uses the Vite proxy path in DEV', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        const api = new API();
        expect(api.apiUrl).toBe('/v1/');
    });

    it('uses the production host when not DEV', async () => {
        vi.stubEnv('DEV', false);
        vi.resetModules();
        const API = await loadApi();
        const api = new API();
        expect(api.apiUrl).toBe('https://api.avianart.games/v1/');
    });

    it('reorders GUI tabs into the expected order', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        fetchMock.mockResolvedValueOnce(jsonResponse(tabsDRUnstable));

        const tabs = await new API().getGuiTabs('DRUnstable');
        expect(fetchMock).toHaveBeenCalledWith('/v1/tabs/DRUnstable', { method: 'GET' });
        expect(Object.keys(tabs.tabs).map(Number)).toEqual([0, 1, 2, 3, 4, 5, 6]);
        expect(tabs.tabs[0].name).toBe('item');
        expect(tabs.tabs[1].name).toBe('overworld');
        expect(tabs.tabs[2].name).toBe('entrando');
        expect(tabs.tabs[3].name).toBe('dungeon');
        expect(tabs.tabs[4].name).toBe('enemizer');
        expect(tabs.tabs[5].name).toBe('gameoptions');
        expect(tabs.tabs[6].name).toBe('generation');
        expect(tabs.meta.branch).toBe('DRUnstable');
    });

    it('fetches a single preset under a namespace', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        fetchMock.mockResolvedValueOnce(jsonResponse(presetKeysanity));

        const preset = await new API().getPreset('avianart', 'keysanity');
        expect(fetchMock).toHaveBeenCalledWith('/v1/preset/avianart/keysanity', { method: 'GET' });
        expect(preset.slug).toBe('keysanity');
        expect(preset.branch).toBe('DRUnstable');
    });

    it('returns the avianart presets list without per-preset fetches', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        fetchMock.mockResolvedValueOnce(jsonResponse(presetsAvianart));

        const presets = await new API().getPresets('avianart');
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith('/v1/presets/avianart', { method: 'GET' });
        expect(presets).toHaveLength(3);
        expect(presets[0].slug).toBe('keysanity');
    });

    it('expands a custom namespace list into full presets', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        fetchMock
            .mockResolvedValueOnce(jsonResponse(presetsCustomNs))
            .mockResolvedValueOnce(jsonResponse(presetCustom));

        const presets = await new API().getPresets('customns');
        expect(fetchMock).toHaveBeenNthCalledWith(1, '/v1/presets/customns', { method: 'GET' });
        expect(fetchMock).toHaveBeenNthCalledWith(
            2,
            '/v1/preset/customns/coolpreset',
            { method: 'GET' },
        );
        expect(presets).toEqual([presetCustom.preset]);
    });

    it('rethrows when a custom namespace preset list fails', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        fetchMock.mockResolvedValueOnce(new Response('nope', { status: 500, statusText: 'Error' }));

        await expect(new API().getPresets('customns')).rejects.toThrow(/Failed to fetch presets/);
    });

    it('encodes generate and perm paths', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        const api = new API();

        fetchMock.mockResolvedValueOnce(jsonResponse(generateQueued));
        await api.generatePreset('weird/slug name', { race: true });
        expect(fetchMock).toHaveBeenCalledWith(
            '/v1/generate/weird%2Fslug%20name',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({ race: true }),
            }),
        );

        fetchMock.mockResolvedValueOnce(jsonResponse(generateQueued));
        await api.generatePreset({ namespace: 'ns/a', preset: 'p b' }, {});
        expect(fetchMock).toHaveBeenCalledWith(
            '/v1/generate/ns%2Fa/p%20b',
            expect.objectContaining({ method: 'POST' }),
        );

        fetchMock.mockResolvedValueOnce(jsonResponse(generateQueued));
        await api.generateMystery({
            preset: 'mystery',
            force: ['open'],
            veto: ['keysanity'],
        });
        expect(fetchMock).toHaveBeenCalledWith(
            '/v1/generate/mystery',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({
                    preset: 'mystery',
                    force: ['open'],
                    veto: ['keysanity'],
                }),
            }),
        );

        fetchMock.mockResolvedValueOnce(jsonResponse(seedComplete));
        await api.getSeed('hash/with space');
        expect(fetchMock).toHaveBeenCalledWith(
            '/v1/perm/hash%2Fwith%20space',
            { method: 'GET' },
        );
    });

    it('normalizes sprites from an array or a map', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        const api = new API();

        fetchMock.mockResolvedValueOnce(jsonResponse(spritesArray));
        await expect(api.getSprites()).resolves.toEqual(spritesArray.sprites);

        fetchMock.mockResolvedValueOnce(jsonResponse(spritesMap));
        const fromMap = await api.getSprites();
        expect(fromMap).toHaveLength(2);
        expect(fromMap.map(s => s.name).sort()).toEqual(['Bunny', 'Link']);
    });

    it('returns mmmmtabs payload as-is', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        fetchMock.mockResolvedValueOnce(jsonResponse(mmmmtabs));

        await expect(new API().getMmmmtabs()).resolves.toEqual(mmmmtabs);
        expect(fetchMock).toHaveBeenCalledWith('/v1/mmmmtabs', { method: 'GET' });
    });

    it('surfaces HTTP and JSON parse errors', async () => {
        vi.stubEnv('DEV', true);
        vi.resetModules();
        const API = await loadApi();
        const api = new API();

        fetchMock.mockResolvedValueOnce(new Response('boom', { status: 404, statusText: 'Not Found' }));
        await expect(api.getSeed('missing')).rejects.toThrow(/Failed to fetch data/);

        fetchMock.mockResolvedValueOnce(new Response('not-json', {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        }));
        await expect(api.getSprites()).rejects.toThrow(/Failed to parse response/);

        fetchMock.mockRejectedValueOnce(new Error('network down'));
        await expect(api.getMmmmtabs()).rejects.toThrow(/Failed to fetch data/);
    });
});
