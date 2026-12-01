import { describe, expect, it, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { useRomStore } from '@/scripts/stores/romStore';
import { testingPinia } from '../helpers/pinia';

const fromBlob = vi.fn();
const isJapanese10Rom = vi.fn();

vi.mock('@avianart/rom-patcher-ts', () => ({
    BinaryFile: { fromBlob },
    isJapanese10Rom,
}));

describe('UploadRom', () => {
    beforeEach(() => {
        fromBlob.mockReset();
        isJapanese10Rom.mockReset();
    });

    it('rejects invalid ROMs and accepts valid JP 1.0', async () => {
        const { default: UploadRom } = await import('@components/UploadRom.vue');
        const pinia = testingPinia();
        const wrapper = mount(UploadRom, {
            global: { plugins: [pinia] },
        });
        const romStore = useRomStore(pinia);
        const setJpRomBytes = vi.spyOn(romStore, 'setJpRomBytes');

        fromBlob.mockResolvedValue({ u8: new Uint8Array([1, 2, 3]) });
        isJapanese10Rom.mockReturnValue(false);

        const input = wrapper.find('input[type="file"]');
        Object.defineProperty(input.element, 'files', {
            value: [new File([new Uint8Array([1])], 'bad.sfc')],
            configurable: true,
        });
        await input.trigger('change');
        await flushPromises();

        expect(wrapper.text()).toContain('Invalid ROM');
        expect(wrapper.emitted('uploaded')?.at(-1)).toEqual([false]);
        expect(setJpRomBytes).not.toHaveBeenCalled();

        isJapanese10Rom.mockReturnValue(true);
        Object.defineProperty(input.element, 'files', {
            value: [new File([new Uint8Array([1, 2, 3])], 'good.sfc')],
            configurable: true,
        });
        await input.trigger('change');
        await flushPromises();

        expect(wrapper.text()).toContain('JP 1.0 ROM cached successfully');
        expect(wrapper.emitted('uploaded')?.at(-1)).toEqual([true]);
        expect(setJpRomBytes).toHaveBeenCalled();
    });

    it('no-ops when the file input is empty and recovers from fromBlob errors', async () => {
        const { default: UploadRom } = await import('@components/UploadRom.vue');
        const wrapper = mount(UploadRom, {
            global: { plugins: [testingPinia()] },
        });

        const input = wrapper.find('input[type="file"]');
        Object.defineProperty(input.element, 'files', {
            value: [],
            configurable: true,
        });
        await input.trigger('change');
        await flushPromises();
        expect(wrapper.emitted('uploaded')).toBeUndefined();

        fromBlob.mockRejectedValueOnce(new Error('corrupt'));
        Object.defineProperty(input.element, 'files', {
            value: [new File([new Uint8Array([9])], 'broken.sfc')],
            configurable: true,
        });
        await input.trigger('change');
        await flushPromises();

        expect(wrapper.text()).toContain('Invalid ROM');
        expect(wrapper.emitted('uploaded')?.at(-1)).toEqual([false]);
        expect((input.element as HTMLInputElement).value).toBe('');
    });
});
