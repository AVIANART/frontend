<script setup lang="ts">
    import { computed, onMounted, ref } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import { saveAs } from 'file-saver';
    import {
        BinaryFile,
        RomPatcher,
        ZsprSprite,
        type AdjusterOptions,
    } from '@avianart/rom-patcher-ts';
    import UploadRom from '@components/UploadRom.vue';
    import RomPatchOptions from '@components/RomPatchOptions.vue';
    import API from '@/scripts/api/api';
    import { applyJsonPatch } from '@/scripts/rom/applyJsonPatch';
    import { useRomStore } from '@/scripts/stores/romStore';
    import type { SeedMeta, SeedResponse } from '@/scripts/types';

    const route = useRoute();
    const router = useRouter();
    const api = new API();
    const romStore = useRomStore();

    const hash = computed(() => String(route.params.hash ?? ''));
    const loading = ref(true);
    const saving = ref(false);
    const saveError = ref('');
    const seed = ref<SeedResponse | null>(null);
    const notes = ref('');
    const seedName = ref('Seed Information');
    const showMeta = ref(false);

    const meta = computed<SeedMeta>(() => seed.value?.spoiler?.meta ?? {});
    const isRace = computed(() => {
        const race = meta.value.race as unknown;
        if(race === false || race === 0 || race === '0' || race === 'No' || race == null || race === '') {
            return false;
        }
        return true;
    });
    const isLegacy = computed(() => seed.value?.type === 'legacy' || !!seed.value?.legacy);
    const createdAt = computed(() => {
        const gentime = meta.value.gentime ?? seed.value?.meta?.gentime;
        return typeof gentime === 'number' && gentime > 0 ? gentime * 1000 : 0;
    });
    const canSave = computed(() => !!seed.value?.patch && romStore.hasRom && !saving.value);

    const normalizeSeed = (raw: SeedResponse): SeedResponse => {
        const next: SeedResponse = { ...raw };
        if(!next.spoiler) {
            next.spoiler = { meta: {} };
        }
        if(!next.spoiler.meta) {
            next.spoiler.meta = {};
        }
        const seedMeta = next.spoiler.meta;

        if(next.vt) {
            seedMeta.seed_name = String(seedMeta.name ?? seedMeta.seed_name ?? '');
            seedMeta.seed_notes = String(seedMeta.notes ?? seedMeta.seed_notes ?? '');
            seedMeta.version = 'alttpr.com';
            seedMeta.race = seedMeta.tournament;
            next.type = 'vt';
        }

        if(seedMeta.versions && !seedMeta.version) {
            seedMeta.version = JSON.stringify(seedMeta.versions);
        }

        if(typeof seedMeta.user_notes === 'string' && seedMeta.user_notes.includes('||')) {
            const [namePart, notesPart] = seedMeta.user_notes.split('||');
            seedMeta.seed_name = namePart;
            seedMeta.seed_notes = notesPart;
        }

        if(next.type === 'legacy') {
            seedMeta.seed_name = 'v1 Casual';
            seedMeta.seed_notes = 'This was generated with the ALTTP Randomizer Version 1.0. Please do not report bugs for this legacy build in the discord.';
        }

        return next;
    };

    const downloadSpoiler = () => {
        if(!seed.value?.spoiler || isRace.value) {
            return;
        }
        const blob = new Blob([JSON.stringify(seed.value.spoiler, null, 4)], {
            type: 'application/json',
        });
        saveAs(blob, `alttprcustom - DR__${hash.value}_Spoiler.txt`);
    };

    const loadSprite = async (): Promise<ZsprSprite | null> => {
        const url = romStore.settings.spriteUrl;
        if(!url) {
            return null;
        }
        // Vanilla Link keeps the seed's default Nintendo credit.
        if(url.includes('001.link.1.zspr')) {
            return null;
        }
        try {
            const response = await fetch(url);
            if(!response.ok) {
                return null;
            }
            const bytes = await response.arrayBuffer();
            const sprite = ZsprSprite.fromBytes(bytes);
            // Fallback: some ZSPRs omit ASCII author; use sprites API metadata.
            if(!sprite.authorCredits) {
                try {
                    const sprites = await api.getSprites();
                    const match = sprites.find((entry) => entry.file === url);
                    if(match?.author) {
                        sprite.setAuthorName(match.author);
                    }
                } catch {
                    // Metadata is optional; ZSPR author (if any) already applied.
                }
            }
            return sprite;
        } catch (error) {
            console.error('Failed to load sprite', error);
            return null;
        }
    };

    const saveRom = async () => {
        if(!seed.value?.patch) {
            return;
        }
        const romBytes = romStore.getJpRomBytes();
        if(!romBytes) {
            saveError.value = 'No JP ROM cached.';
            return;
        }

        saving.value = true;
        saveError.value = '';
        try {
            const romCopy = Uint8Array.from(romBytes);
            let rom = new BinaryFile(romCopy, `${hash.value}.sfc`);

            const bpsUrl = seed.value.basepatch?.bps;
            if(bpsUrl) {
                const bpsRes = await fetch(bpsUrl);
                if(!bpsRes.ok) {
                    throw new Error('Failed to download basepatch BPS');
                }
                const bpsBuf = await bpsRes.arrayBuffer();
                rom = await new RomPatcher().apply(rom, bpsBuf, { validateBps: true });
            }

            rom = applyJsonPatch(rom, seed.value.patch);

            const sprite = await loadSprite();
            const adjust: AdjusterOptions = {
                heartBeep: romStore.settings.heartBeep,
                heartColor: romStore.settings.heartColor,
                music: romStore.settings.music,
                msu1Resume: romStore.settings.msu1Resume,
                quickswap: romStore.settings.quickswap,
                reduceFlashing: romStore.settings.reduceFlashing,
                overworldPalettes: romStore.settings.overworldPalettes,
                underworldPalettes: romStore.settings.underworldPalettes,
                shuffleSfx: romStore.settings.shuffleSfx,
                shuffleSfxInstruments: romStore.settings.shuffleSfxInstruments,
                shuffleSongInstruments: romStore.settings.shuffleSongInstruments,
                pseudoboots: !isLegacy.value && romStore.settings.pseudoboots,
                freeLampCone: !isLegacy.value && !isRace.value && romStore.settings.freeLampCone,
                sprite,
            };
            rom = new RomPatcher().adjust(rom, adjust);

            saveAs(rom.toBlob(), `AVIANART-${hash.value}.sfc`);
        } catch (error) {
            console.error(error);
            saveError.value = String(error);
        } finally {
            saving.value = false;
        }
    };

    const onRomUploaded = (ok: boolean) => {
        if(ok) {
            // store already updated
        }
    };

    onMounted(async () => {
        if(!hash.value) {
            await router.push('/404');
            return;
        }
        loading.value = true;
        try {
            const raw = await api.getSeed(hash.value);
            if(raw.status === 'generating' || raw.status === 'pregeneration' || raw.status === 'failure') {
                // Still generating or failed — treat missing completed seed as 404 for direct visits.
                if(!raw.patch) {
                    await router.push('/404');
                    return;
                }
            }
            if(!raw || (!raw.patch && !raw.spoiler)) {
                await router.push('/404');
                return;
            }
            const normalized = normalizeSeed(raw);
            seed.value = normalized;
            seedName.value = String(normalized.spoiler?.meta?.seed_name ?? 'Seed Information');
            notes.value = String(normalized.spoiler?.meta?.seed_notes ?? '');
        } catch (error) {
            console.error(error);
            await router.push('/404');
        } finally {
            loading.value = false;
        }
    });
