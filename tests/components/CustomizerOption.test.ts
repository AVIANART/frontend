import { describe, expect, it, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createChoicesMock, createBootstrapUiMock } from '../helpers/mocks';
import type { WidgetBase, WidgetSelectbox } from '@/scripts/types';

const { ChoicesMock, instances } = createChoicesMock('ganon');
const bootstrapUi = createBootstrapUiMock();

vi.mock('choices.js', () => ({
    default: ChoicesMock,
}));

vi.mock('bootstrap', () => ({
    Popover: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
    Tooltip: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
}));

describe('CustomizerOption', () => {
    beforeEach(() => {
        ChoicesMock.mockClear();
        instances.length = 0;
        bootstrapUi.getOrCreateInstance.mockClear();
    });

    it('setValue/resetValue for checkbox widgets', async () => {
        const { default: CustomizerOption } = await import('@components/CustomizerOption.vue');
        const widget: WidgetBase = {
            type: 'checkbox',
            label: 'Map Shuffle',
            default: false,
            help: ['help'],
            config: {},
        };
        const wrapper = mount(CustomizerOption, {
            props: { widget, name: 'mapshuffle' },
        });
        await flushPromises();

        wrapper.vm.setValue(true);
        await wrapper.vm.$nextTick();
        expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([true]);

        wrapper.vm.resetValue();
        await wrapper.vm.$nextTick();
        expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false]);
    });

    it('setValue/resetValue for selectbox widgets', async () => {
        const { default: CustomizerOption } = await import('@components/CustomizerOption.vue');
        const widget: WidgetSelectbox = {
            type: 'selectbox',
            label: 'Goals',
            default: 'ganon',
            help: [],
            config: {},
            options: [
                { value: 'ganon', label: 'Ganon' },
                { value: 'crystals', label: 'Crystals' },
            ],
        };
        const wrapper = mount(CustomizerOption, {
            props: { widget, name: 'goals' },
        });
        await flushPromises();

        wrapper.vm.setValue('crystals');
        expect(instances[0]?.setChoiceByValue).toHaveBeenCalledWith('crystals');

        wrapper.vm.resetValue();
        expect(instances[0]?.setChoiceByValue).toHaveBeenCalledWith('ganon');
    });

    it('emits clicked for button widgets', async () => {
        const { default: CustomizerOption } = await import('@components/CustomizerOption.vue');
        const widget: WidgetBase = {
            type: 'button',
            label: 'Set Retro',
            default: false,
            help: [],
            config: { command: 'retro' },
        };
        const wrapper = mount(CustomizerOption, {
            props: { widget, name: 'retro_btn' },
        });
        await flushPromises();

        await wrapper.find('button').trigger('click');
        expect(wrapper.emitted('update:clicked')).toBeTruthy();
    });
});
