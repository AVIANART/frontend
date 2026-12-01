import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';
import { mount } from '@vue/test-utils';

import generateQueued from '../fixtures/api/generate-queued.json';
import seedGenerating from '../fixtures/seeds/Cfu6NPAt0-generating.json';
import seedComplete from '../fixtures/seeds/Cfu6NPAt0-complete.json';
import seedFailure from '../fixtures/seeds/Cfu6NPAt0-failure.json';

const push = vi.fn();

vi.mock('vue-router', () => ({
    useRouter: () => ({ push }),
}));

function jsonResponse(body: unknown): Response {
    return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
    });
}

async function mountSeedGeneration() {
    const { useSeedGeneration } = await import('@/scripts/composables/useSeedGeneration');
    let api: ReturnType<typeof useSeedGeneration> | undefined;
    const wrapper = mount(defineComponent({
        setup() {
            api = useSeedGeneration();
            return () => null;
        },
    }));
    if(!api) {
        throw new Error('useSeedGeneration did not initialize');
    }
    return { api, wrapper };
}

describe('useSeedGeneration', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        push.mockReset();
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
        vi.useFakeTimers();
        vi.setSystemTime(new Date((seedGenerating.starttime + 15) * 1000));
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.resetModules();
    });

    it('polls until complete and routes to /perm/:hash', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(generateQueued))
            .mockResolvedValueOnce(jsonResponse(seedComplete));

        const { api, wrapper } = await mountSeedGeneration();
        await api.generatePreset('keysanity', { race: false }, 'Generating seed...');

        expect(api.generating.value).toBe(true);
        expect(api.header.value).toBe('Generating seed...');
        expect(api.currentHash.value).toBe(generateQueued.hash);

        await vi.advanceTimersByTimeAsync(1000);
        expect(push).toHaveBeenCalledWith('/perm/' + generateQueued.hash);
        wrapper.unmount();
    });

    it('updates the in-progress message while generating', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(generateQueued))
            .mockResolvedValueOnce(jsonResponse(seedGenerating));

        const { api, wrapper } = await mountSeedGeneration();
        await api.generateMystery({ preset: 'mystery' });

        await vi.advanceTimersByTimeAsync(1000);
        expect(api.message.value).toContain('Generating...');
        expect(api.message.value).toContain('Attempts 3');
        expect(api.message.value).toMatch(/Time taken: \d+ seconds/);
        expect(api.bunnySrc.value).toBe('/images/bunnySkate.gif');
        wrapper.unmount();
    });

    it('shows failure UI when the seed status is failure', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(generateQueued))
            .mockResolvedValueOnce(jsonResponse(seedFailure));

        const { api, wrapper } = await mountSeedGeneration();
        await api.generatePreset('keysanity');

        await vi.advanceTimersByTimeAsync(1000);
        expect(api.message.value).toBe('Generation failed :(');
        expect(api.bunnySrc.value).toBe('/images/bunnyDie.gif');
        expect(api.debugLog.value).toContain('generator exploded');
        expect(push).not.toHaveBeenCalled();
        wrapper.unmount();
    });

    it('fails when the queue response is invalid', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'nope', message: 'bad queue' }));

        const { api, wrapper } = await mountSeedGeneration();
        await api.generatePreset('keysanity');

        expect(api.message.value).toBe('Generation failed :(');
        expect(api.debugLog.value).toContain('bad queue');
        wrapper.unmount();
    });

    it('fails when generatePreset throws', async () => {
        fetchMock.mockResolvedValueOnce(new Response('nope', { status: 500, statusText: 'Error' }));

        const { api, wrapper } = await mountSeedGeneration();
        await api.generatePreset('keysanity');

        expect(api.message.value).toBe('Generation failed :(');
        expect(api.debugLog.value).toContain('Failed to fetch data');
        wrapper.unmount();
    });

    it('fails when generateMystery throws', async () => {
        fetchMock.mockResolvedValueOnce(new Response('nope', { status: 500, statusText: 'Error' }));

        const { api, wrapper } = await mountSeedGeneration();
        await api.generateMystery({ preset: 'mystery' });

        expect(api.message.value).toBe('Generation failed :(');
        expect(api.debugLog.value).toContain('Failed to fetch data');
        wrapper.unmount();
    });

    it('fails when a poll request throws', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(generateQueued))
            .mockRejectedValueOnce(new Error('poll exploded'));

        const { api, wrapper } = await mountSeedGeneration();
        await api.generatePreset('keysanity');

        await vi.advanceTimersByTimeAsync(1000);
        expect(api.message.value).toBe('Generation failed :(');
        expect(api.debugLog.value).toContain('poll exploded');
        wrapper.unmount();
    });

    it('accepts postgen queue status and default in-progress copy', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({
                status: 'postgen',
                hash: 'postgenHash',
                attempts: 2,
            }))
            .mockResolvedValueOnce(jsonResponse({
                status: 'generating',
                hash: 'postgenHash',
                attempts: 4,
            }));

        const { api, wrapper } = await mountSeedGeneration();
        await api.generatePreset('keysanity', {}, 'Custom title');

        expect(api.header.value).toBe('Custom title');
        expect(api.message.value).toMatch(/Queued - Attempts 2/);

        await vi.advanceTimersByTimeAsync(1000);
        expect(api.message.value).toContain('Generating...');
        expect(api.message.value).toContain('Attempts 4');
        expect(api.message.value).toMatch(/Time taken: 0 seconds/);
        wrapper.unmount();
    });

    it('treats message Failure as a failed seed', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(generateQueued))
            .mockResolvedValueOnce(jsonResponse({
                status: 'generating',
                hash: generateQueued.hash,
                message: 'Failure',
                stderr: 'boom',
            }));

        const { api, wrapper } = await mountSeedGeneration();
        await api.generatePreset('keysanity');

        await vi.advanceTimersByTimeAsync(1000);
        expect(api.message.value).toBe('Generation failed :(');
        expect(api.debugLog.value).toContain('boom');
        wrapper.unmount();
    });

    it('times out after too many in-progress polls', async () => {
        fetchMock.mockImplementation((input: RequestInfo | URL) => {
            const url = String(input);
            if(url.includes('/generate/')) {
                return Promise.resolve(jsonResponse(generateQueued));
            }
            return Promise.resolve(jsonResponse(seedGenerating));
        });

        const { api, wrapper } = await mountSeedGeneration();
        await api.generatePreset('keysanity');

        await vi.advanceTimersByTimeAsync(601_000);
        expect(api.message.value).toBe('Generation failed :(');
        expect(api.debugLog.value).toContain('Timed out waiting for seed');
        wrapper.unmount();
    });
});
