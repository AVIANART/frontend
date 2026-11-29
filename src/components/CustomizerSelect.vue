<script setup lang="ts">
    import { Ref, onBeforeUnmount, onMounted, ref } from 'vue';
    import { PropType } from 'vue';
    import { Popover } from 'bootstrap';
    import { WidgetSelectbox } from '@/scripts/types';
    import Choices, { ClassNames } from 'choices.js';
    import 'choices.js/public/assets/styles/choices.min.css';

    const props = defineProps({
        widget: {
            type: Object as PropType<WidgetSelectbox>,
            required: true,
        },
        name: {
            type: String,
            required: true,
        },
        inline: {
            type: Boolean,
            default: false,
        }
    });

    const emit = defineEmits(['update:value']);
    const choicesSelect: Ref<HTMLElement | null> = ref(null);
    const helpButton: Ref<HTMLAnchorElement | null> = ref(null);
    let choicesInstance: Choices | null = null;
    let helpPopover: Popover | null = null;

    const helpHtml = () => {
        if(props.widget.help?.length) {
            return `<div class="container"><pre class="pb-5 pe-3 mb-0 text-start">${props.widget.help.join('<br>')}</pre></div>`;
        }
        return props.widget.label;
    };

    const setValue = (newValue: string) => {
        choicesInstance?.setChoiceByValue(newValue);
        emit('update:value', choicesInstance?.getValue(true));
    };

    defineExpose({
        setValue,
    });

    onMounted(() => {
        if(!choicesSelect.value) {
            return;
        }

        choicesInstance = new Choices(choicesSelect.value, {
            searchEnabled: false,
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

        const resolvedChoices = props.widget.options.map(option => ({
            value: option.value,
            label: `${option.label} `,
            selected: option.value == props.widget.default,
        }));

        choicesInstance.setChoices(resolvedChoices, 'value', 'label', true);

        choicesInstance.passedElement.element.addEventListener('change', () => {
            emit('update:value', choicesInstance?.getValue(true));
        });

        if(helpButton.value) {
            helpPopover = Popover.getOrCreateInstance(helpButton.value, {
                html: true,
                trigger: 'click',
                container: 'body',
                content: helpHtml(),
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
    <div :class="'form-group' + (inline ? ' d-inline-block w-50' : ' w-100')">
        <div class="input-group mb-3 w-100 flex-nowrap">
            <span :id="name" class="input-group-text text-nowrap" style="width: 40% !important;">{{ widget.label }}</span>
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
