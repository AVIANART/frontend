<script setup lang="ts">
    import { onMounted, ref } from 'vue';
    import ChoicesSelect from '@components/ChoicesSelect.vue';
    import SpriteSelector from '@components/SpriteSelector.vue';
    import SlideToggle from '@components/SlideToggle.vue';
    import API from '@/scripts/api/api';
    import { useRomStore } from '@/scripts/stores/romStore';
    import type { HeartBeepRate, HeartColor, PaletteShuffleMode } from '@avianart/rom-patcher-ts';
    import type { SpriteInfo } from '@/scripts/types';

    defineProps<{
        race?: boolean | string | number
        legacy?: boolean
    }>();

    const api = new API();
    const romStore = useRomStore();
    const sprites = ref<SpriteInfo[]>([]);

    const heartBeepOptions = [
        { value: 'off', label: 'Off' },
        { value: 'half', label: 'Half Speed' },
        { value: 'quarter', label: 'Quarter Speed' },
        { value: 'normal', label: 'Normal Speed' },
        { value: 'double', label: 'Double Speed' },
        { value: 'quadruple', label: 'Quadruple Speed' },
    ];

    const heartColorOptions = [
        { value: 'red', label: 'Red' },
        { value: 'blue', label: 'Blue' },
        { value: 'green', label: 'Green' },
        { value: 'yellow', label: 'Yellow' },
        { value: 'random', label: 'Random' },
    ];

    const paletteOptions = [
        { value: 'none', label: 'None' },
        { value: 'shuffled', label: 'Shuffled' },
        { value: 'blackout', label: 'Blackout' },
        { value: 'grayscale', label: 'Grayscale' },
        { value: 'legacy', label: 'Legacy' },
        { value: 'puke', label: 'Puke' },
    ];

    const setHeartBeep = (value: string | number) => {
        romStore.updateSettings({ heartBeep: String(value) as HeartBeepRate });
    };
    const setHeartColor = (value: string | number) => {
        romStore.updateSettings({ heartColor: String(value) as HeartColor });
    };
    const setSprite = (value: string | number) => {
        romStore.updateSettings({ spriteUrl: String(value) });
    };
    const setOwPalette = (value: string | number) => {
        romStore.updateSettings({ overworldPalettes: String(value) as PaletteShuffleMode });
    };
    const setUwPalette = (value: string | number) => {
        romStore.updateSettings({ underworldPalettes: String(value) as PaletteShuffleMode });
    };

    onMounted(async () => {
        try {
            sprites.value = await api.getSprites();
        } catch (error) {
            console.error('Failed to load sprites', error);
            sprites.value = [];
        }
    });
</script>

<template>
    <div class="container-fluid text-start">
        <div v-if="!legacy" class="mb-2">
            <ChoicesSelect
                name="Heart Beep"
                :options="heartBeepOptions"
                :value="romStore.settings.heartBeep"
                @update:value="setHeartBeep"
            />
        </div>
        <div class="mb-2">
            <SpriteSelector
                name="Sprite"
                :sprites="sprites"
                :value="romStore.settings.spriteUrl"
                @update:value="setSprite"
            />
        </div>
        <div v-if="!legacy" class="mb-2">
            <ChoicesSelect
                name="Heart Color"
                :options="heartColorOptions"
                :value="romStore.settings.heartColor"
                @update:value="setHeartColor"
            />
        </div>
        <div class="row mb-2">
            <div v-if="!legacy" class="col-6">
                <SlideToggle v-model="romStore.settings.music" label="Background Music" :small="true" />
            </div>
            <div v-if="!legacy" class="col-6">
                <SlideToggle v-model="romStore.settings.msu1Resume" label="MSU-1 Resume" :small="true" />
            </div>
        </div>
        <div class="row mb-2">
            <div v-if="!legacy" class="col-6">
                <SlideToggle v-model="romStore.settings.quickswap" label="Item Quickswap" :small="true" />
            </div>
            <div v-if="!legacy" class="col-6">
                <SlideToggle v-model="romStore.settings.reduceFlashing" label="Reduce Flashing*" :small="true" />
            </div>
        </div>
        <div class="row mb-2">
            <div class="col-6">
                <ChoicesSelect
                    name="OW Palettes"
                    :options="paletteOptions"
                    :value="romStore.settings.overworldPalettes"
                    @update:value="setOwPalette"
                />
            </div>
            <div class="col-6">
                <ChoicesSelect
                    name="UW Palettes"
                    :options="paletteOptions"
                    :value="romStore.settings.underworldPalettes"
                    @update:value="setUwPalette"
                />
            </div>
        </div>
        <div class="row mb-2">
            <div class="col-6">
                <SlideToggle v-model="romStore.settings.shuffleSfxInstruments" label="SFX Instrument Shuffle" :small="true" />
            </div>
            <div class="col-6">
                <SlideToggle v-model="romStore.settings.shuffleSongInstruments" label="Song Instrument Shuffle" :small="true" />
            </div>
        </div>
        <div class="row mb-2">
            <div class="col-6">
                <SlideToggle v-model="romStore.settings.shuffleSfx" label="SFX Shuffle (Legacy)" :small="true" />
            </div>
        </div>
    </div>
</template>
