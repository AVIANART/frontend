import { describe, expect, it, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createChoicesMock, createBootstrapUiMock } from '../helpers/mocks';
import { testingPinia } from '../helpers/pinia';
import spritesFixture from '../fixtures/sprites.json';

const { ChoicesMock } = createChoicesMock('normal');
const bootstrapUi = createBootstrapUiMock();
const getSprites = vi.fn();

vi.mock('choices.js', () => ({
    default: ChoicesMock,
}));

vi.mock('bootstrap', () => ({
    Popover: { getOrCreateInstance: bootstrapUi.getOrCreateInstance },
}));

vi.mock('@/scripts/api/api', () => ({
    default: class {
        getSprites = getSprites
    },
}));

describe('RomPatchOptions', () => {
    beforeEach(() => {
        getSprites.mockReset();
        getSprites.mockResolvedValue(spritesFixture.sprites);
        ChoicesMock.mockClear();
    });

    it('hides legacy-gated controls when legacy is true', async () => {
        const { default: RomPatchOptions } = await import('@components/RomPatchOptions.vue');
        const wrapper = mount(RomPatchOptions, {
            props: { legacy: true, race: false },
            global: {
                plugins: [testingPinia()],
                stubs: {
                    ChoicesSelect: {
                        props: ['name'],
                        template: '<div class="stub-choices">{{ name }}</div>',
                    },
                    SpriteSelector: {
                        template: '<div class="stub-sprite">Sprite</div>',
                    },
                    SlideToggle: {
                        props: ['label', 'modelValue'],
                        template: '<label>{{ label }}</label>',
                    },
                },
            },
        });
        await flushPromises();

        expect(wrapper.text()).not.toContain('Heart Beep');
        expect(wrapper.text()).not.toContain('Heart Color');
        expect(wrapper.text()).not.toContain('Background Music');
        expect(wrapper.text()).not.toContain('Pseudoboots');
        expect(wrapper.text()).not.toContain('Free lamp cone');
        expect(wrapper.text()).toContain('Sprite');
        expect(wrapper.text()).toContain('OW Palettes');
        expect(wrapper.text()).toContain('SFX Shuffle (Legacy)');
    });

    it('shows non-legacy controls and hides race-only gated ones for race seeds', async () => {
        const { default: RomPatchOptions } = await import('@components/RomPatchOptions.vue');
        const wrapper = mount(RomPatchOptions, {
            props: { legacy: false, race: true },
            global: {
                plugins: [testingPinia()],
                stubs: {
                    ChoicesSelect: {
                        props: ['name'],
                        template: '<div class="stub-choices">{{ name }}</div>',
                    },
                    SpriteSelector: {
                        template: '<div class="stub-sprite">Sprite</div>',
                    },
                    SlideToggle: {
                        props: ['label', 'modelValue'],
                        template: '<label>{{ label }}</label>',
                    },
                },
            },
        });
        await flushPromises();

        expect(wrapper.text()).toContain('Heart Beep');
        expect(wrapper.text()).toContain('Background Music');
        expect(wrapper.text()).not.toContain('Pseudoboots');
        expect(wrapper.text()).not.toContain('Free lamp cone');
    });

    it('writes settings from selectors and shows non-race extras', async () => {
        const { default: RomPatchOptions } = await import('@components/RomPatchOptions.vue');
        const pinia = testingPinia();
        const wrapper = mount(RomPatchOptions, {
            props: { legacy: false, race: false },
            global: {
                plugins: [pinia],
                stubs: {
                    ChoicesSelect: {
                        props: ['name', 'value'],
                        emits: ['update:value'],
                        template: '<button class="stub-choices" @click="$emit(\'update:value\', name === \'Heart Beep\' ? \'double\' : name === \'Heart Color\' ? \'blue\' : \'grayscale\')">{{ name }}</button>',
                    },
                    SpriteSelector: {
                        props: ['value'],
                        emits: ['update:value'],
                        template: '<button class="stub-sprite" @click="$emit(\'update:value\', \'https://example.test/s.zspr\')">Sprite</button>',
                    },
                    SlideToggle: {
                        props: ['label', 'modelValue'],
                        template: '<label>{{ label }}</label>',
                    },
                },
            },
        });
        await flushPromises();

        expect(wrapper.text()).toContain('Pseudoboots');
        expect(wrapper.text()).toContain('Free lamp cone');

        for(const btn of wrapper.findAll('button.stub-choices')) {
            await btn.trigger('click');
        }
        await wrapper.find('button.stub-sprite').trigger('click');
        await flushPromises();

        const { useRomStore } = await import('@/scripts/stores/romStore');
        const romStore = useRomStore(pinia);
        expect(romStore.settings.heartBeep).toBe('double');
        expect(romStore.settings.heartColor).toBe('blue');
        expect(romStore.settings.overworldPalettes).toBe('grayscale');
        expect(romStore.settings.underworldPalettes).toBe('grayscale');
        expect(romStore.settings.spriteUrl).toBe('https://example.test/s.zspr');
    });

    it('tolerates sprite fetch failures', async () => {
        getSprites.mockRejectedValueOnce(new Error('sprites down'));
        const { default: RomPatchOptions } = await import('@components/RomPatchOptions.vue');
        const wrapper = mount(RomPatchOptions, {
            props: { legacy: false, race: false },
            global: {
                plugins: [testingPinia()],
                stubs: {
                    ChoicesSelect: true,
                    SpriteSelector: { template: '<div class="stub-sprite">Sprite</div>' },
                    SlideToggle: true,
                },
            },
        });
        await flushPromises();
        expect(wrapper.find('.stub-sprite').exists()).toBe(true);
    });
});
