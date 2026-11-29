import { Logging } from '../logging';
import {
    GenerateFlags,
    GenerateQueued,
    GuiTabs,
    MmmmTabs,
    MysteryOptions,
    Preset,
    PresetRef,
    RawPreset,
    SeedResponse,
    SpriteInfo,
    Tabs,
} from '../types';

const isDev = import.meta.env.DEV;

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export default class API extends Logging {
    apiUrl: string;
    constructor() {
        super();
        if(isDev) {
            // Same-origin Vite proxy → https://api.avianart.games/v1
            this.apiUrl = '/v1/';
            this.debug('Using development API proxy');
        } else {
            this.apiUrl = 'https://api.avianart.games/v1/';
            this.debug('Using production API');
        }
    }

    public async getGuiTabs(branch: string = 'DRUnstable') {
        const tabs = await this.call('tabs/' + branch) as GuiTabs;
        const finalResult: GuiTabs = <GuiTabs>{};
        const orderedTabs: Tabs = <Tabs>{};
        const tabOrder = [
            'item',
            'overworld',
            'entrando',
            'dungeon',
            'enemizer',
            'gameoptions',
            'generation'
        ];
        for(const tab in tabs.tabs) {
            orderedTabs[tabOrder.indexOf(tab)] = tabs.tabs[tab];
            orderedTabs[tabOrder.indexOf(tab)].name = tab;
            this.trace('Tab: ' + tab + ' at index ' + tabOrder.indexOf(tab));
        }
        finalResult.tabs = orderedTabs;
        finalResult.meta = tabs.meta;
        this.trace(`Meta: ${JSON.stringify(finalResult.meta)}`);
        return finalResult;
    }

    public async getPreset(namespace: string = 'avianart', preset: string): Promise<Preset> {
        const presetData = await this.call('preset/' + namespace + '/' + preset) as { preset: Preset };
        return presetData.preset;
    }

    public async getPresets(namespace: string = 'avianart'): Promise<Preset[]> {
        const presets: Preset[] = [];
        if(namespace === 'avianart') {
            this.debug('Fetching AvianArt presets');
            const response = await this.call('presets/avianart') as { presets: Preset[] };
            return response.presets;
        }

        try {
            this.debug('Fetching presets for namespace: ' + namespace);
            const response = await this.call('presets/' + namespace) as { presets: RawPreset[] };
            for(const preset in response.presets) {
                const presetData = await this.call('preset/' + response.presets[preset].Key.replace('.yaml', '')) as { preset: Preset };
                presets.push(presetData.preset);
            }
        } catch (error) {
            this.fatal('Failed to fetch presets: ', error);
            throw new Error('Failed to fetch presets: ' + error);
        }
        return presets;
    }

    public async generatePreset(
        target: string | PresetRef,
        flags: GenerateFlags = {},
    ): Promise<GenerateQueued> {
        const path = typeof target === 'string'
            ? `generate/${encodeURIComponent(target)}`
            : `generate/${encodeURIComponent(target.namespace)}/${encodeURIComponent(target.preset)}`;
        this.debug('Queueing preset generate: ' + path);
        return await this.call(path, 'POST', flags) as GenerateQueued;
    }

    public async generateMystery(payload: MysteryOptions): Promise<GenerateQueued> {
        this.debug('Queueing mystery generate');
        return await this.call('generate/mystery', 'POST', payload) as GenerateQueued;
    }

    public async getSeed(hash: string): Promise<SeedResponse> {
        return await this.call('perm/' + encodeURIComponent(hash)) as SeedResponse;
    }

    public async getSprites(): Promise<SpriteInfo[]> {
        const response = await this.call('sprites') as { sprites: SpriteInfo[] | Record<string, SpriteInfo> };
        if(Array.isArray(response.sprites)) {
            return response.sprites;
        }
        return Object.values(response.sprites ?? {});
    }

    public async getMmmmtabs(): Promise<MmmmTabs> {
        return await this.call('mmmmtabs') as MmmmTabs;
    }

    private async call(
        method: string,
        httpMethod: HttpMethod = 'GET',
        body?: unknown,
    ): Promise<object> {
        try {
            this.trace(`${httpMethod} ${this.apiUrl}${method}`);
            const init: RequestInit = { method: httpMethod };
            if(body !== undefined && httpMethod !== 'GET') {
                init.headers = { 'Content-Type': 'application/json' };
                init.body = JSON.stringify(body);
            }
            const rawRes = await fetch(this.apiUrl + method, init);
            if(rawRes.ok) {
                try {
                    this.trace('Got response: ' + rawRes.statusText);
                    const response = await rawRes.json();
                    return response;
                } catch (error) {
                    this.fatal('Failed to parse response: ', error);
                    throw new Error('Failed to parse response: ' + error);
                }
            }
            const errorText = await rawRes.text();
            this.fatal('Failed to fetch data: ', rawRes.statusText, rawRes.status, errorText);
            throw new Error('Failed to fetch data: ' + rawRes.statusText + (errorText ? ` (${errorText})` : ''));
        } catch (error) {
            this.fatal('Failed to fetch data: ', error);
            throw new Error('Failed to fetch data: ' + error);
        }
    }
}
