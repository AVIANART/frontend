import { describe, expect, it, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createChoicesMock, createBootstrapUiMock } from '../helpers/mocks';
import type { WidgetSelectbox } from '@/scripts/types';

const { ChoicesMock, instances } = createChoicesMock('ganon');
const bootstrapUi = createBootstrapUiMock();

vi.mock('choices.js', () => ({
    default: ChoicesMock,
}));

vi.mock('bootstrap', () => ({
    Popover: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
}));

const widget: WidgetSelectbox = {
    type: 'selectbox',
    label: 'Goals',
    default: 'ganon',
    help: ['Win condition'],
    config: {},
    options: [
        { value: 'ganon', label: 'Ganon' },
        { value: 'crystals', label: 'Crystals' },
    ],
};

describe('CustomizerSelect', () => {
    beforeEach(() => {
        ChoicesMock.mockClear();
        instances.length = 0;
    });

    it('mounts Choices and exposes setValue', async () => {
        const { default: CustomizerSelect } = await import('@components/CustomizerSelect.vue');
        const wrapper = mount(CustomizerSelect, {
            props: {
                widget,
                name: 'goals',
            },
        });
        await flushPromises();

        expect(ChoicesMock).toHaveBeenCalled();
        expect(instances[0]?.setChoices).toHaveBeenCalled();

        wrapper.vm.setValue('crystals');
        expect(instances[0]?.setChoiceByValue).toHaveBeenCalledWith('crystals');
        expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['ganon']);

        wrapper.unmount();
        expect(instances[0]?.destroy).toHaveBeenCalled();
    });
});
