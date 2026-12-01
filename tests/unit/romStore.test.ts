import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { useRomStore } from '@/scripts/stores/romStore';

describe('romStore', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    it('round-trips ROM bytes through base64 persistence fields', () => {
        const store = useRomStore();
        expect(store.hasRom).toBe(false);
        expect(store.getJpRomBytes()).toBeNull();

        const bytes = new Uint8Array([0, 1, 2, 255, 128, 64]);
        store.setJpRomBytes(bytes);

        expect(store.hasRom).toBe(true);
        expect(store.jpRomBase64).toBe(btoa(String.fromCharCode(...bytes)));
        expect(Array.from(store.getJpRomBytes()!)).toEqual(Array.from(bytes));

        store.clearJpRom();
        expect(store.hasRom).toBe(false);
        expect(store.getJpRomBytes()).toBeNull();
    });

    it('merges patch settings without dropping defaults', () => {
        const store = useRomStore();
        store.updateSettings({ music: false, quickswap: true, heartColor: 'blue' });
        expect(store.settings.music).toBe(false);
        expect(store.settings.quickswap).toBe(true);
        expect(store.settings.heartColor).toBe('blue');
        expect(store.settings.reduceFlashing).toBe(true);
        expect(store.settings.spriteUrl).toContain('link');
    });
});
