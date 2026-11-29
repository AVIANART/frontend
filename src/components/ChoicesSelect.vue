<script setup lang="ts">
    import { Ref, onBeforeUnmount, onMounted, ref, watch } from 'vue';
    import { PropType } from 'vue';
    import { Popover } from 'bootstrap';
    import Choices, { ClassNames } from 'choices.js';
    import 'choices.js/public/assets/styles/choices.min.css';

    const props = defineProps({
        name: {
            type: String,
            required: true,
        },
        options: {
            type: Array as PropType<{ value: string | number, label: string }[]>,
            required: false,
            default: () => [{ value: -1, label: 'Select an available option' }],
        },
        value: {
            type: String,
            required: false,
            default: '',
        },
        help: {
            type: String,
            required: false,
            default: '',
        }
    });
    const emit = defineEmits(['update:value']);
    const choicesSelect: Ref<HTMLElement | null> = ref(null);
    const helpButton: Ref<HTMLAnchorElement | null> = ref(null);
    let choicesInstance: Choices | null = null;
    let helpPopover: Popover | null = null;

    const buildChoices = () => {
        return props.options.map(option => ({
            value: option.value,
            label: `${option.label} `,
            selected: String(option.value) === String(props.value),
        }));
    };

    const syncChoices = () => {
        if(!choicesInstance) {
            return;
        }
        choicesInstance.clearStore();
        choicesInstance.setChoices(buildChoices(), 'value', 'label', true);
        if(props.value !== '' && props.value !== undefined) {
            choicesInstance.setChoiceByValue(props.value);
        }
    };

    onMounted(() => {
        if(!choicesSelect.value) {
            return;
        }

        choicesInstance = new Choices(choicesSelect.value, {
            searchEnabled: props.options.length > 20,
            shouldSort: false,
            itemSelectText: '',
            removeItemButton: false,
            duplicateItemsAllowed: false,
            placeholder: true,
            allowHTML: true,
            classNames: <ClassNames>{
                containerOuter: ['choices', 'text-body', 'm-0'],
                containerInner: ['choices__inner', 'text-start'],
                itemChoice: ['choices__item', 'text-start', 'w-100', 'm-0', 'pt-2', 'pb-2', 'ps-2', 'pe-2'],
                itemSelectable: ['choices__item--selectable'],
            }
        });

        syncChoices();

        choicesInstance.passedElement.element.addEventListener('change', () => {
            emit('update:value', choicesInstance?.getValue(true));
        });

        if(helpButton.value) {
            helpPopover = Popover.getOrCreateInstance(helpButton.value, {
                html: true,
                trigger: 'click',
                container: 'body',
                content: props.help.length > 0 ? props.help : props.name,
            });
        }
    });

    watch(() => props.options, () => {
        syncChoices();
    }, { deep: true });

    watch(() => props.value, (next) => {
        if(choicesInstance && next !== '' && next !== undefined) {
            choicesInstance.setChoiceByValue(next);
        }
    });

    watch(() => props.help, (next) => {
        if(helpPopover) {
            helpPopover.setContent({
                '.popover-body': next.length > 0 ? next : props.name,
            });
        }
    });

    onBeforeUnmount(() => {
        helpPopover?.dispose();
        helpPopover = null;
        choicesInstance?.destroy();
        choicesInstance = null;
    });
</script>

<template>
    <div class="form-group w-100">
        <div class="input-group mb-3 w-100 flex-nowrap">
            <span :id="name" class="input-group-text text-nowrap">{{ name }}</span>
            <select :id="'select'+name" ref="choicesSelect" :name="name" :aria-describedby="name">
                <option value="-1" class="form-select" disabled selected>
                    Select an available option
                </option>
            </select>
            <span :id="name+'help'" class="input-group-text flex-shrink-0">
                <a
                    ref="helpButton"
                    href="#"
                    role="button"
                    tabindex="0"
                    @click.prevent
                >?</a>
            </span>
        </div>
    </div>
</template>

<style scoped>
    .input-group :deep(.choices) {
        flex: 1 1 auto;
        min-width: 0;
        width: auto !important;
    }

    .input-group :deep(.choices__inner) {
        min-width: 0;
    }
</style>
