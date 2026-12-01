// @ts-check

import eslint from '@eslint/js';
import tsEsLint from 'typescript-eslint';
import stylisticTs from '@stylistic/eslint-plugin';
import vueEsLint from 'eslint-plugin-vue';
import vueEsLintParser from 'vue-eslint-parser';
import globals from 'globals';

export default [
    {
        ignores: [
            'dist/**',
            'coverage/**',
            'node_modules/**',
            'RomPatcherTS/**',
            'tests/**',
            'playwright-report/**',
            'test-results/**',
            'components.d.ts',
            'eslint.config.js',
            'src/scripts/rom/sprites.json',
            'src/scripts/rom/lttp-adjuster/**',
        ],
    },
    eslint.configs.recommended,
    ...tsEsLint.configs.recommended,
    stylisticTs.configs.recommended,
    ...vueEsLint.configs['flat/recommended'],
    {
        ignores: ['**/*.vue'],
        plugins: {
            '@stylistic': stylisticTs,
        },
        rules: {
            'semi': 'off',
            '@stylistic/brace-style': ['error', '1tbs', { allowSingleLine: true }],
            '@stylistic/semi': ['error', 'always'],
            '@stylistic/comma-dangle': 'off',
            '@stylistic/eol-last': 'off',
            '@stylistic/quotes': ['warn', 'single'],
            '@stylistic/indent': ['warn', 4],
            '@stylistic/no-multiple-empty-lines': 'off',
            '@stylistic/keyword-spacing': ['warn', { overrides: { for: { after: false }, switch: { after: false }, if: { after: false } } }],
            '@stylistic/member-delimiter-style': 'off',
            'preserve-caught-error': 'off',
            'vue/max-attributes-per-line': 'off',
            'vue/html-indent': ['warn', 4],
            'vue/singleline-html-element-content-newline': 'off',
            'vue/script-indent': ['error', 4, {
                baseIndent: 1,
                switchCase: 1,
                ignores: []
            }]
        },
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
            parser: vueEsLintParser,
            parserOptions: {
                parser: tsEsLint.parser,
                projectService: true,
                extraFileExtensions: ['.vue'],
            }
        }
    },
    {
        files: ['**/*.vue'],
        plugins: {
            '@stylistic': stylisticTs,
        },
        rules: {
            'semi': 'off',
            '@stylistic/brace-style': ['error', '1tbs', { allowSingleLine: true }],
            '@stylistic/semi': ['error', 'always'],
            '@stylistic/comma-dangle': 'off',
            '@stylistic/eol-last': 'off',
            '@stylistic/quotes': ['warn', 'single'],
            '@stylistic/indent': 'off',
            '@stylistic/no-multiple-empty-lines': 'off',
            '@stylistic/keyword-spacing': ['warn', { overrides: { for: { after: false }, switch: { after: false }, if: { after: false } } }],
            '@stylistic/member-delimiter-style': 'off',
            'vue/no-mutating-props': 'off',
            'vue/max-attributes-per-line': 'off',
            'vue/html-indent': ['warn', 4],
            'vue/singleline-html-element-content-newline': 'off',
            'vue/no-required-prop-with-default': 'off',
            'vue/script-indent': ['error', 4, {
                baseIndent: 1,
                switchCase: 1,
                ignores: []
            }]
        },
        languageOptions: {
            globals: {
                ...globals.browser,
            },
            parser: vueEsLintParser,
            parserOptions: {
                parser: tsEsLint.parser,
                projectService: true,
                extraFileExtensions: ['.vue'],
            }
        }
    }
];
