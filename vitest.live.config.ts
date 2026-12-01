import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

const srcRoot = fileURLToPath(new URL('./src', import.meta.url));
const componentsRoot = fileURLToPath(new URL('./src/components', import.meta.url));
const viewsRoot = fileURLToPath(new URL('./src/views', import.meta.url));
const romPatcherEntry = fileURLToPath(new URL('./RomPatcherTS/src/index.ts', import.meta.url));

/**
 * Live read-only GET contract suite against api.avianart.games.
 * Kept separate so `npm test` stays offline.
 */
export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            '@': srcRoot,
            '@components': componentsRoot,
            '@views': viewsRoot,
            '@avianart/rom-patcher-ts': romPatcherEntry,
        },
    },
    test: {
        name: 'live',
        // Node fetch (no happy-dom CORS) — this suite only hits the HTTP API.
        environment: 'node',
        include: ['tests/live/**/*.{test,spec}.ts'],
        exclude: ['node_modules/**', 'dist/**'],
        // Live suite talks to the network; keep retries off by default.
        fileParallelism: false,
        testTimeout: 30_000,
    },
});
