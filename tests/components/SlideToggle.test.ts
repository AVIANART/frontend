import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import SlideToggle from '@components/SlideToggle.vue';

describe('SlideToggle', () => {
    it('renders label and toggles model', async () => {
        const wrapper = mount(SlideToggle, {
            props: {
                label: 'Seed is for a Race',
                modelValue: false,
                'onUpdate:modelValue': (value: boolean) => wrapper.setProps({ modelValue: value }),
            },
        });

        expect(wrapper.text()).toContain('Seed is for a Race');
        expect(wrapper.find('input').element.checked).toBe(false);

        await wrapper.find('input').setValue(true);
        expect(wrapper.props('modelValue')).toBe(true);
    });

    it('exposes setValue and supports small class', async () => {
        const wrapper = mount(SlideToggle, {
            props: {
                label: 'Small Toggle',
                small: true,
                modelValue: false,
            },
        });

        expect(wrapper.find('label').classes()).toContain('switchSmall');
        wrapper.vm.setValue(true);
        await wrapper.vm.$nextTick();
        expect(wrapper.find('input').element.checked).toBe(true);
    });
});
