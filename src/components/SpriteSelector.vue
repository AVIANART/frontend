<script setup lang="ts">
    import { onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue';
    import Choices, { type ClassNames } from 'choices.js';
    import 'choices.js/public/assets/styles/choices.min.css';
    import type { SpriteInfo } from '@/scripts/types';

    const props = defineProps({
        sprites: {
            type: Array as PropType<SpriteInfo[]>,
            required: true,
        },
        value: {
            type: String,
            required: false,
            default: '',
        },
        name: {
            type: String,
            required: false,
            default: 'Sprite',
        },
    });

    const emit = defineEmits<{
        'update:value': [value: string]
    }>();

    const selectEl = ref<HTMLSelectElement | null>(null);
    let choicesInstance: Choices | null = null;

    const spriteLabel = (sprite: SpriteInfo, index: number) => {
        // Sheet layout matches legacy: first 16px reserved, then one 16px cell per sprite index.
        const x = 16 * index + 16;
        return `<div class="dropdown-fill text-start align-middle"><span class="sprite-icon" style="background-position: -${x}px 0px;">&nbsp;</span><span class="ps-2">${sprite.name} (${sprite.author})</span></div>`;
    };

    const buildChoices = () => {
        return props.sprites.map((sprite, index) => ({
            value: sprite.file,
            label: spriteLabel(sprite, index),
            selected: sprite.file === props.value,
        }));
    };

    const syncChoices = () => {
        if(!choicesInstance) {
            return;
        }
        choicesInstance.clearStore();
        choicesInstance.setChoices(buildChoices(), 'value', 'label', true);
        if(props.value) {
            choicesInstance.setChoiceByValue(props.value);
        }
    };

    onMounted(() => {
        if(!selectEl.value) {
            return;
        }

        choicesInstance = new Choices(selectEl.value, {
            allowHTML: true,
            searchEnabled: true,
            shouldSort: false,
            itemSelectText: '',
            removeItemButton: false,
            duplicateItemsAllowed: false,
            placeholder: true,
            placeholderValue: '<span class="dropdown-fill text-start">Select a Sprite</span>',
            classNames: <ClassNames>{
                containerOuter: ['choices', 'text-body', 'd-inline-block', 'm-0', 'flex-grow-1'],
                containerInner: ['choices__inner', 'text-start'],
                itemChoice: ['choices__item', 'text-start', 'w-100', 'm-0', 'pt-1', 'pb-1', 'ps-2', 'pe-2'],
                itemSelectable: ['choices__item--selectable'],
            },
        });

        syncChoices();

        choicesInstance.passedElement.element.addEventListener('change', () => {
            const next = choicesInstance?.getValue(true);
            if(typeof next === 'string') {
                emit('update:value', next);
            }
        });
    });

    watch(() => props.sprites, () => {
        syncChoices();
    }, { deep: true });

    watch(() => props.value, (next) => {
        if(choicesInstance && next) {
            choicesInstance.setChoiceByValue(next);
        }
    });

    onBeforeUnmount(() => {
        choicesInstance?.destroy();
        choicesInstance = null;
    });
</script>

<template>
    <div class="form-group d-inline-block w-100">
        <div class="input-group mb-3 w-100 flex-nowrap">
            <span :id="name" class="input-group-text">{{ name }}</span>
            <select :id="'select'+name" ref="selectEl" class="form-select" :name="name" :aria-describedby="name">
                <option value="" disabled selected>
                    Select a Sprite
                </option>
            </select>
        </div>
    </div>
</template>

<style scoped>
    .input-group :deep(.choices) {
        flex: 1;
        min-width: 0;
    }

    .input-group :deep(.choices__list--dropdown .choices__item),
    .input-group :deep(.choices__list[aria-expanded] .choices__item) {
        text-align: left;
    }
</style>
