import { describe, expect, it } from 'vitest';

import {
    randomizeSfx,
    randomizeSfxInstruments,
    randomizeSongInstruments,
    RomPatcher,
} from '@avianart/rom-patcher-ts';

import { zeroRom } from './helpers';

function digestRegion(rom: Uint8Array, start: number, end: number): string {
    let h = 2166136261;
    for(let i = start; i < end; i++) {
        h ^= rom[i]!;
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
}

describe('seeded SFX and instrument shuffles', () => {
    it('randomizeSfx is stable for a seed and changes for another', () => {
        const a = zeroRom();
        const b = zeroRom();
        const c = zeroRom();
        randomizeSfx(a, 12345);
        randomizeSfx(b, 12345);
        randomizeSfx(c, 54321);

        const regionStart = 0x0D0BD0;
        const regionEnd = 0x0D0D4A + 0x80;
        expect(digestRegion(a.u8, regionStart, regionEnd))
            .toBe(digestRegion(b.u8, regionStart, regionEnd));
        expect(digestRegion(a.u8, regionStart, regionEnd))
            .not.toBe(digestRegion(c.u8, regionStart, regionEnd));
        // At least some table bytes should change from zero
        expect(a.u8.subarray(regionStart, regionEnd).some(v => v !== 0)).toBe(true);
    });

    it('randomizeSfxInstruments is seed-stable', () => {
        const a = zeroRom();
        const b = zeroRom();
        const c = zeroRom();
        randomizeSfxInstruments(a, 99);
        randomizeSfxInstruments(b, 99);
        randomizeSfxInstruments(c, 100);

        expect(digestRegion(a.u8, 0, a.fileSize)).toBe(digestRegion(b.u8, 0, b.fileSize));
        expect(digestRegion(a.u8, 0, a.fileSize)).not.toBe(digestRegion(c.u8, 0, c.fileSize));
    });

    it('randomizeSongInstruments is seed-stable', () => {
        const a = zeroRom();
        const b = zeroRom();
        const c = zeroRom();
        randomizeSongInstruments(a, 7);
        randomizeSongInstruments(b, 7);
        randomizeSongInstruments(c, 8);

        expect(digestRegion(a.u8, 0, a.fileSize)).toBe(digestRegion(b.u8, 0, b.fileSize));
        expect(digestRegion(a.u8, 0, a.fileSize)).not.toBe(digestRegion(c.u8, 0, c.fileSize));
    });

    it('RomPatcher.adjust can enable all three shuffles with shuffleSeed', () => {
        const patcher = new RomPatcher();
        const one = patcher.adjust(zeroRom(), {
            shuffleSfx: true,
            shuffleSfxInstruments: true,
            shuffleSongInstruments: true,
            shuffleSeed: 4242,
            overworldPalettes: 'none',
            underworldPalettes: 'none',
        });
        const two = patcher.adjust(zeroRom(), {
            shuffleSfx: true,
            shuffleSfxInstruments: true,
            shuffleSongInstruments: true,
            shuffleSeed: 4242,
            overworldPalettes: 'none',
            underworldPalettes: 'none',
        });
        const other = patcher.adjust(zeroRom(), {
            shuffleSfx: true,
            shuffleSfxInstruments: true,
            shuffleSongInstruments: true,
            shuffleSeed: 4243,
            overworldPalettes: 'none',
            underworldPalettes: 'none',
        });

        expect(digestRegion(one.u8, 0, one.fileSize)).toBe(digestRegion(two.u8, 0, two.fileSize));
        expect(digestRegion(one.u8, 0, one.fileSize)).not.toBe(
            digestRegion(other.u8, 0, other.fileSize),
        );
    });
});
