import { Logging } from '../logging';
import { CustomizerSetting, WidgetBase } from '../types';
import { PresetYaml } from '../types/presets';
import { parse } from 'yaml';

/** AvianArt preset YAML keys that differ from both GUI names and widget yaml_name. */
const YAML_KEY_ALIASES: Record<string, string> = {
    boss_shuffle: 'bossshuffle',
    enemy_shuffle: 'enemyshuffle',
};

export type PresetPlayerSettings = Record<string, string | number | boolean | string[] | number[]>;

/**
 * Build yaml_name / alias → GUI widget name lookup from loaded tabs.
 */
export function buildYamlToGuiMap(widgets: Record<string, WidgetBase>): Record<string, string> {
    const map: Record<string, string> = { ...YAML_KEY_ALIASES };
    for(const [guiName, widget] of Object.entries(widgets)) {
        map[guiName] = guiName;
        if(widget.yaml_name) {
            map[widget.yaml_name] = guiName;
        }
    }
    return map;
}

/**
 * Normalize a YAML setting value for a GUI widget (0/1 → bool, select values → string).
 */
export function normalizeSettingValue(
    widget: WidgetBase | undefined,
    value: unknown,
): string | number | boolean | string[] | number[] {
    if(widget?.type === 'checkbox') {
        return value === true || value === 1 || value === '1' || value === 'true';
    }
    if(widget?.type === 'selectbox') {
        return String(value);
    }
    if(typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return value;
    }
    if(Array.isArray(value)) {
        return value as string[] | number[];
    }
    return String(value);
}

export default class PresetLibrary extends Logging {
    rawPreset: string;
    parsed: PresetYaml | null = null;
    settings: CustomizerSetting[] = [];

    constructor(presetData: string) {
        super();
        this.rawPreset = presetData;
        try {
            this.parsed = parse(presetData) as PresetYaml;
            const player = this.getPlayerSettings();
            this.settings = Object.entries(player).map(([name, value]) => (
                <CustomizerSetting>{ name, value }
            ));
        } catch (e) {
            this.warn('Failed to parse preset data', e);
            this.parsed = null;
        }
    }

    public getPlayerSettings(player: number = 1): PresetPlayerSettings {
        const raw = this.parsed?.settings?.[player];
        if(!raw || typeof raw !== 'object') {
            return {};
        }
        return { ...raw } as PresetPlayerSettings;
    }

    public getMeta(): PresetYaml['meta'] | undefined {
        return this.parsed?.meta;
    }

    /**
     * Player start_inventory YAML list (item names, repeats allowed).
     */
    public getStartInventory(player: number = 1): string[] {
        const raw = this.parsed?.start_inventory?.[player];
        if(!Array.isArray(raw)) {
            return [];
        }
        return raw.filter((name): name is string => typeof name === 'string' && name.trim().length > 0);
    }

    /**
     * Map player YAML settings (+ meta.algorithm) onto GUI widget names.
     */
    public toGuiSettings(
        yamlToGui: Record<string, string>,
        widgets: Record<string, WidgetBase>,
    ): PresetPlayerSettings {
        const guiSettings: PresetPlayerSettings = {};
        const player = this.getPlayerSettings();

        for(const [yamlKey, value] of Object.entries(player)) {
            const guiName = yamlToGui[yamlKey];
            if(!guiName || widgets[guiName] === undefined) {
                continue;
            }
            guiSettings[guiName] = normalizeSettingValue(widgets[guiName], value);
        }

        const algorithm = this.parsed?.meta?.algorithm;
        if(algorithm !== undefined && yamlToGui.algorithm && widgets[yamlToGui.algorithm]) {
            const guiName = yamlToGui.algorithm;
            guiSettings[guiName] = normalizeSettingValue(widgets[guiName], algorithm);
        }

        return guiSettings;
    }

    public mergeSettings(settings: CustomizerSetting[]) {
        for(const setting of settings) {
            const index = this.settings.findIndex(s => s.name === setting.name);
            if(index !== -1) {
                this.trace(`Setting ${setting.name} already exists, updating value`);
                this.settings[index] = setting;
            } else {
                this.settings.push(setting);
            }
        }
        this.upgradeSettings();
        return this.settings;
    }

    private upgradeSettings() {
        let needConvertNotes = false;
        let convertName = '';
        let convertNotes = '';
        for(const setting of this.settings) {
            if(setting.name === 'seed_name') {
                needConvertNotes = true;
                convertName = setting.value as string;
            }
            if(setting.name === 'seed_notes') {
                needConvertNotes = true;
                convertNotes = setting.value as string;
            }
            if(setting.name === 'branch') {
                switch(setting.value) {
                    case 'DRVolatile':
                    case 'DRUnstable':
                        this.trace('Updating branch to DRUnstable, was ' + setting.value);
                        setting.value = 'DRUnstable';
                        break;
                    case 'OWR':
                        setting.value = 'OWR';
                        break;
                    case 'OWRDev':
                        setting.value = 'OWRDev';
                        break;
                    case 'Troll':
                        setting.value = 'Troll';
                        break;
                    default:
                        this.trace('Leaving branch as ' + setting.value);
                        // Do nothing
                }
            }
        }

        if(needConvertNotes) {
            this.trace('Converting seed_name and seed_notes to user_notes');
            this.settings.push(<CustomizerSetting>{ name: 'user_notes', value: `${convertName}||${convertNotes}` });
        }
    }
}
