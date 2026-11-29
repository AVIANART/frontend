declare module '@maseya/z3pr' {
    export type PaletteMode = 'none' | 'maseya' | 'blackout' | 'grayscale' | 'classic' | 'puke' | string;
    export function randomize(
        rom: Uint8Array,
        options?: {
            mode?: PaletteMode
            randomizeOverworld?: boolean
            randomizeUnderworld?: boolean
            [key: string]: unknown
        },
    ): Uint8Array;
}
