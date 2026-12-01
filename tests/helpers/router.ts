import {
    createMemoryHistory,
    createRouter,
    type RouteRecordRaw,
    type Router,
} from 'vue-router';

/** Live URL surface mirrored from `src/main.ts` (history mode uses memory history in tests). */
export const appRouteRecords: RouteRecordRaw[] = [
    { path: '/', name: 'Home', component: { template: '<div>home</div>' } },
    { path: '/generate', name: 'Generate', component: { template: '<div>generate</div>' } },
    { path: '/generate/:mode', name: 'Generate Mode', component: { template: '<div>generate-mode</div>' } },
    { path: '/mmmm', name: 'MMMM', component: { template: '<div>mmmm</div>' } },
    { path: '/perm/:hash', name: 'Permlink', component: { template: '<div>perm</div>' } },
    { path: '/customize', name: 'Customizer', component: { template: '<div>customize</div>' } },
    { path: '/customize/:preset', name: 'Customize Preset', component: { template: '<div>customize-preset</div>' } },
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: { template: '<div>404</div>' } },
];

export function createAppRouter(overrides: RouteRecordRaw[] = appRouteRecords): Router {
    return createRouter({
        history: createMemoryHistory(),
        routes: overrides,
    });
}

export async function readyRouter(router: Router, path = '/') {
    await router.push(path);
    await router.isReady();
    return router;
}
