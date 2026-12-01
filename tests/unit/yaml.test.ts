import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import PresetLibrary, {
    buildYamlToGuiMap,
    normalizeSettingValue,
} from '@/scripts/api/yaml';
import type { WidgetBase } from '@/scripts/types';

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), '../fixtures');
const keysanityYaml = readFileSync(join(fixturesDir, 'presets/keysanity.yaml'), 'utf8');

function widget(
    type: WidgetBase['type'],
    extras: Partial<WidgetBase> = {},
): WidgetBase {
    return {
        type,
        label: extras.label ?? 'Label',
        default: extras.default ?? (type === 'checkbox' ? false : ''),
        help: extras.help ?? [],
        config: extras.config ?? {},
        yaml_name: extras.yaml_name,
    };
}

describe('buildYamlToGuiMap', () => {
    it('maps gui names, yaml_name aliases, and built-in YAML key aliases', () => {
        const widgets: Record<string, WidgetBase> = {
            bossshuffle: widget('selectbox', { yaml_name: 'boss_shuffle' }),
            enemyshuffle: widget('selectbox', { yaml_name: 'enemy_shuffle' }),
            bombsanity: widget('checkbox', { yaml_name: 'bomb_shuffle' }),
            goal: widget('selectbox'),
        };

        const map = buildYamlToGuiMap(widgets);
        expect(map.bossshuffle).toBe('bossshuffle');
        expect(map.boss_shuffle).toBe('bossshuffle');
        expect(map.enemyshuffle).toBe('enemyshuffle');
        expect(map.enemy_shuffle).toBe('enemyshuffle');
        expect(map.bombsanity).toBe('bombsanity');
        expect(map.bomb_shuffle).toBe('bombsanity');
        expect(map.goal).toBe('goal');
    });
});

describe('normalizeSettingValue', () => {
    it('normalizes checkbox and selectbox values', () => {
        const checkbox = widget('checkbox');
        expect(normalizeSettingValue(checkbox, true)).toBe(true);
        expect(normalizeSettingValue(checkbox, 1)).toBe(true);
        expect(normalizeSettingValue(checkbox, '1')).toBe(true);
        expect(normalizeSettingValue(checkbox, 'true')).toBe(true);
        expect(normalizeSettingValue(checkbox, 0)).toBe(false);
        expect(normalizeSettingValue(checkbox, 'false')).toBe(false);

        const select = widget('selectbox');
        expect(normalizeSettingValue(select, 2)).toBe('2');
        expect(normalizeSettingValue(select, 'ganon')).toBe('ganon');
    });

    it('passes through primitives and arrays, stringifies unknowns', () => {
        expect(normalizeSettingValue(undefined, 'hi')).toBe('hi');
        expect(normalizeSettingValue(undefined, 3)).toBe(3);
        expect(normalizeSettingValue(undefined, false)).toBe(false);
        expect(normalizeSettingValue(undefined, ['a', 'b'])).toEqual(['a', 'b']);
        expect(normalizeSettingValue(undefined, { x: 1 })).toBe('[object Object]');
    });
});

describe('PresetLibrary', () => {
    const widgets: Record<string, WidgetBase> = {
        goal: widget('selectbox'),
        bombsanity: widget('checkbox', { yaml_name: 'bomb_shuffle' }),
        bossshuffle: widget('selectbox', { yaml_name: 'boss_shuffle' }),
        enemyshuffle: widget('selectbox', { yaml_name: 'enemy_shuffle' }),
        hints: widget('checkbox'),
        algorithm: widget('selectbox'),
    };

    it('parses YAML, extracts start inventory, and maps GUI settings', () => {
        const lib = new PresetLibrary(keysanityYaml);
        expect(lib.parsed).not.toBeNull();
        expect(lib.getMeta()?.algorithm).toBe('balanced');
        expect(lib.getPlayerSettings().goal).toBe('ganon');
        expect(lib.getStartInventory()).toEqual([
            'Hookshot',
            'Progressive Sword',
            'Bottle (Red Potion)',
            'Rupees (100)',
            'Rupees (20)',
            'Bombs (3)',
            'Single Arrow',
            'Boss Heart Container',
            'Piece of Heart',
            'Mystery Item',
        ]);
        expect(lib.getStartInventory(2)).toEqual([]);

        const yamlToGui = buildYamlToGuiMap(widgets);
        const gui = lib.toGuiSettings(yamlToGui, widgets);
        expect(gui.goal).toBe('ganon');
        expect(gui.bombsanity).toBe(true);
        expect(gui.bossshuffle).toBe('full');
        expect(gui.enemyshuffle).toBe('none');
        expect(gui.hints).toBe(true);
        expect(gui.algorithm).toBe('balanced');
        expect(gui).not.toHaveProperty('unknown_key');
    });

    it('returns empty player settings when YAML is invalid', () => {
        const lib = new PresetLibrary('settings: [');
        expect(lib.parsed).toBeNull();
        expect(lib.getPlayerSettings()).toEqual({});
        expect(lib.getStartInventory()).toEqual([]);
        expect(lib.toGuiSettings({}, {})).toEqual({});
    });

    it('merges settings and upgrades seed notes plus branch aliases', () => {
        const lib = new PresetLibrary('meta:\n  players: 1\nsettings:\n  1:\n    goal: ganon\nenemies: {}');
        lib.mergeSettings([
            { name: 'goal', default: 'ganon', value: 'crystals' },
            { name: 'seed_name', default: '', value: 'My Seed' },
            { name: 'seed_notes', default: '', value: 'hello' },
            { name: 'branch', default: 'DR', value: 'DRVolatile' },
            { name: 'extra', default: '', value: 'keep' },
        ]);

        const byName = Object.fromEntries(lib.settings.map(s => [s.name, s.value]));
        expect(byName.goal).toBe('crystals');
        expect(byName.branch).toBe('DRUnstable');
        expect(byName.user_notes).toBe('My Seed||hello');
        expect(byName.extra).toBe('keep');

        lib.mergeSettings([
            { name: 'branch', default: 'OWR', value: 'OWR' },
        ]);
        expect(lib.settings.find(s => s.name === 'branch')?.value).toBe('OWR');

        lib.mergeSettings([
            { name: 'branch', default: 'OWRDev', value: 'OWRDev' },
        ]);
        expect(lib.settings.find(s => s.name === 'branch')?.value).toBe('OWRDev');

        lib.mergeSettings([
            { name: 'branch', default: 'Troll', value: 'Troll' },
        ]);
        expect(lib.settings.find(s => s.name === 'branch')?.value).toBe('Troll');

        lib.mergeSettings([
            { name: 'branch', default: 'DR', value: 'DR' },
        ]);
        expect(lib.settings.find(s => s.name === 'branch')?.value).toBe('DR');
    });
});
