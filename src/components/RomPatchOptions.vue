<script setup lang="ts">
    import { computed, onMounted, ref } from 'vue';
    import ChoicesSelect from '@components/ChoicesSelect.vue';
    import SpriteSelector from '@components/SpriteSelector.vue';
    import SlideToggle from '@components/SlideToggle.vue';
    import API from '@/scripts/api/api';
    import { useRomStore } from '@/scripts/stores/romStore';
    import type { HeartBeepRate, HeartColor, PaletteShuffleMode } from '@avianart/rom-patcher-ts';
    import type { SpriteInfo } from '@/scripts/types';

    const props = defineProps<{
        race?: boolean | string | number
        legacy?: boolean
    }>();

    const isRace = computed(() => {
        const race = props.race;
        if(race === false || race === 0 || race === '0' || race === 'No' || race == null || race === '') {
            return false;
        }
        return true;
    });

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

    let paletteOptions = [
        { value: 'none', label: 'None' },
        { value: 'shuffled', label: 'Shuffled' },
        { value: 'blackout', label: 'Blackout' },
        { value: 'grayscale', label: 'Grayscale' },
        { value: 'legacy', label: 'Legacy' },
        { value: 'puke', label: 'Puke' },
    ];

    if(isRace.value) {
        paletteOptions = paletteOptions.filter(option => option.value !== 'legacy' && option.value !== 'puke');
        paletteOptions = paletteOptions.filter(option => option.value !== 'blackout' && option.value !== 'grayscale');
    }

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
                :help="`This setting controls the speed of the heart beep sound when low on health. It can be set to off, half speed, quarter speed, normal speed, double speed, or quadruple speed.`"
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
                :help="`This setting controls the color of the hearts on the HUD. It can be set to red, blue, green, yellow, or random.`"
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
                <SlideToggle v-model="romStore.settings.reduceFlashing" label="Reduce Flashing" :small="true" />
            </div>
        </div>
        <div class="row mb-2">
            <div class="col-6">
                <ChoicesSelect
                    name="OW Palettes"
                    :options="paletteOptions"
                    :value="romStore.settings.overworldPalettes"
                    @update:value="setOwPalette"
                    :help="`This setting controls the palettes used in the overworld. It can be set to none, shuffled, blackout, grayscale, legacy, or puke.`"
                />
            </div>
            <div class="col-6">
                <ChoicesSelect
                    name="UW Palettes"
                    :options="paletteOptions"
                    :value="romStore.settings.underworldPalettes"
                    @update:value="setUwPalette"
                    :help="`This setting controls the palettes used in the underworld. It can be set to none, shuffled, blackout, grayscale, legacy, or puke.`"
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
        <div v-if="!legacy && !isRace" class="row mb-2">
            <div class="col-6">
                <SlideToggle v-model="romStore.settings.pseudoboots" label="Pseudoboots" :small="true" />
            </div>
            <div v-if="!isRace" class="col-6">
                <SlideToggle v-model="romStore.settings.freeLampCone" label="Free lamp cone" :small="true" />
            </div>
        </div>
    </div>
</template>
