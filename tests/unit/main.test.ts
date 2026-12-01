import { beforeEach, describe, expect, it, vi } from 'vitest';

const mount = vi.fn();
const use = vi.fn(function use(this: { use: typeof use, mount: typeof mount }) {
    return this;
});
const createApp = vi.fn(() => ({ use, mount }));
const piniaUse = vi.fn();
const createPinia = vi.fn(() => ({ use: piniaUse }));
const createRouter = vi.fn(() => ({ name: 'router' }));
const createWebHistory = vi.fn(() => ({ name: 'history' }));
const persistedState = vi.fn();

vi.mock('vue', () => ({
    createApp,
}));

vi.mock('vue-router', () => ({
    createRouter,
    createWebHistory,
}));

vi.mock('pinia', () => ({
    createPinia,
}));

vi.mock('pinia-plugin-persistedstate', () => ({
    default: persistedState,
}));

vi.mock('vue-timeago3', () => ({
    default: { name: 'timeago' },
}));

vi.mock('@/App.vue', () => ({
    default: { name: 'App' },
}));

vi.mock('bootstrap/dist/css/bootstrap.min.css', () => ({}));
vi.mock('nouislider', () => ({}));
vi.mock('nouislider/dist/nouislider.css', () => ({}));
vi.mock('bootstrap', () => ({}));

describe('main bootstrap', () => {
    beforeEach(() => {
        vi.resetModules();
        createApp.mockClear();
        createPinia.mockClear();
        createRouter.mockClear();
        createWebHistory.mockClear();
        piniaUse.mockClear();
        use.mockClear();
        mount.mockClear();
    });

    it('wires pinia, router, timeago, and mounts App', async () => {
        await import('@/main.ts');

        expect(createPinia).toHaveBeenCalled();
        expect(piniaUse).toHaveBeenCalledWith(persistedState);
        expect(createWebHistory).toHaveBeenCalled();
        expect(createRouter).toHaveBeenCalledWith(expect.objectContaining({
            routes: expect.arrayContaining([
                expect.objectContaining({ path: '/' }),
                expect.objectContaining({ path: '/generate/:mode' }),
                expect.objectContaining({ path: '/perm/:hash' }),
                expect.objectContaining({ path: '/customize/:preset' }),
            ]),
        }));
        expect(createApp).toHaveBeenCalled();
        expect(use).toHaveBeenCalledTimes(3);
        expect(mount).toHaveBeenCalledWith('#app');
    });
});