</script>

<template>
    <div class="container">
        <template v-if="!romStore.hasRom">
            <UploadRom @uploaded="onRomUploaded" />
        </template>
        <template v-else>
            <h3 class="mb-3">
                {{ seedName }}
            </h3>
            <template v-if="loading">
                Loading seed...
            </template>
            <template v-else-if="seed">
                <div class="row">
                    <div class="col-sm-7">
                        <div class="row">
                            <div class="col-sm-3">
                                <small>Required:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>{{ meta.logic }}</small>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-sm-3">
                                <small>Build:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>{{ meta.version }}</small>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-sm-3">
                                <small>Accessibility:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>{{ meta.accessibility }}</small>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-sm-3">
                                <small>World State:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>{{ meta.mode }}</small>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-sm-3">
                                <small>Swords:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>{{ meta.weapons }}</small>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-sm-3">
                                <small>Goal:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>{{ meta.goal }}</small>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-sm-3">
                                <small>Permalink:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>https://avianart.games/perm/{{ hash }}</small>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-sm-3">
                                <small>Created:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>
                                    <Timeago v-if="createdAt > 0" class="timestamp" :datetime="createdAt" />
                                    <template v-else>Unknown</template>
                                </small>
                            </div>
                        </div>
                        <div v-if="notes" class="row">
                            <div class="col-sm-3">
                                <small>Notes:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>{{ notes }}</small>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-sm-3">
                                <small>File Select Hash:</small>
                            </div>
                            <div class="col-sm-9">
                                <small>{{ meta.hash }}</small>
                            </div>
                        </div>
                        <div class="row mt-2">
                            <div class="col">
                                <button type="button" class="btn btn-sm btn-secondary" @click="showMeta = !showMeta">
                                    {{ showMeta ? 'Hide Meta' : 'Show Meta' }}
                                </button>
                                <pre v-if="showMeta" class="mt-2 text-start">{{ meta }}</pre>
                            </div>
                        </div>
                    </div>
                    <div class="col text-center">
                        <p>
                            <button
                                v-if="!isRace"
                                type="button"
                                class="av_btn info btn-light me-2"
                                @click="downloadSpoiler"
                            >
                                Download Spoiler
                            </button>
                            <button
                                type="button"
                                class="av_btn confirm"
                                :disabled="!canSave"
                                @click="saveRom"
                            >
                                {{ saving ? 'Saving…' : 'Save Rom' }}
                            </button>
                        </p>
                        <p v-if="saveError" class="text-danger">
                            {{ saveError }}
                        </p>
                        <RomPatchOptions :race="meta.race" :legacy="isLegacy" />
                    </div>
                </div>
            </template>
        </template>
    </div>
</template>
