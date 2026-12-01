export type Preset = {
    key: string
    name: string
    description: string
    branch: string
    slug: string
    category: string
    data?: string
};

export interface CustomizerSetting {
    name: string
    default: string | boolean | number
    value: string | boolean | number | string[] | number[]
}

export type PresetMeta = {
    algorithm?: string
    players?: number
    race?: number
    seed?: number
    user_notes?: string
    type?: string
    category?: string
    branch?: string
    /** @deprecated  **/
    enemized?: boolean
    /** @deprecated  **/
    seed_name?: string
    /** @deprecated  **/
    seed_notes?: string

    [key: string]: unknown
};

export type PresetBoss = 'Armos Knights' | 'Lanmolas' | 'Moldorm' | 'Helmasaur King' | 'Arrghus' | 'Mothula' | 'Blind' | 'Kholdstare' | 'Vitreous' | 'Trinexx';

export type PresetBosses = {
    'Desert Palace': PresetBoss
    'Eastern Palace': PresetBoss
    'Ganons Tower (bottom)': PresetBoss
    'Ganons Tower (middle)': PresetBoss
    'Ganons Tower (top)': PresetBoss
    'Ice Palace': PresetBoss
    'Misery Mire': PresetBoss
    'Palace of Darkness': PresetBoss
    'Skull Woods': PresetBoss
    'Swamp Palace': PresetBoss
    'Thieves Town': PresetBoss
    'Tower of Hera': PresetBoss
    'Turtle Rock': PresetBoss
};

export type PresetYaml = {
    'meta': PresetMeta
    'settings': Record<number, Record<string, unknown>>
    'item_pool'?: Record<number, Record<string, unknown>>
    'placements'?: Record<number, Record<string, unknown>>
    'advanced_placements'?: Record<number, Record<string, unknown>>
    'entrances'?: Record<number, Record<string, unknown>>
    'doors'?: Record<number, Record<string, unknown>>
    'medallions'?: Record<number, Record<string, unknown>>
    'bosses'?: Record<number, PresetBosses[]>
    'start_inventory'?: Record<number, string[]>
    'drops'?: Record<number, Record<string, unknown>>
    'ow-edges'?: Record<number, Record<string, unknown>>
    'enemies': Record<number, Record<string, unknown>>
};
