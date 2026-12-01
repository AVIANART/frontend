import { describe, expect, it } from 'vitest';

import {
    ARROW_PACKS,
    BOMB_PACKS,
    RUPEE_PACKS,
    clampCount,
    clampEquipmentCount,
    collapseFromNames,
    emptyStartInventoryState,
    expandPacks,
    expandToNames,
    formatPackBreakdown,
    normalizeCounts,
    normalizeResources,
    normalizeStartInventoryState,
    resourcePackBreakdown,
} from '@/scripts/startInventory';

describe('startInventory clamps and normalize', () => {
    it('clamps counts into valid ranges', () => {
        expect(clampCount(-3, 5)).toBe(0);
        expect(clampCount(9.7, 5)).toBe(5);
        expect(clampCount('nope', 5)).toBe(0);
        expect(clampCount(Number.NaN, 5)).toBe(0);
        expect(clampEquipmentCount('Bottle', 99)).toBe(4);
        expect(clampEquipmentCount('Missing Item', 2)).toBe(0);
    });

    it('normalizes counts, resources, and full state', () => {
        expect(normalizeCounts(undefined).Hookshot).toBe(0);
        expect(normalizeCounts({ Hookshot: 5, Bottle: 9 }).Bottle).toBe(4);
        expect(normalizeCounts({ Hookshot: 5 }).Hookshot).toBe(1);

        expect(normalizeResources(undefined).rupees).toBe(0);
        expect(normalizeResources({ rupees: 20000, bombs: -1 }).rupees).toBe(9999);
        expect(normalizeResources({ bombs: -1 }).bombs).toBe(0);

        const normalized = normalizeStartInventoryState({
            enabled: 1 as unknown as boolean,
            counts: { Hookshot: 3 },
            resources: { rupees: 50 },
            extras: ['Keep', 5 as unknown as string, ''],
        });
        expect(normalized.enabled).toBe(true);
        expect(normalized.counts.Hookshot).toBe(1);
        expect(normalized.resources.rupees).toBe(50);
        expect(normalized.extras).toEqual(['Keep', '']);
        expect(emptyStartInventoryState().enabled).toBe(false);
    });
});

describe('startInventory packs', () => {
    it('expands totals greedily and formats breakdowns', () => {
        expect(expandPacks(125, RUPEE_PACKS)).toEqual([
            'Rupees (100)',
            'Rupees (20)',
            'Rupees (5)',
        ]);
        expect(expandPacks(0, BOMB_PACKS)).toEqual([]);
        expect(formatPackBreakdown([])).toBe('(none)');
        expect(formatPackBreakdown(['Rupees (100)', 'Rupees (100)', 'Rupees (20)']))
            .toBe('2× Rupees (100), 1× Rupees (20)');

        const breakdown = resourcePackBreakdown({
            rupees: 20,
            heartContainers: 2,
            heartPieces: 1,
            bombs: 4,
            arrows: 11,
        });
        expect(breakdown.rupees).toBe('1× Rupees (20)');
        expect(breakdown.bombs).toBe('1× Bombs (3), 1× Single Bomb');
        expect(breakdown.arrows).toBe('1× Arrows (10), 1× Single Arrow');
        expect(breakdown.hearts).toBe('2× Boss Heart Container, 1× Piece of Heart');
        expect(expandPacks(11, ARROW_PACKS)).toEqual(['Arrows (10)', 'Single Arrow']);
    });
});

describe('startInventory expand/collapse round-trips', () => {
    it('collapses YAML names into UI state', () => {
        const collapsed = collapseFromNames([
            'Hookshot',
            'Hookshot',
            'Bottle (Red Potion)',
            'Bottle',
            'Rupees (100)',
            'Rupees (20)',
            'Bombs (10)',
            'Single Bomb',
            'Arrows (10)',
            'Boss Heart Container',
            'Sanctuary Heart Container',
            'Piece of Heart',
            'Piece of Heart',
            'Piece of Heart',
            'Piece of Heart',
            'Custom Charm',
            '  ',
            '',
        ]);

        expect(collapsed.counts.Hookshot).toBe(1);
        expect(collapsed.counts.Bottle).toBe(2);
        expect(collapsed.resources.rupees).toBe(120);
        expect(collapsed.resources.bombs).toBe(10);
        expect(collapsed.resources.arrows).toBe(10);
        expect(collapsed.resources.heartContainers).toBe(2);
        expect(collapsed.resources.heartPieces).toBe(3);
        expect(collapsed.extras).toEqual(['Custom Charm']);
    });

    it('round-trips equipment, resources, and extras', () => {
        const state = normalizeStartInventoryState({
            enabled: true,
            counts: {
                Hookshot: 1,
                Bottle: 2,
                'Progressive Sword': 3,
            },
            resources: {
                rupees: 125,
                heartContainers: 1,
                heartPieces: 2,
                bombs: 4,
                arrows: 11,
            },
            extras: ['Custom Charm', '  padded  '],
        });

        const names = expandToNames(state);
        expect(names.filter(n => n === 'Hookshot')).toHaveLength(1);
        expect(names.filter(n => n === 'Bottle')).toHaveLength(2);
        expect(names.filter(n => n === 'Progressive Sword')).toHaveLength(3);
        expect(names).toContain('Boss Heart Container');
        expect(names.filter(n => n === 'Piece of Heart')).toHaveLength(2);
        expect(names).toContain('Rupees (100)');
        expect(names).toContain('Custom Charm');
        expect(names).toContain('padded');

        const again = collapseFromNames(names);
        expect(again.counts.Hookshot).toBe(1);
        expect(again.counts.Bottle).toBe(2);
        expect(again.counts['Progressive Sword']).toBe(3);
        expect(again.resources.rupees).toBe(125);
        expect(again.resources.bombs).toBe(4);
        expect(again.resources.arrows).toBe(11);
        expect(again.resources.heartContainers).toBe(1);
        expect(again.resources.heartPieces).toBe(2);
        expect(again.extras).toEqual(['Custom Charm', 'padded']);
    });
});
