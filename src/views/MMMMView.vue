<script setup lang="ts">
    import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, type ComponentPublicInstance } from 'vue';
    import { useRouter } from 'vue-router';
    import noUiSlider, { type API as NoUiApi, type Options as NoUiOptions } from 'nouislider';
    import Choices, { type ClassNames } from 'choices.js';
    import 'choices.js/public/assets/styles/choices.min.css';
    import SlideToggle from '@components/SlideToggle.vue';
    import VetoList from '@components/VetoList.vue';
    import { useGenerationStore } from '@/scripts/stores/generationStore';
    import type { MysteryOptions, MysteryWeights } from '@/scripts/types';

    const presetLabels: Record<string, string> = {
        default: 'Default',
        friendly: 'Friendly',
        notslow: 'Not Slow',
        complex: 'Complex',
        ordeal: 'Ordeal',
        chaos: 'Chaos',
        custom: 'Custom',
    };

    type VetoListExposed = {
        getVetoAndForce: () => { veto: string[]; force: string[] }
    };

    const mikeNames = ['Mike', 'Mocha', 'Moo'];
    const magicalWords = [
        'Magic', 'Magical', 'Magnanimous', 'Magnetic', 'Magnificent', 'Majestic', 'Manicured',
        'Marketable', 'Marvelous', 'Maternal', 'Mature', 'Meaningful', 'Meditative', 'Mellow',
        'Melodic', 'Memorable', 'Merciful', 'Merry', 'Meticulous', 'Mighty', 'Mindful',
        'Miraculous', 'Mirthful', 'Modern', 'Modest', 'Momentous', 'Monumental', 'Moral',
        'Motherly', 'Motivated', 'Motivating', 'Motivational', 'Mouthwatering', 'Moving',
        'Multipurpose', 'Multitalented', 'Munificent', 'Mad', 'Maddening', 'Maladjusted',
        'Malevolent', 'Malicious', 'Maniacal', 'Manipulative', 'Meager', 'Mean', 'Mediocre',
        'Melancholic', 'Menacing', 'Merciless', 'Messy', 'Mindless', 'Mischievous', 'Miserable',
        'Misguided', 'Mistaken', 'Monotonous', 'Monstrous', 'Moody', 'Morbid', 'Mundane',
        'Murderous', 'Murky', 'Musty',
    ];
    const monanzaWords = [
        'Monanza', 'Mayhem', 'Maker', 'Myriad', 'Mass', 'Multiplicity', 'Mixture', 'Mess',
        'Mishmash', 'Medley', 'Mashup', 'Massacre', 'Masterpiece',
    ];

    const presets: Record<string, MysteryWeights> = {
        default: {
            length: [-6, 2],
            execution: [-5, 3],
            familiarity: [-5, 8],
            variance: [-2, 8],
        },
        friendly: {
            length: [-6, 2],
            execution: [-5, 3],
            familiarity: [-5, 8],
            variance: [-2, 8],
        },
        notslow: {
            length: [-2, 5],
            execution: [-2, 4],
            familiarity: [2, 15],
            variance: [-5, 5],
        },
        complex: {
            length: [3, 12],
            execution: [0, 6],
            familiarity: [8, 20],
            variance: [-8, 5],
        },
        ordeal: {
            length: [13, 25],
            execution: [4, 11],
            familiarity: [16, 30],
            variance: [-8, 5],
        },
        chaos: {
            length: [-100, 100],
            execution: [-100, 100],
            familiarity: [-100, 100],
            variance: [-100, 100],
        },
    };

    const sliderMeta: Record<keyof MysteryWeights, { name: string, description: string }> = {
        length: {
            name: 'Length',
            description: 'Higher numbers give you a longer seed (CK and Doors and AD are long. 0/0 fast ganon is not long)',
        },
        execution: {
            name: 'Execution',
            description: 'Higher numbers increases the odds of harder flags (Enemizer, swordless, item pool etc.)',
        },
        familiarity: {
            name: 'Familiarity',
            description: 'Higher numbers require more knowledge of the game (Higher likelihood of Entrance, Doors, Bombbag, Pottery etc.)',
        },
        variance: {
            name: 'Variance',
            description: 'Higher numbers make the seed more volatile (AD Keysanity has low variance. 20/40 TFH has high variance.)',
        },
    };

    const router = useRouter();
    const generation = useGenerationStore();

    const presetValue = ref(generation.mysteryPayload?.preset ?? 'default');
    const showVeto = ref(false);
    const isRace = ref(generation.mysteryPayload?.race ?? false);
    const customWeights = reactive<MysteryWeights>({
        length: [...(generation.mysteryPayload?.weights?.length ?? presets.default!.length)],
        execution: [...(generation.mysteryPayload?.weights?.execution ?? presets.default!.execution)],
        familiarity: [...(generation.mysteryPayload?.weights?.familiarity ?? presets.default!.familiarity)],
        variance: [...(generation.mysteryPayload?.weights?.variance ?? presets.default!.variance)],
    });

    const presetSelect = ref<HTMLSelectElement | null>(null);
    const vetoList = ref<VetoListExposed | null>(null);
    const sliderEls = ref<Record<string, HTMLElement | null>>({
        length: null,
        execution: null,
        familiarity: null,
        variance: null,
    });
    const sliderApis: Partial<Record<keyof MysteryWeights, NoUiApi>> = {};
    let choicesInstance: Choices | null = null;
    let suppressCustom = false;

    const titleMike = ref('Mike');
    const titleMagical = ref('Magical');
    const titleMonanza = ref('Monanza');

    const sliderKeys = computed(() => Object.keys(sliderMeta) as (keyof MysteryWeights)[]);

    const randomInt = (min: number, max: number) => {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    };

    const bindSliderEl = (key: string) => (el: Element | ComponentPublicInstance | null) => {
        sliderEls.value[key] = (el && '$el' in el ? el.$el : el) as HTMLElement | null;
    };

    const readSliderValues = (): MysteryWeights => {
        const values = {} as MysteryWeights;
        for(const key of sliderKeys.value) {
            const api = sliderApis[key];
            if(api) {
                values[key] = api.get(true) as number[];
            } else {
                values[key] = [...customWeights[key]];
            }
        }
        return values;
    };

    const applyPresetWeights = (preset: string) => {
        const weights = preset === 'custom' ? customWeights : presets[preset];
        if(!weights) {
            return;
        }
        suppressCustom = true;
        for(const key of sliderKeys.value) {
            sliderApis[key]?.set(weights[key]);
        }
        suppressCustom = false;
    };

    const saveCustomRanges = () => {
        const values = readSliderValues();
        customWeights.length = [...values.length];
        customWeights.execution = [...values.execution];
        customWeights.familiarity = [...values.familiarity];
        customWeights.variance = [...values.variance];
    };

    const loadCustomRanges = () => {
        presetValue.value = 'custom';
        choicesInstance?.setChoiceByValue('custom');
        applyPresetWeights('custom');
    };

    const markCustom = () => {
        if(suppressCustom) {
            return;
        }
        presetValue.value = 'custom';
        choicesInstance?.setChoiceByValue('custom');
    };

    const generate = async () => {
        const weights = readSliderValues();
        if(presetValue.value === 'custom') {
            saveCustomRanges();
        }
        const payload: MysteryOptions = {
            preset: presetValue.value,
        };
        if(presetValue.value === 'custom') {
            payload.weights = weights;
        }
        if(showVeto.value && vetoList.value) {
            const { veto, force } = vetoList.value.getVetoAndForce();
            payload.veto = veto;
            payload.force = force;
        }
        if(isRace.value) {
            payload.race = true;
        }
        generation.setMysteryPayload(payload);
        await router.push('/generate/mystery');
    };

    onMounted(async () => {
        titleMike.value = (() => {
            const n = randomInt(0, 500);
            if(n < 476) {
                return mikeNames[0]!;
            }
            if(n < 490) {
                return mikeNames[1]!;
            }
            return mikeNames[2]!;
        })();
        titleMagical.value = magicalWords[randomInt(0, magicalWords.length - 1)]!;
        titleMonanza.value = monanzaWords[randomInt(0, monanzaWords.length - 1)]!;

        await nextTick();

        if(presetSelect.value) {
            choicesInstance = new Choices(presetSelect.value, {
                shouldSort: false,
                allowHTML: false,
                searchEnabled: false,
                itemSelectText: '',
                removeItemButton: false,
                duplicateItemsAllowed: false,
                placeholder: true,
                classNames: <ClassNames>{
                    containerOuter: ['choices', 'text-body', 'mb-3'],
                    containerInner: ['choices__inner', 'text-start'],
                    itemChoice: ['choices__item', 'text-start', 'w-100', 'm-0', 'pt-2', 'pb-2', 'ps-2', 'pe-2'],
                    itemSelectable: ['choices__item--selectable'],
                },
            });
            const choices = Object.keys(presets).map(key => ({
                value: key,
                label: presetLabels[key] ?? (key.charAt(0).toUpperCase() + key.slice(1)),
                selected: key === presetValue.value,
            }));
            choices.push({
                value: 'custom',
                label: presetLabels.custom!,
                selected: presetValue.value === 'custom',
            });
            choicesInstance.setChoices(choices, 'value', 'label', true);
            choicesInstance.setChoiceByValue(presetValue.value);
            choicesInstance.passedElement.element.addEventListener('change', (evt: Event) => {
                const detailValue = (evt as CustomEvent).detail?.value as string | undefined;
                const value = detailValue ?? (evt.target as HTMLSelectElement).value;
                presetValue.value = value;
                applyPresetWeights(value);
            });
        }

        const baseOptions: NoUiOptions = {
            connect: true,
            range: { min: -10, max: 30 },
            start: [1, 3],
            step: 1,
            margin: 1,
            behaviour: 'drag',
            tooltips: [true, true],
            format: {
                from: (value: string) => parseInt(value, 10),
                to: (value: number) => Math.round(value),
            },
        };

        for(const key of sliderKeys.value) {
            const el = sliderEls.value[key];
            if(!el) {
                continue;
            }
            const start = presetValue.value === 'custom'
                ? customWeights[key]
                : (presets[presetValue.value]?.[key] ?? presets.default![key]);
            const api = noUiSlider.create(el, { ...baseOptions, start });
            api.on('slide', markCustom);
            api.on('change', markCustom);
            sliderApis[key] = api;
        }
    });

    onBeforeUnmount(() => {
        for(const key of sliderKeys.value) {
            sliderApis[key]?.destroy();
        }
        choicesInstance?.destroy();
    });
