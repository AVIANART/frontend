import { describe, expect, it } from 'vitest';
import { appRouteRecords, createAppRouter, readyRouter } from '../helpers/router';

describe('router contract', () => {
    it('registers the live URL surface from main.ts', () => {
        const paths = appRouteRecords.map((route) => route.path);
        expect(paths).toEqual([
            '/',
            '/generate',
            '/generate/:mode',
            '/mmmm',
            '/perm/:hash',
            '/customize',
            '/customize/:preset',
            '/:pathMatch(.*)*',
        ]);
        expect(appRouteRecords.map((route) => route.name)).toEqual([
            'Home',
            'Generate',
            'Generate Mode',
            'MMMM',
            'Permlink',
            'Customizer',
            'Customize Preset',
            'NotFound',
        ]);
    });

    it('resolves known routes and catch-all 404 with history-style navigation', async () => {
        const router = createAppRouter();

        await readyRouter(router, '/');
        expect(router.currentRoute.value.name).toBe('Home');

        await router.push('/generate');
        expect(router.currentRoute.value.name).toBe('Generate');

        await router.push('/generate/truepothunt');
        expect(router.currentRoute.value.name).toBe('Generate Mode');
        expect(router.currentRoute.value.params.mode).toBe('truepothunt');

        await router.push('/mmmm');
        expect(router.currentRoute.value.name).toBe('MMMM');

        await router.push('/perm/Cfu6NPAt0');
        expect(router.currentRoute.value.name).toBe('Permlink');
        expect(router.currentRoute.value.params.hash).toBe('Cfu6NPAt0');

        await router.push('/customize');
        expect(router.currentRoute.value.name).toBe('Customizer');

        await router.push('/customize/keysanity');
        expect(router.currentRoute.value.name).toBe('Customize Preset');
        expect(router.currentRoute.value.params.preset).toBe('keysanity');

        await router.push('/does-not-exist');
        expect(router.currentRoute.value.name).toBe('NotFound');
        expect(router.currentRoute.value.matched.at(-1)?.path).toBe('/:pathMatch(.*)*');
    });
});
