import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter, type Router } from 'vue-router';
import { ref } from 'vue';
import { useGenerationStore } from '@/scripts/stores/generationStore';
import SlideToggle from '@components/SlideToggle.vue';
import { testingPinia } from '../helpers/pinia';

const generatePreset = vi.fn();
const generateMystery = vi.fn();
const generating = ref(false);
const header = ref('');
const message = ref('');
const debugLog = ref('');
const bunnySrc = ref('/images/bunnySkate.gif');

vi.mock('@/scripts/composables/useSeedGeneration', () => ({
    useSeedGeneration: () => ({
        generating,
        header,
        message,
        debugLog,
        bunnySrc,
        generatePreset,
        generateMystery,
    }),
}));

vi.mock('@components/CategoryList.vue', () => ({
    default: {
        name: 'CategoryList',
        template: '<div class="stub-category-list">categories</div>',
    },
}));

async function mountGenerate(path: string) {
    const pinia = testingPinia();
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/generate', name: 'Generate', component: { template: '<div />' } },
            { path: '/generate/:mode', name: 'Generate Mode', component: { template: '<div />' } },
            { path: '/perm/:hash', name: 'Permlink', component: { template: '<div />' } },
        ],
    });
    await router.push(path);
    await router.isReady();

    const { default: GenerateView } = await import('@views/GenerateView.vue');
    const wrapper = mount(GenerateView, {
        global: {
            plugins: [pinia, router],
            components: { SlideToggle },
            stubs: { suspense: false },
        },
    });
    await flushPromises();
    return { wrapper, pinia, router };
}

describe('GenerateView', () => {
    beforeEach(() => {
        generatePreset.mockReset();
        generateMystery.mockReset();
        generating.value = false;
        header.value = '';
        message.value = '';
        debugLog.value = '';
    });

    it('shows race toggles and category list when idle', async () => {
        const { wrapper, pinia } = await mountGenerate('/generate');
        const store = useGenerationStore(pinia);

        expect(wrapper.text()).toContain('Generate a seed!');
        expect(wrapper.text()).toContain('Seed is for a Race');
        expect(wrapper.find('.stub-category-list').exists()).toBe(true);
        expect(store.isRace).toBe(true);

        const toggles = wrapper.findAll('input[type="checkbox"]');
        expect(toggles.length).toBeGreaterThanOrEqual(1);
        await toggles[0]!.setValue(false);
        expect(store.isRace).toBe(false);
    });

    it('generates a named preset with race flags', async () => {
        const pinia = testingPinia();
        const store = useGenerationStore(pinia);
        store.isRace = true;

        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/generate/:mode', component: { template: '<div />' } },
            ],
        });
        await router.push('/generate/truepothunt');
        await router.isReady();

        const { default: GenerateView } = await import('@views/GenerateView.vue');
        mount(GenerateView, {
            global: {
                plugins: [pinia, router],
                components: { SlideToggle },
            },
        });
        await flushPromises();

        expect(generatePreset).toHaveBeenCalledWith(
            'truepothunt',
            { race: true },
            'Generating a truepothunt seed...',
        );
        expect(generateMystery).not.toHaveBeenCalled();
    });

    it('uses mystery payload and no-ops when missing', async () => {
        const pinia = testingPinia();
        const store = useGenerationStore(pinia);
        const router = await makeModeRouter('/generate/mystery');

        const { default: GenerateView } = await import('@views/GenerateView.vue');
        mount(GenerateView, {
            global: { plugins: [pinia, router], components: { SlideToggle } },
        });
        await flushPromises();
        expect(generateMystery).not.toHaveBeenCalled();

        store.setMysteryPayload({ preset: 'default', race: true });
        await router.push('/generate');
        await router.push('/generate/mystery');
        await flushPromises();

        // remount to re-run onMounted with payload present
        mount(GenerateView, {
            global: { plugins: [pinia, router], components: { SlideToggle } },
        });
        await flushPromises();
        expect(generateMystery).toHaveBeenCalledWith(
            { preset: 'default', race: true },
            'Generating an MMMM seed...',
        );
    });

    it('uses custom payload and no-ops when missing', async () => {
        const pinia = testingPinia();
        const store = useGenerationStore(pinia);
        const router = await makeModeRouter('/generate/custom');

        const { default: GenerateView } = await import('@views/GenerateView.vue');
        mount(GenerateView, {
            global: { plugins: [pinia, router], components: { SlideToggle } },
        });
        await flushPromises();
        expect(generatePreset).not.toHaveBeenCalled();

        const payload = {
            namespace: 'avianart',
            preset: 'keysanity',
            flags: { branch: 'DRUnstable', race: true },
        };
        store.setCustomPayload(payload);

        mount(GenerateView, {
            global: { plugins: [pinia, router], components: { SlideToggle } },
        });
        await flushPromises();
        expect(generatePreset).toHaveBeenCalledWith(
            { namespace: 'avianart', preset: 'keysanity' },
            payload.flags,
            'Generating a custom seed...',
        );
    });
});

async function makeModeRouter(path: string): Promise<Router> {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/generate', component: { template: '<div />' } },
            { path: '/generate/:mode', component: { template: '<div />' } },
        ],
    });
    await router.push(path);
    await router.isReady();
    return router;
}
