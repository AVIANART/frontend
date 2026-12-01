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