</script>

<template>
    <p class="display-6 m-3">
        Generate a {{ titleMike }}'s {{ titleMagical }} Mystery {{ titleMonanza }} seed!
    </p>
    <p class="text-secondary">
        Mike recommends trying a preset before playing with the sliders
    </p>
    <div class="container w-75">
        <p class="h3">
            Select a preset
        </p>
        <select id="presets" ref="presetSelect" />

        <template v-for="key in sliderKeys" :key="key">
            <h4>{{ sliderMeta[key].name }}</h4>
            <p class="text-secondary">
                {{ sliderMeta[key].description }}
            </p>
            <div :id="key" :ref="bindSliderEl(key)" class="mb-5" />
        </template>

        <template v-if="presetValue === 'custom'">
            <button type="button" class="btn btn-primary me-2" @click="saveCustomRanges">
                Save Custom Ranges
            </button>
            <button type="button" class="btn btn-secondary" @click="loadCustomRanges">
                Reset Custom Ranges
            </button>
            <br><br>
        </template>

        <SlideToggle v-model="showVeto" label="Use Advanced Options" /><br><br>
        <VetoList v-if="showVeto" ref="vetoList" /><br>
        <button type="button" class="av_btn" @click="generate">
            Generate Seed
        </button>
    </div>
    <hr>
    <div class="row-sm">
        <SlideToggle v-model="isRace" label="Seed is for a Race" />
    </div>
    <br>
</template>
