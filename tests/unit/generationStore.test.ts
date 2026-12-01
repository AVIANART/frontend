import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { useGenerationStore } from '@/scripts/stores/generationStore';

describe('generationStore', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    it('defaults race on and payloads null', () => {
        const store = useGenerationStore();
        expect(store.isRace).toBe(true);
        expect(store.mysteryPayload).toBeNull();
        expect(store.customPayload).toBeNull();
    });

    it('stores mystery, custom, and race flags', () => {
        const store = useGenerationStore();
        store.setMysteryPayload({
            preset: 'mystery',
            force: ['open'],
            veto: ['keysanity'],
            race: false,
        });
        store.setCustomPayload({
            namespace: 'avianart',
            preset: 'keysanity',
            flags: { race: true },
        });
        store.setRace(false);

        expect(store.mysteryPayload?.preset).toBe('mystery');
        expect(store.customPayload?.preset).toBe('keysanity');
        expect(store.isRace).toBe(false);
    });
});
