import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { useRomStore } from '@/scripts/stores/romStore';
import { testingPinia } from '../helpers/pinia';
import currentSeed from '../fixtures/seeds/current.json';
import raceSeed from '../fixtures/seeds/race.json';
import enemizedSeed from '../fixtures/seeds/enemized.json';
import legacySeed from '../fixtures/seeds/legacy.json';
import vtSeed from '../fixtures/seeds/vt.json';
import v1Seed from '../fixtures/seeds/v1.json';

const getSeed = vi.fn();
const saveAs = vi.fn();
const applyMock = vi.fn(async (rom: unknown) => rom);
const adjustMock = vi.fn((rom: unknown) => {
    if(rom && typeof rom === 'object') {
        return {
            ...rom as object,
            toBlob: () => new Blob([new Uint8Array([1, 2, 3])]),
        };
    }
    return {
        toBlob: () => new Blob([new Uint8Array([1, 2, 3])]),
    };
});
const fromBytesMock = vi.fn(() => ({ sprite: true }));

vi.mock('@/scripts/api/api', () => ({
    default: class {
        getSeed = getSeed
    },
}));

vi.mock('file-saver', () => ({
    saveAs: (...args: unknown[]) => saveAs(...args),
}));

vi.mock('@/scripts/rom/applyJsonPatch', () => ({
    applyJsonPatch: (rom: unknown) => rom,
}));

vi.mock('@avianart/rom-patcher-ts', () => ({
    BinaryFile: class BinaryFile {
        u8: Uint8Array;
        fileName: string;
        constructor(bytes: Uint8Array | ArrayBuffer, fileName = 'rom.sfc') {
            this.u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
            this.fileName = fileName;
        }
        toBlob() {
            return new Blob([this.u8]);
        }
    },
    RomPatcher: class {
        apply = (...args: unknown[]) => applyMock(...args)
        adjust = (...args: unknown[]) => adjustMock(...args)
    },
    ZsprSprite: { fromBytes: (...args: unknown[]) => fromBytesMock(...args) },
}));

const fixtures = {
    current: currentSeed,
    race: raceSeed,
    enemized: enemizedSeed,
    legacy: legacySeed,
    vt: vtSeed,
    v1: v1Seed,
} as const;

async function mountPerm(hash: string, seed: object, hasRom = true) {
    getSeed.mockResolvedValue(structuredClone(seed));
    const pinia = testingPinia();
    if(hasRom) {
        const romStore = useRomStore(pinia);
        romStore.setJpRomBytes(new Uint8Array([1, 2, 3, 4]));
    }

    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/perm/:hash', name: 'Permlink', component: { template: '<div />' } },
            { path: '/404', name: 'NotFound', component: { template: '<div>404</div>' } },
        ],
    });
    await router.push(`/perm/${hash}`);
    await router.isReady();

    const { default: PermlinkView } = await import('@views/PermlinkView.vue');
    const wrapper = mount(PermlinkView, {
        global: {
            plugins: [pinia, router],
            stubs: {
                UploadRom: {
                    name: 'UploadRom',
                    emits: ['uploaded'],
                    template: '<button type="button" class="stub-upload" @click="$emit(\'uploaded\', true)">upload</button>',
                },
                RomPatchOptions: {
                    props: ['legacy', 'race'],
                    template: '<div class="stub-options">legacy:{{ legacy }} race:{{ race }}</div>',
                },
                Timeago: { template: '<span class="stub-timeago">timeago</span>' },
            },
        },
    });
    await flushPromises();
    return { wrapper, pinia, router };
}

