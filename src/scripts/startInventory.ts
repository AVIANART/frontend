/** Festive-style starting inventory catalog and pack expand/collapse. */

export type StartInventoryItem = {
    name: string
    max: number
};

/** Equipment steppers (Bottle capped at 4 for this UI). */
export const START_INVENTORY_ITEMS: readonly StartInventoryItem[] = [
    { name: 'Progressive Bow', max: 2 },
    { name: 'Blue Boomerang', max: 1 },
    { name: 'Red Boomerang', max: 1 },
    { name: 'Hookshot', max: 1 },
    { name: 'Mushroom', max: 1 },
    { name: 'Magic Powder', max: 1 },
    { name: 'Fire Rod', max: 1 },
    { name: 'Ice Rod', max: 1 },
    { name: 'Bombos', max: 1 },
    { name: 'Ether', max: 1 },
    { name: 'Quake', max: 1 },
    { name: 'Lamp', max: 1 },
    { name: 'Hammer', max: 1 },
    { name: 'Shovel', max: 1 },
    { name: 'Ocarina', max: 1 },
    { name: 'Bug Catching Net', max: 1 },
    { name: 'Book of Mudora', max: 1 },
    { name: 'Bottle', max: 4 },
    { name: 'Cane of Somaria', max: 1 },
    { name: 'Cane of Byrna', max: 1 },
    { name: 'Cape', max: 1 },
    { name: 'Magic Mirror', max: 1 },
    { name: 'Pegasus Boots', max: 1 },
    { name: 'Progressive Glove', max: 2 },
    { name: 'Flippers', max: 1 },
    { name: 'Moon Pearl', max: 1 },
    { name: 'Progressive Sword', max: 4 },
    { name: 'Progressive Shield', max: 3 },
    { name: 'Progressive Armor', max: 2 },
    { name: 'Magic Upgrade (1/2)', max: 1 },
];

const EQUIPMENT_NAMES = new Set(START_INVENTORY_ITEMS.map(item => item.name));

/** Rupee packs largest → smallest (greedy). */
export const RUPEE_PACKS: readonly { name: string, value: number }[] = [
    { name: 'Rupees (300)', value: 300 },
    { name: 'Rupees (100)', value: 100 },
    { name: 'Rupees (50)', value: 50 },
    { name: 'Rupees (20)', value: 20 },
    { name: 'Rupees (5)', value: 5 },
    { name: 'Rupee (1)', value: 1 },
];

/** Bomb packs largest → smallest. */
export const BOMB_PACKS: readonly { name: string, value: number }[] = [
    { name: 'Bombs (10)', value: 10 },
    { name: 'Bombs (3)', value: 3 },
    { name: 'Single Bomb', value: 1 },
];

/** Arrow packs largest → smallest. */
export const ARROW_PACKS: readonly { name: string, value: number }[] = [
    { name: 'Arrows (10)', value: 10 },
    { name: 'Single Arrow', value: 1 },
];

export const RESOURCE_LIMITS = {
    rupees: 9999,
    heartContainers: 17,
    heartPieces: 3,
    bombs: 10,
    arrows: 30,
} as const;

export type StartInventoryResources = {
    rupees: number
    heartContainers: number
    heartPieces: number
    bombs: number
    arrows: number
};

export type StartInventoryState = {
    enabled: boolean
    counts: Record<string, number>
    resources: StartInventoryResources
    /** Item names from presets that are outside the editable catalog. */
    extras: string[]
};

export function emptyResources(): StartInventoryResources {
    return {
        rupees: 0,
        heartContainers: 0,
        heartPieces: 0,
        bombs: 0,
        arrows: 0,
    };
}

export function emptyCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    for(const item of START_INVENTORY_ITEMS) {
        counts[item.name] = 0;
    }
    return counts;
}

export function emptyStartInventoryState(): StartInventoryState {
    return {
        enabled: false,
        counts: emptyCounts(),
        resources: emptyResources(),
        extras: [],
    };
}

export function clampCount(n: unknown, max: number): number {
    const value = Math.floor(Number(n) || 0);
    if(!Number.isFinite(value) || value < 0) {
        return 0;
    }
    return Math.min(value, max);
}

export function clampEquipmentCount(itemName: string, n: unknown): number {
    const meta = START_INVENTORY_ITEMS.find(item => item.name === itemName);
    if(!meta) {
        return 0;
    }
    return clampCount(n, meta.max);
}

export function normalizeCounts(source: Record<string, number> | undefined): Record<string, number> {
    const counts = emptyCounts();
    if(!source) {
        return counts;
    }
    for(const item of START_INVENTORY_ITEMS) {
        counts[item.name] = clampEquipmentCount(item.name, source[item.name]);
    }
    return counts;
}

export function normalizeResources(source: Partial<StartInventoryResources> | undefined): StartInventoryResources {
    return {
        rupees: clampCount(source?.rupees, RESOURCE_LIMITS.rupees),
        heartContainers: clampCount(source?.heartContainers, RESOURCE_LIMITS.heartContainers),
        heartPieces: clampCount(source?.heartPieces, RESOURCE_LIMITS.heartPieces),
        bombs: clampCount(source?.bombs, RESOURCE_LIMITS.bombs),
        arrows: clampCount(source?.arrows, RESOURCE_LIMITS.arrows),
    };
}

