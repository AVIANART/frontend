import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import SlideToggle from '@components/SlideToggle.vue';
import { testingPinia } from '../helpers/pinia';

describe('App shell', () => {
    beforeEach(() => {
        document.documentElement.removeAttribute('data-bs-theme');
        document.head.querySelectorAll('link[rel="stylesheet"]').forEach((node) => node.remove());
        matchMediaStub(false);
    });

    afterEach(() => {
        document.documentElement.removeAttribute('data-bs-theme');
    });

    function matchMediaStub(matches: boolean) {
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: vi.fn().mockImplementation((query: string) => ({
                matches: query.includes('dark') ? matches : false,
                media: query,
                onchange: null,
                addListener: vi.fn(),
                removeListener: vi.fn(),
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
                dispatchEvent: vi.fn(),
            })),
        });
    }

    async function mountApp(initialTheme = 'avianart') {
        vi.resetModules();
        const pinia = testingPinia({
            initialState: {
                userCustomization: { theme: initialTheme },
            },
        });
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [{ path: '/', component: { template: '<div>home-slot</div>' } }],
        });
        await router.push('/');
        await router.isReady();

        const { default: App } = await import('@/App.vue');
        return mount(App, {
            global: {
                plugins: [pinia, router],
                components: { SlideToggle },
            },
        });
    }

    it('injects avianart theme and base styles by default', async () => {
        const wrapper = await mountApp('avianart');
        await flushPromises();

        const hrefs = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
            .map((el) => (el as HTMLLinkElement).href);
        expect(hrefs.some((href) => href.includes('/styles/avianart.css'))).toBe(true);
        expect(hrefs.some((href) => href.includes('/styles/base.css'))).toBe(true);
        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light');
        expect(wrapper.find('#logo').exists()).toBe(true);
        expect(wrapper.text()).toContain('home-slot');
    });

    it('toggles to boring theme and updates data-bs-theme', async () => {
        matchMediaStub(true);
        const wrapper = await mountApp('avianart');
        await flushPromises();

        const toggle = wrapper.find('input[type="checkbox"]');
        await toggle.setValue(true);
        await flushPromises();

        const hrefs = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
            .map((el) => (el as HTMLLinkElement).href);
        expect(hrefs.some((href) => href.includes('/styles/boring.css'))).toBe(true);
        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');

        await toggle.setValue(false);
        await flushPromises();
        const hrefsBack = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
            .map((el) => (el as HTMLLinkElement).href);
        expect(hrefsBack.some((href) => href.includes('/styles/avianart.css'))).toBe(true);
        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light');
    });

    it('reloads a persisted boring theme and prefers dark mode', async () => {
        matchMediaStub(true);
        const wrapper = await mountApp('boring');
        await flushPromises();

        const hrefs = [...document.head.querySelectorAll('link[rel="stylesheet"]')]
            .map((el) => (el as HTMLLinkElement).href);
        expect(hrefs.some((href) => href.includes('/styles/boring.css'))).toBe(true);
        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
        expect((wrapper.find('#logo').element as HTMLImageElement).src).toContain('AVIANART-2023-W.png');
    });
});