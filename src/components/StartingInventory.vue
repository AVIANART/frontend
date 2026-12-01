<script setup lang="ts">
    import { computed } from 'vue';
    import SlideToggle from '@/components/SlideToggle.vue';
    import {
        START_INVENTORY_ITEMS,
        RESOURCE_LIMITS,
        clampCount,
        clampEquipmentCount,
        resourcePackBreakdown,
        type StartInventoryResources,
        type StartInventoryState,
    } from '@/scripts/startInventory';

    const model = defineModel<StartInventoryState>({ required: true });

    const gridDisabled = computed(() => !model.value.enabled);

    const breakdown = computed(() => resourcePackBreakdown(model.value.resources));

    const setEnabled = (enabled: boolean | undefined) => {
        model.value = { ...model.value, enabled: Boolean(enabled) };
    };

    const setEquipmentCount = (itemName: string, n: number) => {
        const counts = { ...model.value.counts };
        counts[itemName] = clampEquipmentCount(itemName, n);
        model.value = { ...model.value, counts };
    };

    const setResource = (key: keyof StartInventoryResources, n: number, max: number) => {
        model.value = {
            ...model.value,
            resources: {
                ...model.value.resources,
                [key]: clampCount(n, max),
            },
        };
    };

    const removeExtra = (index: number) => {
        const extras = model.value.extras.filter((_, i) => i !== index);
        model.value = { ...model.value, extras };
    };
</script>

