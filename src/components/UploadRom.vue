<script setup lang="ts">
    import { ref } from 'vue';
    import { BinaryFile, isJapanese10Rom } from '@avianart/rom-patcher-ts';
    import { useRomStore } from '@/scripts/stores/romStore';

    const emit = defineEmits<{
        uploaded: [ok: boolean]
    }>();

    const romStore = useRomStore();
    const message = ref('Please upload your legally obtained JP 1.0 ROM (Zelda no Densetsu - Kamigami no Triforce)');
    const fileInput = ref<HTMLInputElement | null>(null);

    const onFileChange = async () => {
        const file = fileInput.value?.files?.[0];
        if(!file) {
            return;
        }
        try {
            const rom = await BinaryFile.fromBlob(file);
            if(!isJapanese10Rom(rom)) {
                message.value = 'Invalid ROM, please try again!';
                if(fileInput.value) {
                    fileInput.value.value = '';
                }
                emit('uploaded', false);
                return;
            }
            romStore.setJpRomBytes(rom.u8);
            message.value = 'JP 1.0 ROM cached successfully.';
            emit('uploaded', true);
        } catch (error) {
            message.value = 'Invalid ROM, please try again!';
            if(fileInput.value) {
                fileInput.value.value = '';
            }
            emit('uploaded', false);
            console.error(error);
        }
    };
</script>

<template>
    <h4>{{ message }}</h4>
    <br><br>
    <input ref="fileInput" type="file" name="jpRom" accept=".sfc,.smc,application/octet-stream" @change="onFileChange">
    <br><br>
</template>