export function normalizeStartInventoryState(
    source: Partial<StartInventoryState> | undefined,
): StartInventoryState {
    return {
        enabled: Boolean(source?.enabled),
        counts: normalizeCounts(source?.counts),
        resources: normalizeResources(source?.resources),
        extras: Array.isArray(source?.extras)
            ? source.extras.filter((name): name is string => typeof name === 'string')
            : [],
    };
}

type PackDef = { name: string, value: number };

/** Expand a raw total into repeated pack item names (greedy). */
export function expandPacks(total: number, packs: readonly PackDef[]): string[] {
    const parts: string[] = [];
    let remaining = Math.max(0, Math.floor(total));
    for(const pack of packs) {
        while (remaining >= pack.value) {
            parts.push(pack.name);
            remaining -= pack.value;
        }
    }
    return parts;
}

/** Summarize pack list as "2× Rupees (100), 1× Rupees (20)". */
export function formatPackBreakdown(names: string[]): string {
    if(names.length === 0) {
        return '(none)';
    }
    const tallies = new Map<string, number>();
    for(const name of names) {
        tallies.set(name, (tallies.get(name) ?? 0) + 1);
    }
    return [...tallies.entries()].map(([name, count]) => `${count}× ${name}`).join(', ');
}

export function resourcePackBreakdown(resources: StartInventoryResources): {
    rupees: string
    bombs: string
    arrows: string
    hearts: string
} {
    const heartNames: string[] = [];
    for(let i = 0; i < resources.heartContainers; i++) {
        heartNames.push('Boss Heart Container');
    }
    for(let i = 0; i < resources.heartPieces; i++) {
        heartNames.push('Piece of Heart');
    }
    return {
        rupees: formatPackBreakdown(expandPacks(resources.rupees, RUPEE_PACKS)),
        bombs: formatPackBreakdown(expandPacks(resources.bombs, BOMB_PACKS)),
        arrows: formatPackBreakdown(expandPacks(resources.arrows, ARROW_PACKS)),
        hearts: formatPackBreakdown(heartNames),
    };
}

const RUPEE_VALUES = new Map(RUPEE_PACKS.map(pack => [pack.name, pack.value]));
const BOMB_VALUES = new Map(BOMB_PACKS.map(pack => [pack.name, pack.value]));
const ARROW_VALUES = new Map(ARROW_PACKS.map(pack => [pack.name, pack.value]));

function isBottleItem(name: string): boolean {
    return name === 'Bottle' || name.startsWith('Bottle (');
}

/**
 * Collapse a YAML start_inventory list into UI state.
 * Packs sum into resource totals; unknown names become extras.
 */
export function collapseFromNames(names: string[]): Omit<StartInventoryState, 'enabled'> {
    const counts = emptyCounts();
    const resources = emptyResources();
    const extras: string[] = [];

    for(const raw of names) {
        const name = raw.trim();
        if(!name) {
            continue;
        }

        if(EQUIPMENT_NAMES.has(name)) {
            counts[name] = clampEquipmentCount(name, (counts[name] ?? 0) + 1);
            continue;
        }

        if(isBottleItem(name)) {
            counts['Bottle'] = clampEquipmentCount('Bottle', (counts['Bottle'] ?? 0) + 1);
            continue;
        }

        const rupeeValue = RUPEE_VALUES.get(name);
        if(rupeeValue !== undefined) {
            resources.rupees = clampCount(resources.rupees + rupeeValue, RESOURCE_LIMITS.rupees);
            continue;
        }

        const bombValue = BOMB_VALUES.get(name);
        if(bombValue !== undefined) {
            resources.bombs = clampCount(resources.bombs + bombValue, RESOURCE_LIMITS.bombs);
            continue;
        }

        const arrowValue = ARROW_VALUES.get(name);
        if(arrowValue !== undefined) {
            resources.arrows = clampCount(resources.arrows + arrowValue, RESOURCE_LIMITS.arrows);
            continue;
        }

        if(name === 'Boss Heart Container' || name === 'Sanctuary Heart Container') {
            resources.heartContainers = clampCount(
                resources.heartContainers + 1,
                RESOURCE_LIMITS.heartContainers,
            );
            continue;
        }

        if(name === 'Piece of Heart') {
            resources.heartPieces = clampCount(
                resources.heartPieces + 1,
                RESOURCE_LIMITS.heartPieces,
            );
            continue;
        }

        extras.push(name);
    }

    return { counts, resources, extras };
}

/** Expand UI state into the YAML list of item names for player 1. */
export function expandToNames(state: StartInventoryState): string[] {
    const parts: string[] = [];

    for(const item of START_INVENTORY_ITEMS) {
        const n = clampEquipmentCount(item.name, state.counts[item.name]);
        for(let i = 0; i < n; i++) {
            parts.push(item.name);
        }
    }

    const resources = normalizeResources(state.resources);
    for(let i = 0; i < resources.heartContainers; i++) {
        parts.push('Boss Heart Container');
    }
    for(let i = 0; i < resources.heartPieces; i++) {
        parts.push('Piece of Heart');
    }
    parts.push(...expandPacks(resources.rupees, RUPEE_PACKS));
    parts.push(...expandPacks(resources.bombs, BOMB_PACKS));
    parts.push(...expandPacks(resources.arrows, ARROW_PACKS));

    for(const extra of state.extras) {
        if(typeof extra === 'string' && extra.trim()) {
            parts.push(extra.trim());
        }
    }

    return parts;
}
