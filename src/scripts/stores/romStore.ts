import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type {
    HeartBeepRate,
    HeartColor,
    PaletteShuffleMode,
} from '@avianart/rom-patcher-ts';

export type RomPatchSettings = {
    spriteUrl: string
    heartBeep: HeartBeepRate
    heartColor: HeartColor
    music: boolean
    msu1Resume: boolean
    quickswap: boolean
    reduceFlashing: boolean
    pseudoboots: boolean
    freeLampCone: boolean
    overworldPalettes: PaletteShuffleMode
    underworldPalettes: PaletteShuffleMode
    shuffleSfx: boolean
    shuffleSfxInstruments: boolean
    shuffleSongInstruments: boolean
};

const defaultSettings = (): RomPatchSettings => ({
    spriteUrl: 'https://alttpr-assets.s3.us-east-2.amazonaws.com/001.link.1.zspr',
    heartBeep: 'normal',
    heartColor: 'red',
    music: true,
    msu1Resume: true,
    quickswap: false,
    reduceFlashing: true,
    pseudoboots: false,
    freeLampCone: false,
    overworldPalettes: 'none',
    underworldPalettes: 'none',
    shuffleSfx: false,
    shuffleSfxInstruments: false,
    shuffleSongInstruments: false,
});

function bytesToBase64(bytes: Uint8Array): string {
    let binary = '';
    const chunk = 0x8000;
    for(let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for(let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

export const useRomStore = defineStore('romStore', () => {
    const jpRomBase64 = ref<string | null>(null);
    const settings = ref<RomPatchSettings>(defaultSettings());

    const hasRom = computed(() => !!jpRomBase64.value);

    const setJpRomBytes = (bytes: Uint8Array) => {
        jpRomBase64.value = bytesToBase64(bytes);
    };

    const clearJpRom = () => {
        jpRomBase64.value = null;
    };

    const getJpRomBytes = (): Uint8Array | null => {
        if(!jpRomBase64.value) {
            return null;
        }
        return base64ToBytes(jpRomBase64.value);
    };

    const updateSettings = (partial: Partial<RomPatchSettings>) => {
        settings.value = { ...settings.value, ...partial };
    };

    return {
        jpRomBase64,
        settings,
        hasRom,
        setJpRomBytes,
        clearJpRom,
        getJpRomBytes,
        updateSettings,
    };
}, { persist: true });
