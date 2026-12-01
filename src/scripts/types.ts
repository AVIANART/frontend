export type Preset = {
    name: string
    description: string
    branch: string
    slug: string
    category: string
    data?: string
};

export type RawPreset = {
    Key: string
    LastModified: string
    ETag: string
    Size: string
    StorageClass: string
};



export type WidgetConfig = {
    padx?: [number, number]
    pady?: [number, number]
    command?: string
};

export interface WidgetSpinbox extends WidgetBase {
    type: 'spinbox'
    min: number
    max: number
    step: number
}

export interface WidgetCheckbox extends WidgetBase {
    type: 'checkbox'
}

export interface WidgetButton extends WidgetBase {
    type: 'button'
}

export type WidgetSelectboxOption = {
    value: string | number
    label: string
};
export interface WidgetSelectbox extends WidgetBase {
    type: 'selectbox'
    default: string | number
    options: WidgetSelectboxOption[]
}

export interface WidgetBase {
    type: WidgetType
    label: string
    default: string | number | boolean
    help: string[]
    config: WidgetConfig
    /** YAML / settings-file key when it differs from the GUI widget name. */
    yaml_name?: string | null
}

export type WidgetType = 'button' | 'selectbox' | 'checkbox' | 'spinbox';

export type WidgetCollection = {
    [key: string]: WidgetBase
};

export type WidgetFrame = {
    [key: string]: WidgetCollection
};

export type Tab = {
    name: string
} & {
    [key: string]: WidgetFrame
};

export type Tabs = {
    [key: string]: Tab
};

export interface GuiTabs {
    tabs: Tabs
    meta: {
        branch: string
        version: string
    }
}

export interface CustomizerSetting {
    name: string
    default: string | boolean | number
    value: string | boolean | number | string[] | number[]
}

export interface ILogger {
    trace(message: unknown, ...additional: unknown[]): void
    debug(message: unknown, ...additional: unknown[]): void
    info(message: unknown, ...additional: unknown[]): void
    warn(message: unknown, ...additional: unknown[]): void
    fatal(message: unknown, ...additional: unknown[]): void
}

export type PresetMeta = {
    algorithm?: string
    players?: number
    race?: number
    seed?: number
    user_notes?: string
    type?: string
    category?: string
    /** @deprecated  **/
    enemized?: boolean
    /** @deprecated  **/
    seed_name?: string
    /** @deprecated  **/
    seed_notes?: string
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
    meta?: PresetMeta
    settings?: []
    item_pool?: []
    placements?: []
    advanced_placements?: []
    entrances?: []
    doors?: []
    medallions?: []
    bosses?: PresetBosses[]
    start_inventory?: Record<number, string[]>
    drops?: []
};

export type GenerateFlags = {
    branch?: string
    race?: boolean | string | number
    race_spoiler?: boolean | string | number
    hide_title?: boolean | string | number
    hide_meta?: boolean | string | number
    args?: Record<string, unknown>
    settings?: Record<string, unknown>
    overrides?: Record<string, unknown>
};

export type GenerateQueued = {
    status: string
    hash: string
    attempts?: number
    mode?: string
    message?: string
};

export type GenerateFailure = {
    status: 'failure'
    message?: string
    hash?: string | null
};

export type MysteryWeights = {
    length: number[]
    execution: number[]
    familiarity: number[]
    variance: number[]
};

export type MysteryOptions = {
    preset: string
    weights?: MysteryWeights
    force?: string[]
    veto?: string[]
    branch?: string
    race?: boolean
    race_spoiler?: boolean
    args?: Record<string, unknown>
};

export type SpriteInfo = {
    name: string
    author: string
    version: number
    file: string
    preview: string
    tags: string[]
    usage: string[]
};

export type SeedMeta = {
    accessibility?: string | number | boolean | unknown
    logic?: string | number | boolean | unknown
    version?: string | number | boolean | unknown
    versions?: unknown
    mode?: string | number | boolean | unknown
    weapons?: string | number | boolean | unknown
    goal?: string | number | boolean | unknown
    hash?: string | number | boolean | unknown
    gentime?: number
    race?: boolean | string | number
    seed_name?: string
    seed_notes?: string
    user_notes?: string
    name?: string
    notes?: string
    tournament?: boolean | string | number
    [key: string]: unknown
};

export type SeedSpoiler = {
    meta?: SeedMeta
    [key: string]: unknown
};

export type SeedBasepatch = {
    bps?: string
    json?: string
};

export type SeedResponse = {
    status?: string
    hash?: string
    message?: string
    attempts?: number
    starttime?: number
    stderr?: string
    spoiler?: SeedSpoiler
    meta?: {
        startgen?: number
        gentime?: number
        mystery?: boolean
        race?: boolean
        [key: string]: unknown
    }
    type?: string
    patch?: Record<string, number[]>
    basepatch?: SeedBasepatch
    seedpatch?: { bps64?: string; bps?: string }
    size?: number
    vt?: boolean
    legacy?: boolean
    [key: string]: unknown
};

export type MmmmTabOption = {
    weight?: number
    length?: number
    execution?: number
    familiarity?: number
    variance?: number
    expose?: boolean
    [key: string]: unknown
};

export type MmmmTabs = {
    [flag: string]: {
        [option: string]: MmmmTabOption
    }
};

export type PresetRef = {
    namespace: string
    preset: string
};

export type CustomGeneratePayload = {
    namespace: string
    preset: string
    flags: GenerateFlags
};