describe('PermlinkView', () => {
    beforeEach(() => {
        getSeed.mockReset();
        saveAs.mockReset();
        applyMock.mockClear();
        adjustMock.mockClear();
        fromBytesMock.mockClear();
        vi.unstubAllGlobals();
    });

    it('shows upload prompt when no ROM is cached', async () => {
        const { wrapper } = await mountPerm('Cfu6NPAt0', fixtures.current, false);
        expect(wrapper.find('.stub-upload').exists()).toBe(true);
        expect(wrapper.text()).not.toContain('True Pot Hunt');
    });

    it('renders current seed meta and spoiler download', async () => {
        const { wrapper } = await mountPerm('Cfu6NPAt0', fixtures.current);
        expect(getSeed).toHaveBeenCalledWith('Cfu6NPAt0');
        expect(wrapper.text()).toContain('True Pot Hunt');
        expect(wrapper.text()).toContain('Current fixture seed');
        expect(wrapper.text()).toContain('https://avianart.games/perm/Cfu6NPAt0');
        expect(wrapper.text()).toContain('Download Spoiler');
        expect(wrapper.find('.stub-options').text()).toContain('legacy:false');
    });

    it('hides spoiler download for race seeds', async () => {
        const { wrapper } = await mountPerm('DlzjxA6tM', fixtures.race);
        expect(wrapper.text()).toContain('Race Seed');
        expect(wrapper.text()).not.toContain('Download Spoiler');
        expect(wrapper.find('.stub-options').text()).toMatch(/race:(true|true)/);
    });

    it('renders enemized fixture', async () => {
        const { wrapper } = await mountPerm('yMolyP7fC', fixtures.enemized);
        expect(wrapper.text()).toContain('Enemized Seed');
    });

    it('normalizes legacy seeds and marks RomPatchOptions legacy', async () => {
        const { wrapper } = await mountPerm('CL8PNCpPW', fixtures.legacy);
        expect(wrapper.text()).toContain('v1 Casual');
        expect(wrapper.text()).toContain('ALTTP Randomizer Version 1.0');
        expect(wrapper.find('.stub-options').text()).toContain('legacy:true');
    });

    it('normalizes VT seeds', async () => {
        const { wrapper } = await mountPerm('KJG39oxzv3', fixtures.vt);
        expect(wrapper.text()).toContain('VT Seed Name');
        expect(wrapper.text()).toContain('VT fixture notes');
        expect(wrapper.text()).toContain('alttpr.com');
    });

    it('splits v1 user_notes into name and notes', async () => {
        const { wrapper } = await mountPerm('v1FiZ72J0vH', fixtures.v1);
        expect(wrapper.text()).toContain('v1 Seed Name');
        expect(wrapper.text()).toContain('v1 fixture notes with pipe split');
    });

    it('routes incomplete seeds to 404', async () => {
        getSeed.mockResolvedValue({ status: 'generating', hash: 'abc' });
        const pinia = testingPinia();
        useRomStore(pinia).setJpRomBytes(new Uint8Array([1]));
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/perm/:hash', component: { template: '<div />' } },
                { path: '/404', name: 'NotFound', component: { template: '<div>404</div>' } },
            ],
        });
        await router.push('/perm/abc');
        await router.isReady();
        const pushSpy = vi.spyOn(router, 'push');

        const { default: PermlinkView } = await import('@views/PermlinkView.vue');
        mount(PermlinkView, {
            global: {
                plugins: [pinia, router],
                stubs: {
                    UploadRom: true,
                    RomPatchOptions: true,
                    Timeago: true,
                },
            },
        });
        await flushPromises();
        expect(pushSpy).toHaveBeenCalledWith('/404');
    });

    it('routes API failures and empty payloads to 404', async () => {
        getSeed.mockRejectedValueOnce(new Error('network down'));
        const pinia = testingPinia();
        useRomStore(pinia).setJpRomBytes(new Uint8Array([1]));
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/perm/:hash', component: { template: '<div />' } },
                { path: '/404', name: 'NotFound', component: { template: '<div>404</div>' } },
            ],
        });
        await router.push('/perm/bad');
        await router.isReady();
        const pushSpy = vi.spyOn(router, 'push');

        const { default: PermlinkView } = await import('@views/PermlinkView.vue');
        mount(PermlinkView, {
            global: {
                plugins: [pinia, router],
                stubs: { UploadRom: true, RomPatchOptions: true, Timeago: true },
            },
        });
        await flushPromises();
        expect(pushSpy).toHaveBeenCalledWith('/404');

        getSeed.mockResolvedValueOnce({ status: 'complete' });
        pushSpy.mockClear();
        await router.push('/perm/empty');
        mount(PermlinkView, {
            global: {
                plugins: [pinia, router],
                stubs: { UploadRom: true, RomPatchOptions: true, Timeago: true },
            },
        });
        await flushPromises();
        expect(pushSpy).toHaveBeenCalledWith('/404');
    });

    it('stringifies versions meta and toggles show/hide meta', async () => {
        const seed = {
            hash: 'versions1',
            status: 'complete',
            patch: { '0': [1] },
            spoiler: {
                meta: {
                    seed_name: 'Versions Seed',
                    versions: { dr: '1.2.3' },
                    logic: 'noglitches',
                    gentime: 0,
                },
            },
        };
        const { wrapper } = await mountPerm('versions1', seed);
        expect(wrapper.text()).toContain('{"dr":"1.2.3"}');
        expect(wrapper.text()).toContain('Unknown');

        await wrapper.find('button.btn-secondary').trigger('click');
        expect(wrapper.text()).toContain('Hide Meta');
        expect(wrapper.find('pre').exists()).toBe(true);
        await wrapper.find('button.btn-secondary').trigger('click');
        expect(wrapper.text()).toContain('Show Meta');
    });

    it('saves a ROM with basepatch BPS and optional sprite', async () => {
        const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
            const url = String(input);
            if(url.includes('base.bps')) {
                return new Response(new Uint8Array([1, 2, 3]).buffer, { status: 200 });
            }
            if(url.includes('sprite.zspr')) {
                return new Response(new Uint8Array([9, 9, 9]).buffer, { status: 200 });
            }
            return new Response('missing', { status: 404 });
        });
        vi.stubGlobal('fetch', fetchMock);

        const seed = {
            ...structuredClone(fixtures.current),
            basepatch: { bps: 'https://example.test/base.bps' },
        };
        const { wrapper, pinia } = await mountPerm('Cfu6NPAt0', seed);
        const romStore = useRomStore(pinia);
        romStore.updateSettings({
            spriteUrl: 'https://example.test/sprite.zspr',
            pseudoboots: true,
            freeLampCone: true,
        });

        await wrapper.find('button.av_btn.confirm').trigger('click');
        await flushPromises();

        expect(applyMock).toHaveBeenCalled();
        expect(fromBytesMock).toHaveBeenCalled();
        expect(adjustMock).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                pseudoboots: true,
                freeLampCone: true,
                sprite: { sprite: true },
            }),
        );
        expect(saveAs).toHaveBeenCalledWith(expect.any(Blob), 'AVIANART-Cfu6NPAt0.sfc');
        expect(wrapper.text()).not.toContain('Failed');
    });

    it('surfaces saveRom errors when basepatch download fails', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));

        const seed = {
            ...structuredClone(fixtures.current),
            basepatch: { bps: 'https://example.test/base.bps' },
        };
        const { wrapper } = await mountPerm('Cfu6NPAt0', seed);

        await wrapper.find('button.av_btn.confirm').trigger('click');
        await flushPromises();

        expect(wrapper.text()).toContain('Failed to download basepatch BPS');
        expect(saveAs).not.toHaveBeenCalled();
    });

    it('downloads spoiler JSON for non-race seeds', async () => {
        const { wrapper } = await mountPerm('Cfu6NPAt0', fixtures.current);
        await wrapper.find('button.av_btn.info').trigger('click');
        expect(saveAs).toHaveBeenCalledWith(
            expect.any(Blob),
            'alttprcustom - DR__Cfu6NPAt0_Spoiler.txt',
        );
    });

    it('accepts uploaded ROM events without error', async () => {
        const { wrapper } = await mountPerm('Cfu6NPAt0', fixtures.current, false);
        await wrapper.find('.stub-upload').trigger('click');
        expect(wrapper.find('.stub-upload').exists()).toBe(true);
    });
});
