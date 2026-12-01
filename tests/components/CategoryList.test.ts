import { describe, expect, it, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { defineComponent, h, Suspense } from 'vue';
import PresetMode from '@components/PresetMode.vue';
import presetList from '../fixtures/presets/list.json';

const getPresets = vi.fn();

vi.mock('@/scripts/api/api', () => ({
    default: class {
        getPresets = getPresets
    },
}));

describe('CategoryList', () => {
    beforeEach(() => {
        getPresets.mockReset();
        getPresets.mockResolvedValue(presetList.presets);
    });

    it('buckets misc and unknown categories into uncategorized', async () => {
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/', component: { template: '<div />' } },
                { path: '/generate/:mode', component: { template: '<div />' } },
                { path: '/customize/:preset', component: { template: '<div />' } },
            ],
        });
        await router.push('/');
        await router.isReady();

        const { default: CategoryList } = await import('@components/CategoryList.vue');
        const Host = defineComponent({
            components: { CategoryList, PresetMode },
            setup() {
                return () => h(Suspense, null, {
                    default: () => h(CategoryList),
                    fallback: () => h('div', 'loading...'),
                });
            },
        });

        const wrapper = mount(Host, {
            global: {
                plugins: [router],
                components: { PresetMode },
            },
        });
        await flushPromises();
        await vi.waitFor(() => {
            expect(wrapper.text()).toContain('Generate a preset!');
        });

        expect(getPresets).toHaveBeenCalled();
        expect(wrapper.find('#avianCategoryContent-uncategorized').exists()).toBe(true);

        const uncategorized = wrapper.find('#avianCategoryContent-uncategorized');
        expect(uncategorized.text()).toContain('Keysanity');
        expect(uncategorized.text()).toContain('Mystery Bucket');
        expect(wrapper.find('#avianCategoryContent-tournament2022').text()).toContain('True Pot Hunt');
    });
});
