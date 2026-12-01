import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createChoicesMock, createNoUiSliderMock } from '../helpers/mocks';
import { testingPinia } from '../helpers/pinia';
import { useGenerationStore } from '@/scripts/stores/generationStore';
import SlideToggle from '@components/SlideToggle.vue';
import mmmmtabs from '../fixtures/mmmmtabs.json';

const { ChoicesMock, instances: choicesInstances } = createChoicesMock('default');
const { create: noUiCreate, apis: sliderApis } = createNoUiSliderMock([-6, 2]);
const getMmmmtabs = vi.fn();

vi.mock('choices.js', () => ({
    default: ChoicesMock,
}));

vi.mock('nouislider', () => ({
    default: { create: noUiCreate },
}));

vi.mock('@/scripts/api/api', () => ({
    default: class {
        getMmmmtabs = getMmmmtabs
    },
}));

describe('MMMMView', () => {
    beforeEach(() => {
        ChoicesMock.mockClear();
        choicesInstances.length = 0;
        noUiCreate.mockClear();
        sliderApis.length = 0;
        getMmmmtabs.mockReset();
        getMmmmtabs.mockResolvedValue(mmmmtabs);
    });

    it('writes mystery payload with veto/force and navigates to /generate/mystery', async () => {
        const pinia = testingPinia();
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/mmmm', component: { template: '<div />' } },
                { path: '/generate/mystery', name: 'Generate Mode', component: { template: '<div />' } },
            ],
        });
        await router.push('/mmmm');
        await router.isReady();
        const pushSpy = vi.spyOn(router, 'push');

        const { default: MMMMView } = await import('@views/MMMMView.vue');
        const { default: VetoList } = await import('@components/VetoList.vue');

        const wrapper = mount(MMMMView, {
            global: {
                plugins: [pinia, router],
                components: { SlideToggle, VetoList },
            },
        });
        await flushPromises();

        expect(wrapper.text()).toMatch(/Generate a .+ seed!/);
        expect(ChoicesMock).toHaveBeenCalled();
        expect(noUiCreate).toHaveBeenCalled();
        expect(wrapper.text()).toContain('Length');
        expect(wrapper.text()).toContain('Execution');

        // Enable advanced options / veto list
        const toggles = wrapper.findAllComponents(SlideToggle);
        const advanced = toggles.find((t) => t.props('label') === 'Use Advanced Options');
        expect(advanced).toBeTruthy();
        await advanced!.find('input').setValue(true);
        await flushPromises();

        expect(wrapper.findComponent(VetoList).exists()).toBe(true);
        await wrapper.find('#goals-crystals').setValue(false);

        const raceToggle = toggles.find((t) => t.props('label') === 'Seed is for a Race');
        await raceToggle!.find('input').setValue(true);

        await wrapper.find('button.av_btn').trigger('click');
        await flushPromises();

        const store = useGenerationStore(pinia);
        expect(store.mysteryPayload).toMatchObject({
            preset: 'default',
            race: true,
            force: ['logic:noglitches'],
        });
        expect(store.mysteryPayload?.veto).toContain('goals:crystals');
        expect(pushSpy).toHaveBeenCalledWith('/generate/mystery');
    });

    it('includes custom weights when preset is custom', async () => {
        for(const api of sliderApis) {
            api.get.mockReturnValue([1, 5]);
        }

        const pinia = testingPinia();
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/mmmm', component: { template: '<div />' } },
                { path: '/generate/mystery', component: { template: '<div />' } },
            ],
        });
        await router.push('/mmmm');
        await router.isReady();

        const { default: MMMMView } = await import('@views/MMMMView.vue');
        const wrapper = mount(MMMMView, {
            global: {
                plugins: [pinia, router],
                components: { SlideToggle },
                stubs: { VetoList: true },
            },
        });
        await flushPromises();

        // Simulate Choices change to custom
        const changeHandler = choicesInstances[0]?.passedElement.element.addEventListener.mock.calls
            .find((call) => call[0] === 'change')?.[1] as ((evt: Event) => void) | undefined;
        const select = wrapper.find('#presets').element as HTMLSelectElement;
        select.value = 'custom';
        changeHandler?.({
            detail: { value: 'custom' },
            target: select,
        } as unknown as Event);
        await flushPromises();

        expect(wrapper.text()).toContain('Save Custom Ranges');
        await wrapper.find('button.btn-primary').trigger('click');
        await wrapper.find('button.btn-secondary').trigger('click');
        await flushPromises();
        expect(choicesInstances[0]?.setChoiceByValue).toHaveBeenCalledWith('custom');

        await wrapper.find('button.av_btn').trigger('click');
        await flushPromises();

        const store = useGenerationStore(pinia);
        expect(store.mysteryPayload?.preset).toBe('custom');
        expect(store.mysteryPayload?.weights).toBeTruthy();
        wrapper.unmount();
        expect(sliderApis.every((api) => api.destroy.mock.calls.length > 0)).toBe(true);
        expect(choicesInstances[0]?.destroy).toHaveBeenCalled();
    });

    it('rolls rare title variants from RNG', async () => {
        const random = vi.spyOn(Math, 'random');
        // randomInt(0, 500): floor(r*501); 0.96 -> 480 (Mocha), then magical/monanza picks
        random.mockReturnValueOnce(0.96);
        random.mockReturnValueOnce(0.5);
        random.mockReturnValueOnce(0.5);

        const pinia = testingPinia();
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [{ path: '/mmmm', component: { template: '<div />' } }],
        });
        await router.push('/mmmm');
        await router.isReady();

        const { default: MMMMView } = await import('@views/MMMMView.vue');
        const wrapper = mount(MMMMView, {
            global: {
                plugins: [pinia, router],
                components: { SlideToggle },
                stubs: { VetoList: true },
            },
        });
        await flushPromises();
        expect(wrapper.text()).toContain("Generate a Mocha's");

        random.mockReset();
        random.mockReturnValueOnce(0.999); // 500 -> Moo
        random.mockReturnValue(0.1);
        wrapper.unmount();

        const wrapper2 = mount(MMMMView, {
            global: {
                plugins: [pinia, router],
                components: { SlideToggle },
                stubs: { VetoList: true },
            },
        });
        await flushPromises();
        expect(wrapper2.text()).toContain("Generate a Moo's");
        random.mockRestore();
        wrapper2.unmount();
    });
});
