<script setup lang="ts">
    import { onMounted, watch } from 'vue';
    import { useRoute } from 'vue-router';
    import CategoryList from '@components/CategoryList.vue';
    import SlideToggle from '@components/SlideToggle.vue';
    import { useSeedGeneration } from '@/scripts/composables/useSeedGeneration';
    import { useGenerationStore } from '@/scripts/stores/generationStore';

    const route = useRoute();
    const generation = useGenerationStore();
    const {
        generating,
        header,
        message,
        debugLog,
        bunnySrc,
        generatePreset,
        generateMystery,
    } = useSeedGeneration();

    const startMode = async (mode: string) => {
        if(mode === 'mystery') {
            const payload = generation.mysteryPayload;
            if(!payload) {
                return;
            }
            await generateMystery(payload, 'Generating an MMMM seed...');
            return;
        }
        if(mode === 'custom') {
            const payload = generation.customPayload;
            if(!payload) {
                return;
            }
            await generatePreset(
                { namespace: payload.namespace, preset: payload.preset },
                payload.flags,
                'Generating a custom seed...',
            );
            return;
        }
        await generatePreset(
            mode,
            generation.isRace ? { race: true } : {},
            `Generating a ${mode} seed...`,
        );
    };

    const tryStartFromRoute = () => {
        const mode = route.params.mode;
        if(typeof mode === 'string' && mode.length > 0) {
            void startMode(mode);
        }
    };

    // Same component instance is reused for /generate and /generate/:mode.
    onMounted(() => {
        tryStartFromRoute();
    });
    watch(() => route.params.mode, () => {
        tryStartFromRoute();
    });
</script>

<template>
    <template v-if="generating">
        {{ header }}
        <br><img :src="bunnySrc" alt="Generating..."><br>
        {{ message }}
        <pre v-if="debugLog">{{ debugLog }}</pre>
    </template>
    <template v-else>
        <p class="h4">Generate a seed!</p>
        <div class="row-sm mb-3">
            <SlideToggle v-model="generation.isRace" label="Seed is for a Race" />
        </div>
        <hr>
        <suspense>
            <CategoryList />
            <template #fallback>loading...</template>
        </suspense>
        <hr>
        <div class="row-sm mt-3">
            <SlideToggle v-model="generation.isRace" label="Seed is for a Race" />
        </div>
    </template>
</template>
