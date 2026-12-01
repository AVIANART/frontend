import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

const srcRoot = fileURLToPath(new URL('./src', import.meta.url));
const componentsRoot = fileURLToPath(new URL('./src/components', import.meta.url));
const viewsRoot = fileURLToPath(new URL('./src/views', import.meta.url));
const romPatcherEntry = fileURLToPath(new URL('./RomPatcherTS/src/index.ts', import.meta.url));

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
        name: 'unit',
        environment: 'happy-dom',
        setupFiles: ['./tests/setup.ts'],
        include: [
            'tests/unit/**/*.{test,spec}.ts',
            'tests/components/**/*.{test,spec}.ts',
            'tests/views/**/*.{test,spec}.ts',
            'tests/rom/**/*.{test,spec}.ts',
        ],
        exclude: [
            'tests/e2e/**',
            'tests/live/**',
            'node_modules/**',
            'dist/**',
        ],
        coverage: {
            provider: 'v8',
            reportsDirectory: './coverage',
            include: [
                'src/**/*.{ts,vue}',
                'RomPatcherTS/src/**/*.{ts,vue}',
            ],
            exclude: [
                '**/*.d.ts',
                '**/sprites.json',
                '**/instrumentData.json',
                'src/scripts/types.ts',
                'RomPatcherTS/src/types/**',
                '**/node_modules/**',
                '**/dist/**',
            ],
            thresholds: {
                lines: 90,
                branches: 85,
            },
        },
    },
});
