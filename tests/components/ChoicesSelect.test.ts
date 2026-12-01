import { describe, expect, it, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createChoicesMock, createBootstrapUiMock } from '../helpers/mocks';

const { ChoicesMock, instances } = createChoicesMock('DR');
const bootstrapUi = createBootstrapUiMock();

vi.mock('choices.js', () => ({
    default: ChoicesMock,
}));

vi.mock('bootstrap', () => ({
    Popover: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
    Modal: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
    Toast: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
    Tooltip: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
}));

describe('ChoicesSelect', () => {
    beforeEach(() => {
        ChoicesMock.mockClear();
        instances.length = 0;
        bootstrapUi.getOrCreateInstance.mockClear();
    });

    it('mounts Choices and emits update:value on change', async () => {
        const { default: ChoicesSelect } = await import('@components/ChoicesSelect.vue');
        const wrapper = mount(ChoicesSelect, {
            props: {
                name: 'Branch',
                value: 'DR',
                help: 'Pick a branch',
                options: [
                    { value: 'DR', label: 'Door Randomizer' },
                    { value: 'OWR', label: 'Overworld' },
                ],
            },
        });
        await flushPromises();

        expect(ChoicesMock).toHaveBeenCalled();
        expect(instances[0]?.setChoices).toHaveBeenCalled();
        expect(bootstrapUi.getOrCreateInstance).toHaveBeenCalled();

        const changeHandler = instances[0]?.passedElement.element.addEventListener.mock.calls
            .find((call) => call[0] === 'change')?.[1] as (() => void) | undefined;
        expect(changeHandler).toBeTypeOf('function');
        changeHandler?.();
        expect(wrapper.emitted('update:value')?.[0]).toEqual(['DR']);

        await wrapper.setProps({ value: 'OWR' });
        expect(instances[0]?.setChoiceByValue).toHaveBeenCalledWith('OWR');

        wrapper.unmount();
        expect(instances[0]?.destroy).toHaveBeenCalled();
    });
});
