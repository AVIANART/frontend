<script setup lang="ts">
    import { PropType, Ref, onMounted, ref } from 'vue';
    import { Tooltip } from 'bootstrap';
    import SlideToggle from './SlideToggle.vue';
    import { WidgetBase, WidgetSelectbox } from '@/scripts/types';
    import CustomizerSelect from './CustomizerSelect.vue';

    const optionElement: Ref<typeof CustomizerSelect | typeof SlideToggle | null> = ref(null);
    const suppressCommand = ref(false);

    const setValue = (value: string | number | boolean | string[] | number[]) => {
        if(!optionElement.value) {
            return;
        }
        if(props.widget.type === 'checkbox') {
            suppressCommand.value = true;
            if(optionElement.value.setValue == undefined) {
                optionElement.value.checked = value as boolean;
            } else {
                optionElement.value.setValue(value as boolean);
            }
            emits('update:modelValue', value as boolean);
            suppressCommand.value = false;
            return;
        }
        if(optionElement.value.setValue == undefined) {
            optionElement.value.checked = value as boolean;
        } else {
            optionElement.value.setValue(value as string);
        }
    };

    const resetValue = () => {
        setValue(props.widget.default);
    };

    const handleClick = (value: boolean | undefined) => {
        if(value === undefined) return;
        emits('update:modelValue', value);
        if(value && !suppressCommand.value) {
            // Command handler for keydrop (user toggles only)
            emits('update:clicked', value);
        }
    };

    const handleUpdate = (value: string) => {
        emits('update:modelValue', value);
    };

    const props = defineProps({
        widget: {
            type: Object as PropType<WidgetBase>,
            required: true,
        },
        name: {
            type: String,
            required: true,
        },
        inline: {
            type: Boolean,
            default: false,
        },
    });

    const emits = defineEmits(['update:updateValue', 'update:modelValue', 'update:clicked']);

    defineExpose({
        get widget() {
            return props.widget;
        },
        setValue,
        resetValue
    });

    onMounted(() => {
        // Checkbox help uses native title tooltips; select help is owned by CustomizerSelect.
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return Tooltip.getOrCreateInstance(tooltipTriggerEl);
        });
    });
</script>

<template>
    <template v-if="widget.type === 'checkbox'">
        <div :class="'form-check' + (inline ? ' d-inline p-2' : '')" data-bs-toggle="tooltip" :title="widget.help ? widget.help.join('\n') : widget.label" role="button">
            <SlideToggle ref="optionElement" :label="widget.label" :small="true" @update:model-value="handleClick" />
        </div>
    </template>
    <template v-else-if="widget.type === 'selectbox'">
        <CustomizerSelect ref="optionElement" :widget="(widget as WidgetSelectbox)" :name="name" :inline="inline" @update:value="handleUpdate" />
    </template>
    <template v-else-if="widget.type === 'button'">
        <div :class="'input-group pb-4 pt-2' + (inline ? ' d-inline p-2' : '')">
            <button :id="name" ref="optionElement" class="btn btn-secondary btn-sm" :name="name" @update:model-value="handleClick" @click="emits('update:clicked')">{{ widget.label }}</button>
        </div>
    </template>
</template>