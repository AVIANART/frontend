import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import PresetMode from '@components/PresetMode.vue';
import type { Preset } from '@/scripts/types';

async function mountPreset(preset: Preset) {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/', component: { template: '<div />' } },
            { path: '/generate/:mode', component: { template: '<div />' } },
            { path: '/customize/:preset', component: { template: '<div />' } },
        ],
    });
    await router.push('/');
    await router.isReady();
    return mount(PresetMode, {
        props: { preset },
        global: { plugins: [router] },
    });
}

describe('PresetMode', () => {
    it('shows empty, short, html, and long descriptions', async () => {
        const empty = await mountPreset({
            name: 'Empty',
            slug: 'empty',
            category: 'testing',
            branch: 'VT',
            description: '',
        });
        expect(empty.text()).toContain('No description');

        const short = await mountPreset({
            name: 'Short',
            slug: 'short',
            category: 'testing',
            branch: 'VT',
            description: 'Plain short text',
        });
        expect(short.text()).toContain('Plain short text');

        const html = await mountPreset({
            name: 'Html',
            slug: 'html',
            category: 'testing',
            branch: 'VT',
            description: '<strong>Bold</strong>',
        });
        expect(html.html()).toContain('<strong>Bold</strong>');

        const long = await mountPreset({
            name: 'Long',
            slug: 'long',
            category: 'testing',
            branch: 'VT',
            description: 'x'.repeat(160),
        });
        expect(long.text()).toContain('Show/Hide Description');
        expect(long.find('#presetInfo-long').exists()).toBe(true);
    });

    it('shows Customize only for DR/DRUnstable/OWR/OWRDev/Kara', async () => {
        const customizable = ['DR', 'DRUnstable', 'OWR', 'OWRDev', 'Kara'];
        for(const branch of customizable) {
            const wrapper = await mountPreset({
                name: branch,
                slug: branch.toLowerCase(),
                category: 'testing',
                branch,
                description: 'ok',
            });
            expect(wrapper.find(`a[href="/customize/${branch.toLowerCase()}"]`).exists()).toBe(true);
            expect(wrapper.find(`a[href="/generate/${branch.toLowerCase()}"]`).exists()).toBe(true);
        }

        const blocked = await mountPreset({
            name: 'Vanilla',
            slug: 'vanilla',
            category: 'testing',
            branch: 'Vanilla',
            description: 'ok',
        });
        expect(blocked.find('a[href="/customize/vanilla"]').exists()).toBe(false);
        expect(blocked.find('a[href="/generate/vanilla"]').exists()).toBe(true);
    });
});
