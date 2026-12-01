import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createBootstrapUiMock, createChoicesMock } from '../helpers/mocks';
import { testingPinia } from '../helpers/pinia';
import { useGenerationStore } from '@/scripts/stores/generationStore';
import keysanityFixture from '../fixtures/presets/keysanity.json';
import tabsFixture from '../fixtures/tabs/DRUnstable.json';
import SlideToggle from '@components/SlideToggle.vue';
import StartingInventory from '@components/StartingInventory.vue';

const { ChoicesMock } = createChoicesMock('DRUnstable');
const bootstrapUi = createBootstrapUiMock();
const getPreset = vi.fn();
const getGuiTabs = vi.fn();

vi.mock('choices.js', () => ({
    default: ChoicesMock,
}));

vi.mock('bootstrap', () => ({
    Modal: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
    Toast: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
    Popover: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
    Tooltip: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
}));

vi.mock('@/scripts/api/api', () => ({
    default: class {
        getPreset = getPreset
        getGuiTabs = getGuiTabs
    },
}));

async function mountCustomizer(path: string) {
    const pinia = testingPinia();
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/customize', name: 'Customizer', component: { template: '<div />' } },
            { path: '/customize/:preset', name: 'Customize Preset', component: { template: '<div />' } },
            { path: '/generate/custom', name: 'Generate Mode', component: { template: '<div />' } },
        ],
    });
    await router.push(path);
    await router.isReady();

    const { default: CustomizerView } = await import('@views/CustomizerView.vue');
    const wrapper = mount(CustomizerView, {
        global: {
            plugins: [pinia, router],
            components: { SlideToggle, StartingInventory },
            stubs: {
                ChoicesSelect: {
                    name: 'ChoicesSelect',
                    props: ['name', 'value', 'options'],
                    emits: ['update:value'],
                    template: '<button type="button" class="stub-branch" @click="$emit(\'update:value\', \'OWR\')">{{ name }}:{{ value }}</button>',
                },
                CustomizerOption: {
                    name: 'CustomizerOption',
                    props: ['widget', 'name'],
                    emits: ['update:modelValue', 'update:clicked'],
                    setup(props: { name: string, widget: { default: unknown } }, { expose }: { expose: (value: object) => void }) {
                        expose({
                            widget: props.widget,
                            setValue: vi.fn(),
                            resetValue: vi.fn(),
                        });
                        return {};
                    },
                    template: '<button type="button" class="stub-option" @click="$emit(\'update:clicked\')">{{ name }}</button>',
                },
            },
        },
    });
    await flushPromises();
    return { wrapper, pinia, router };
}

describe('CustomizerView', () => {
    beforeEach(() => {
        getPreset.mockReset();
        getGuiTabs.mockReset();
        getGuiTabs.mockResolvedValue(tabsFixture);
        getPreset.mockImplementation(async (_ns: string, preset: string) => {
            if(preset === 'keysanity' || preset === 'none') {
                return preset === 'none' ? {} : keysanityFixture.preset;
            }
            return {
                ...keysanityFixture.preset,
                name: 'Custom Preset',
                slug: preset,
            };
        });
        bootstrapUi.getOrCreateInstance.mockClear();
    });

    it('bootstraps a blank customizer without a preset route param', async () => {
        const { wrapper } = await mountCustomizer('/customize');
        expect(wrapper.text()).toContain('Customizer');
        expect(wrapper.text()).not.toContain('Customizing Keysanity');
        expect(getGuiTabs).toHaveBeenCalled();
        expect(wrapper.text()).toContain('Generator Settings');
        expect(wrapper.text()).toContain('Start Inv.');
        expect(wrapper.text()).toContain('fixture-1.0.0');
    });

    it('loads /customize/:preset and can queue a custom generation', async () => {
        getPreset.mockResolvedValue(keysanityFixture.preset);
        const { wrapper, pinia, router } = await mountCustomizer('/customize/keysanity');
        const pushSpy = vi.spyOn(router, 'push');

        expect(getPreset).toHaveBeenCalledWith('avianart', 'keysanity');
        expect(wrapper.text()).toContain('Customizing Keysanity');

        await wrapper.find('button.btn-primary').trigger('click');
        await flushPromises();

        const store = useGenerationStore(pinia);
        expect(store.customPayload).toMatchObject({
            namespace: 'avianart',
            preset: 'keysanity',
        });
        expect(store.customPayload?.flags.branch).toBe('DRUnstable');
        expect(pushSpy).toHaveBeenCalledWith('/generate/custom');
    });

    it('queues keysanity as blank-slate base when no preset is loaded', async () => {
        const { wrapper, pinia, router } = await mountCustomizer('/customize');
        const pushSpy = vi.spyOn(router, 'push');

        await wrapper.find('button.btn-primary').trigger('click');
        await flushPromises();

        const store = useGenerationStore(pinia);
        expect(store.customPayload?.preset).toBe('keysanity');
        expect(pushSpy).toHaveBeenCalledWith('/generate/custom');
    });

    it('applies widget commands, race flag, reset modal, and branch changes', async () => {
        vi.useFakeTimers();
        const { wrapper, pinia, router } = await mountCustomizer('/customize/keysanity');
        const pushSpy = vi.spyOn(router, 'push');

        const options = wrapper.findAllComponents({ name: 'CustomizerOption' });
        expect(options.length).toBeGreaterThan(0);
        const byName = (name: string) => options.find((c) => c.props('name') === name);

        const raceToggle = wrapper.findComponent(SlideToggle);
        await raceToggle.find('input').setValue(true);

        const retro = byName('retro_btn');
        expect(retro).toBeTruthy();
        await retro!.vm.$emit('update:clicked');
        await flushPromises();
        expect(byName('smallkeyshuffle')!.vm.setValue).toHaveBeenCalledWith('universal');
        expect(byName('bow_mode')!.vm.setValue).toHaveBeenCalledWith('retro');
        expect(byName('take_any')!.vm.setValue).toHaveBeenCalledWith('random');
        expect(bootstrapUi.getOrCreateInstance).toHaveBeenCalled();

        const keydrop = byName('keydrop_btn');
        await keydrop!.vm.$emit('update:clicked');
        await flushPromises();
        expect(byName('pottery')!.vm.setValue).toHaveBeenCalledWith('keys');
        expect(byName('dropshuffle')!.vm.setValue).toHaveBeenCalledWith('keys');

        await wrapper.find('button.btn-secondary').trigger('click');
        await flushPromises();
        expect(wrapper.text()).toContain('Are you sure you want to reset all options');
        await wrapper.find('button.btn-danger').trigger('click');
        await flushPromises();
        expect(byName('smallkeyshuffle')!.vm.resetValue).toHaveBeenCalled();
        expect(wrapper.text()).toContain('Options Reset');

        await wrapper.findComponent({ name: 'ChoicesSelect' }).vm.$emit('update:value', 'OWR');
        await flushPromises();
        expect(getGuiTabs).toHaveBeenCalledWith('OWR');

        await wrapper.find('button.btn-primary').trigger('click');
        await flushPromises();
        const store = useGenerationStore(pinia);
        expect(store.customPayload?.flags).toMatchObject({ race: true });
        expect(pushSpy).toHaveBeenCalledWith('/generate/custom');

        await vi.advanceTimersByTimeAsync(5000);
        vi.useRealTimers();
    });
});
