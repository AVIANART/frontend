import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { CustomGeneratePayload, MysteryOptions } from '@/scripts/types';

export const useGenerationStore = defineStore('generationStore', () => {
    const mysteryPayload = ref<MysteryOptions | null>(null);
    const customPayload = ref<CustomGeneratePayload | null>(null);
    const isRace = ref(true);

    const setMysteryPayload = (payload: MysteryOptions) => {
        mysteryPayload.value = payload;
    };

    const setCustomPayload = (payload: CustomGeneratePayload) => {
        customPayload.value = payload;
    };

    const setRace = (race: boolean) => {
        isRace.value = race;
    };

    return {
        mysteryPayload,
        customPayload,
        isRace,
        setMysteryPayload,
        setCustomPayload,
        setRace,
    };
}, { persist: true });
