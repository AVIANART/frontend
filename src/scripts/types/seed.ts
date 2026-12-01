export type Seed = {
    patch_t0_p1: Array<Array<number>>
    bps_t0_p1: string
    spoiler: { [key: string]: { [key: string]: string | number | Record<string, unknown> } }
    meta: { [key: string]: { [key: string]: string | number | Record<string, unknown> } }
    hash: string
    basepatch: Array<string>
    type: string
};
