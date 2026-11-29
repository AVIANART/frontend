import { onBeforeUnmount, ref } from 'vue';
import { useRouter } from 'vue-router';
import API from '@/scripts/api/api';
import type { GenerateFlags, GenerateQueued, MysteryOptions, PresetRef, SeedResponse } from '@/scripts/types';

const MAX_POLL_ATTEMPTS = 600;
const POLL_INTERVAL_MS = 1000;

export function useSeedGeneration() {
    const router = useRouter();
    const api = new API();

    const generating = ref(false);
    const header = ref('');
    const message = ref('');
    const debugLog = ref('');
    const bunnySrc = ref('/images/bunnySkate.gif');
    const currentHash = ref('');

    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let pollAttempts = 0;

    const clearPoll = () => {
        if(pollTimer !== null) {
            clearInterval(pollTimer);
            pollTimer = null;
        }
        pollAttempts = 0;
    };

    const fail = (detail?: string) => {
        generating.value = true;
        message.value = 'Generation failed :(';
        bunnySrc.value = '/images/bunnyDie.gif';
        if(detail) {
            debugLog.value = 'Debug info: ' + detail;
        }
        clearPoll();
    };

    const isComplete = (seed: SeedResponse): boolean => {
        return !!seed.patch;
    };

    const isFailed = (seed: SeedResponse): boolean => {
        return seed.status === 'failure' || seed.message === 'Failure';
    };

    const beginPolling = (hash: string) => {
        currentHash.value = hash;
        clearPoll();
        pollTimer = setInterval(async () => {
            try {
                const seed = await api.getSeed(hash);
                if(isComplete(seed)) {
                    clearPoll();
                    await router.push('/perm/' + hash);
                    return;
                }
                if(isFailed(seed)) {
                    fail(seed.stderr ?? seed.message);
                    return;
                }
                const attempts = seed.attempts ?? '?';
                const elapsed = seed.starttime
                    ? Math.floor(Date.now() / 1000) - seed.starttime
                    : 0;
                message.value = `${seed.message ?? 'Generating...'} - Attempts ${attempts} - Time taken: ${elapsed} seconds`;
                pollAttempts++;
                if(pollAttempts > MAX_POLL_ATTEMPTS) {
                    fail('Timed out waiting for seed');
                }
            } catch (error) {
                fail(String(error));
            }
        }, POLL_INTERVAL_MS);
    };

    const startFromQueued = (queued: GenerateQueued, title: string) => {
        if(!queued?.hash || (queued.status !== 'generating' && queued.status !== 'postgen' && queued.status !== 'pregeneration')) {
            fail(queued?.message ?? JSON.stringify(queued));
            return;
        }
        generating.value = true;
        header.value = title;
        bunnySrc.value = '/images/bunnySkate.gif';
        debugLog.value = '';
        message.value = queued.message
            ? `${queued.message} - Attempts ${queued.attempts ?? 1}`
            : `Queued - Attempts ${queued.attempts ?? 1}`;
        beginPolling(queued.hash);
    };

    const generatePreset = async (
        target: string | PresetRef,
        flags: GenerateFlags = {},
        title = 'Generating seed...',
    ) => {
        generating.value = true;
        header.value = title;
        bunnySrc.value = '/images/bunnySkate.gif';
        debugLog.value = '';
        message.value = 'Starting generation...';
        try {
            const queued = await api.generatePreset(target, flags);
            startFromQueued(queued, title);
        } catch (error) {
            fail(String(error));
        }
    };

    const generateMystery = async (
        payload: MysteryOptions,
        title = 'Generating an MMMM seed...',
    ) => {
        generating.value = true;
        header.value = title;
        bunnySrc.value = '/images/bunnySkate.gif';
        debugLog.value = '';
        message.value = 'Starting generation...';
        try {
            const queued = await api.generateMystery(payload);
            startFromQueued(queued, title);
        } catch (error) {
            fail(String(error));
        }
    };

    onBeforeUnmount(() => {
        clearPoll();
    });

    return {
        generating,
        header,
        message,
        debugLog,
        bunnySrc,
        currentHash,
        generatePreset,
        generateMystery,
        clearPoll,
    };
}
