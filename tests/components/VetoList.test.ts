import { describe, expect, it, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import mmmmtabs from '../fixtures/mmmmtabs.json';

const getMmmmtabs = vi.fn();

vi.mock('@/scripts/api/api', () => ({
    default: class {
        getMmmmtabs = getMmmmtabs
    },
}));

describe('VetoList', () => {
    beforeEach(() => {
        getMmmmtabs.mockReset();
        getMmmmtabs.mockResolvedValue(mmmmtabs);
    });

    it('loads tabs, vetoes options, and forces selected logic', async () => {
        const { default: VetoList } = await import('@components/VetoList.vue');
        const wrapper = mount(VetoList);
        await flushPromises();

        expect(wrapper.text()).toContain('Logic');
        expect(wrapper.text()).toContain('Goals');
        expect(wrapper.text()).toContain('Enemizer');

        const crystals = wrapper.find('#goals-crystals');
        expect(crystals.exists()).toBe(true);
        await crystals.setValue(false);

        const result = wrapper.vm.getVetoAndForce();
        expect(result.force).toEqual(['logic:noglitches']);
        expect(result.veto).toContain('goals:crystals');
        expect(result.veto).not.toContain('goals:ganon');
    });

    it('prevents unchecking the last allowed option in a flag', async () => {
        const { default: VetoList } = await import('@components/VetoList.vue');
        const wrapper = mount(VetoList);
        await flushPromises();

        await wrapper.find('#goals-crystals').setValue(false);
        const ganon = wrapper.find('#goals-ganon');
        await ganon.trigger('click');
        // canUncheck should force it back on when it would be the last
        const result = wrapper.vm.getVetoAndForce();
        expect(result.veto).toContain('goals:crystals');
        expect(result.veto).not.toContain('goals:ganon');
    });
});