<template>
    <div class="container py-3">
        <div class="row justify-content-center mb-3">
            <div class="col-12 col-lg-10">
                <p class="mb-3">
                    Pick items and quantities for Link&rsquo;s starting inventory.
                    Enable the option below only when you want this applied to your seed.
                </p>
                <SlideToggle
                    :model-value="model.enabled"
                    label="Use custom starting inventory"
                    @update:model-value="setEnabled"
                />
            </div>
        </div>

        <div
            class="row justify-content-center"
            :class="{ 'opacity-50 pe-none': gridDisabled }"
            :aria-disabled="gridDisabled ? 'true' : 'false'"
        >
            <div class="col-12 col-lg-10">
                <h5 class="border-bottom pb-2 mb-3">Equipment</h5>
                <div class="row g-2 mb-4">
                    <div
                        v-for="item in START_INVENTORY_ITEMS"
                        :key="item.name"
                        class="col-12 col-sm-6 col-md-4 col-lg-3"
                    >
                        <div class="border rounded p-2 h-100 d-flex flex-column gap-2">
                            <div class="fw-semibold small">{{ item.name }}</div>
                            <div class="text-muted" style="font-size: 0.75rem;">max {{ item.max }}</div>
                            <div class="d-flex align-items-center gap-2 mt-auto">
                                <button
                                    type="button"
                                    class="btn btn-sm btn-outline-secondary"
                                    :aria-label="`Decrease ${item.name}`"
                                    :disabled="(model.counts[item.name] ?? 0) <= 0"
                                    @click="setEquipmentCount(item.name, (model.counts[item.name] ?? 0) - 1)"
                                >
                                    &minus;
                                </button>
                                <span class="text-center fw-semibold" style="min-width: 1.75rem;">
                                    {{ model.counts[item.name] ?? 0 }}
                                </span>
                                <button
                                    type="button"
                                    class="btn btn-sm btn-outline-secondary"
                                    :aria-label="`Increase ${item.name}`"
                                    :disabled="(model.counts[item.name] ?? 0) >= item.max"
                                    @click="setEquipmentCount(item.name, (model.counts[item.name] ?? 0) + 1)"
                                >
                                    +
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <h5 class="border-bottom pb-2 mb-3">Resources</h5>
                <div class="row g-3 mb-2">
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="start-inv-rupees">Rupees</label>
                        <div class="d-flex align-items-center gap-2">
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Decrease rupees"
                                :disabled="model.resources.rupees <= 0"
                                @click="setResource('rupees', model.resources.rupees - 1, RESOURCE_LIMITS.rupees)"
                            >
                                &minus;
                            </button>
                            <input
                                id="start-inv-rupees"
                                type="number"
                                class="form-control form-control-sm"
                                style="max-width: 7rem;"
                                min="0"
                                :max="RESOURCE_LIMITS.rupees"
                                :value="model.resources.rupees"
                                @change="setResource('rupees', Number(($event.target as HTMLInputElement).value), RESOURCE_LIMITS.rupees)"
                            >
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Increase rupees"
                                :disabled="model.resources.rupees >= RESOURCE_LIMITS.rupees"
                                @click="setResource('rupees', model.resources.rupees + 1, RESOURCE_LIMITS.rupees)"
                            >
                                +
                            </button>
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Add 100 rupees"
                                :disabled="model.resources.rupees >= RESOURCE_LIMITS.rupees"
                                @click="setResource('rupees', model.resources.rupees + 100, RESOURCE_LIMITS.rupees)"
                            >
                                +100
                            </button>
                        </div>
                        <div class="form-text">Packs: {{ breakdown.rupees }}</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="start-inv-hearts">Heart containers</label>
                        <div class="d-flex align-items-center gap-2">
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Decrease heart containers"
                                :disabled="model.resources.heartContainers <= 0"
                                @click="setResource('heartContainers', model.resources.heartContainers - 1, RESOURCE_LIMITS.heartContainers)"
                            >
                                &minus;
                            </button>
                            <input
                                id="start-inv-hearts"
                                type="number"
                                class="form-control form-control-sm"
                                style="max-width: 7rem;"
                                min="0"
                                :max="RESOURCE_LIMITS.heartContainers"
                                :value="model.resources.heartContainers"
                                @change="setResource('heartContainers', Number(($event.target as HTMLInputElement).value), RESOURCE_LIMITS.heartContainers)"
                            >
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Increase heart containers"
                                :disabled="model.resources.heartContainers >= RESOURCE_LIMITS.heartContainers"
                                @click="setResource('heartContainers', model.resources.heartContainers + 1, RESOURCE_LIMITS.heartContainers)"
                            >
                                +
                            </button>
                        </div>
                        <div class="form-text">Added on top of the default 3 hearts (max 20 total). {{ breakdown.hearts }}</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="start-inv-pieces">Heart pieces</label>
                        <div class="d-flex align-items-center gap-2">
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Decrease heart pieces"
                                :disabled="model.resources.heartPieces <= 0"
                                @click="setResource('heartPieces', model.resources.heartPieces - 1, RESOURCE_LIMITS.heartPieces)"
                            >
                                &minus;
                            </button>
                            <input
                                id="start-inv-pieces"
                                type="number"
                                class="form-control form-control-sm"
                                style="max-width: 7rem;"
                                min="0"
                                :max="RESOURCE_LIMITS.heartPieces"
                                :value="model.resources.heartPieces"
                                @change="setResource('heartPieces', Number(($event.target as HTMLInputElement).value), RESOURCE_LIMITS.heartPieces)"
                            >
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Increase heart pieces"
                                :disabled="model.resources.heartPieces >= RESOURCE_LIMITS.heartPieces"
                                @click="setResource('heartPieces', model.resources.heartPieces + 1, RESOURCE_LIMITS.heartPieces)"
                            >
                                +
                            </button>
                        </div>
                        <div class="form-text">0–3 (four pieces become another container).</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="start-inv-bombs">Bombs</label>
                        <div class="d-flex align-items-center gap-2">
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Decrease bombs"
                                :disabled="model.resources.bombs <= 0"
                                @click="setResource('bombs', model.resources.bombs - 1, RESOURCE_LIMITS.bombs)"
                            >
                                &minus;
                            </button>
                            <input
                                id="start-inv-bombs"
                                type="number"
                                class="form-control form-control-sm"
                                style="max-width: 7rem;"
                                min="0"
                                :max="RESOURCE_LIMITS.bombs"
                                :value="model.resources.bombs"
                                @change="setResource('bombs', Number(($event.target as HTMLInputElement).value), RESOURCE_LIMITS.bombs)"
                            >
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Increase bombs"
                                :disabled="model.resources.bombs >= RESOURCE_LIMITS.bombs"
                                @click="setResource('bombs', model.resources.bombs + 1, RESOURCE_LIMITS.bombs)"
                            >
                                +
                            </button>
                        </div>
                        <div class="form-text">Packs: {{ breakdown.bombs }}</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="start-inv-arrows">Arrows</label>
                        <div class="d-flex align-items-center gap-2">
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Decrease arrows"
                                :disabled="model.resources.arrows <= 0"
                                @click="setResource('arrows', model.resources.arrows - 1, RESOURCE_LIMITS.arrows)"
                            >
                                &minus;
                            </button>
                            <input
                                id="start-inv-arrows"
                                type="number"
                                class="form-control form-control-sm"
                                style="max-width: 7rem;"
                                min="0"
                                :max="RESOURCE_LIMITS.arrows"
                                :value="model.resources.arrows"
                                @change="setResource('arrows', Number(($event.target as HTMLInputElement).value), RESOURCE_LIMITS.arrows)"
                            >
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary"
                                aria-label="Increase arrows"
                                :disabled="model.resources.arrows >= RESOURCE_LIMITS.arrows"
                                @click="setResource('arrows', model.resources.arrows + 1, RESOURCE_LIMITS.arrows)"
                            >
                                +
                            </button>
                        </div>
                        <div class="form-text">Packs: {{ breakdown.arrows }}</div>
                    </div>
                </div>

                <div v-if="model.extras.length > 0" class="mt-4">
                    <h5 class="border-bottom pb-2 mb-3">Other items from preset</h5>
                    <p class="text-muted small">
                        These names are not in the editor catalog but will still be sent with the seed.
                    </p>
                    <ul class="list-group list-group-flush">
                        <li
                            v-for="(extra, index) in model.extras"
                            :key="`${extra}-${index}`"
                            class="list-group-item d-flex justify-content-between align-items-center px-0"
                        >
                            <span>{{ extra }}</span>
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-danger"
                                :aria-label="`Remove ${extra}`"
                                @click="removeExtra(index)"
                            >
                                Remove
                            </button>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</template>
