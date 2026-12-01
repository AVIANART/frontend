import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';

async function mountHome() {
    const { default: HomeView } = await import('@views/HomeView.vue');
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/', component: HomeView },
            { path: '/generate', component: { template: '<div />' } },
            { path: '/mmmm', component: { template: '<div />' } },
            { path: '/customize', component: { template: '<div />' } },
            { path: '/perm/:hash', component: { template: '<div />' } },
        ],
    });
    await router.push('/');
    await router.isReady();
    return mount(HomeView, {
        global: {
            plugins: [router],
            stubs: { 'i-jam-discord': true },
        },
    });
}

describe('HomeView', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.resetModules();
    });

    it('shows live community copy and primary CTAs', async () => {
        vi.resetModules();
        vi.stubEnv('DEV', true);
        const wrapper = await mountHome();
        await flushPromises();

        expect(wrapper.text()).toContain('AVIANART is the brainchild of StructuralMike and homemadebeer');
        expect(wrapper.text()).toContain('semi-competitive environment');
        expect(wrapper.text()).toContain('True Pot Hunt');
        expect(wrapper.text()).toContain('Invertacrismizer');
        expect(wrapper.text()).toContain('Anti-Vrosia');
        expect(wrapper.text()).toContain('Why is THAT there!?');
        expect(wrapper.text()).toContain('iS tHiS eVeN rAnDoMiZeD?');
        expect(wrapper.find('a[href="/generate"]').text()).toContain('Generate a Preset');
        expect(wrapper.find('a[href="/mmmm"]').text()).toContain('MMMM');
        expect(wrapper.find('a[href="/customize"]').text()).toContain('Use the Customizer');
    });

    it('shows development permlink buttons in DEV', async () => {
        vi.resetModules();
        vi.stubEnv('DEV', true);
        const wrapper = await mountHome();
        await flushPromises();

        expect(wrapper.text()).toContain('Development Links');
        expect(wrapper.find('a[href="/perm/Cfu6NPAt0"]').exists()).toBe(true);
        expect(wrapper.find('a[href="/perm/DlzjxA6tM"]').exists()).toBe(true);
        expect(wrapper.find('a[href="/perm/v1FiZ72J0vH"]').exists()).toBe(true);
    });

    it('hides development permlink buttons in production', async () => {
        vi.resetModules();
        vi.stubEnv('DEV', false);
        vi.stubEnv('PROD', true);
        const wrapper = await mountHome();
        await flushPromises();

        expect(wrapper.text()).not.toContain('Development Links');
        expect(wrapper.find('a[href="/perm/Cfu6NPAt0"]').exists()).toBe(false);
        expect(wrapper.find('a[href="/generate"]').exists()).toBe(true);
    });
});
