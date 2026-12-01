import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import StartingInventory from '@components/StartingInventory.vue';
import { emptyStartInventoryState } from '@/scripts/startInventory';

describe('StartingInventory', () => {
    it('enables inventory edits and adjusts counts/resources/extras', async () => {
        const state = {
            ...emptyStartInventoryState(),
            extras: ['Custom Item'],
        };
        const wrapper = mount(StartingInventory, {
            props: {
                modelValue: state,
                'onUpdate:modelValue': (value: typeof state) => wrapper.setProps({ modelValue: value }),
            },
        });

        expect(wrapper.text()).toContain('Use custom starting inventory');
        expect(wrapper.find('[aria-disabled="true"]').exists()).toBe(true);

        await wrapper.find('input[type="checkbox"]').setValue(true);
        expect(wrapper.props('modelValue').enabled).toBe(true);
        expect(wrapper.find('[aria-disabled="false"]').exists()).toBe(true);

        await wrapper.find('button[aria-label="Increase Hookshot"]').trigger('click');
        expect(wrapper.props('modelValue').counts['Hookshot']).toBe(1);
        await wrapper.find('button[aria-label="Decrease Hookshot"]').trigger('click');
        expect(wrapper.props('modelValue').counts['Hookshot']).toBe(0);

        await wrapper.find('button[aria-label="Increase rupees"]').trigger('click');
        expect(wrapper.props('modelValue').resources.rupees).toBe(1);
        await wrapper.find('button[aria-label="Decrease rupees"]').trigger('click');
        expect(wrapper.props('modelValue').resources.rupees).toBe(0);

        const rupees = wrapper.find('#start-inv-rupees');
        await rupees.setValue('50');
        await rupees.trigger('change');
        expect(wrapper.props('modelValue').resources.rupees).toBe(50);

        expect(wrapper.text()).toContain('Custom Item');
        await wrapper.find('button[aria-label="Remove Custom Item"]').trigger('click');
        expect(wrapper.props('modelValue').extras).toEqual([]);
    });
});
