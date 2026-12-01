import { describe, expect, it } from 'vitest';

import {
    BinaryFile,
    IpsPatch,
    RomPatcher,
    ZsprSprite,
} from '@avianart/rom-patcher-ts';

import { buildIpsBytes, buildSourceReadBps, zeroRom } from './helpers';

describe('RomPatcher', () => {
    it('apply patches via IPS and optional adjust options', async () => {
        const patcher = new RomPatcher();
        const rom = zeroRom();
        const ips = buildIpsBytes([{ offset: 0x100, data: [0xde, 0xad] }]);

        const patched = await patcher.apply(rom, ips, { outputFileName: 'out.sfc' });
        expect(patched.fileName).toBe('out.sfc');
        expect(patched.u8[0x100]).toBe(0xde);
        expect(patched.u8[0x101]).toBe(0xad);

        const adjusted = await patcher.apply(rom, new BinaryFile(ips), {
            adjust: {
                quickswap: true,
                heartBeep: 'double',
                heartColor: 'blue',
                menuSpeed: 'instant',
                music: false,
                msu1Resume: false,
                reduceFlashing: false,
                pseudoboots: true,
                freeLampCone: true,
                overworldPalettes: 'none',
                underworldPalettes: 'none',
            },
        });
        expect(adjusted.u8[0x18004B]).toBe(0x01);
        expect(adjusted.u8[0x180033]).toBe(0x10);
        expect(adjusted.u8[0x18008E]).toBe(0x01);
        expect(adjusted.u8[0x180038]).toBe(0x11);
        expect(adjusted.u8[0x18017F]).toBe(0x00);
        // SNES checksum rewritten
        expect(adjusted.u8[0x7FDC] | adjusted.u8[0x7FDD] | adjusted.u8[0x7FDE] | adjusted.u8[0x7FDF])
            .not.toBe(0);
    });

    it('applyParsed accepts BPS validate flag and Blob/ArrayBuffer sources', async () => {
        const patcher = new RomPatcher();
        const source = Uint8Array.from([4, 5, 6, 7]);
        const bps = buildSourceReadBps(source);
        const romBlob = new Blob([source]);
        const patchBlob = new Blob([bps]);

        const out = await patcher.apply(romBlob, patchBlob, { validateBps: true });
        expect([...out.u8]).toEqual([4, 5, 6, 7]);
        expect(out.fileName.endsWith('.sfc')).toBe(true);

        const asFile = new File([source], 'named.sfc');
        const fromFile = await patcher.apply(asFile, new BinaryFile(bps), { validateBps: true });
        expect(fromFile.fileName).toBe('named.sfc');

        const parsed = IpsPatch.parse(new BinaryFile(buildIpsBytes([{ offset: 0, data: [9] }])));
        const fromParsed = patcher.applyParsed(new BinaryFile(source), parsed);
        expect(fromParsed.u8[0]).toBe(9);
    });

    it('adjust writes heart/menu variants and can apply a sprite', () => {
        const patcher = new RomPatcher();
        const rom = zeroRom();
        // Legacy heart-color path: major version byte < 3 at 0x7FE2
        rom.seekWriteU8(0x7FE2, 0x01);

        const adjusted = patcher.adjust(rom, {
            heartBeep: 'quad',
            heartColor: 'yellow',
            menuSpeed: 'quadruple',
            music: true,
            msu1Resume: true,
            reduceFlashing: true,
            overworldPalettes: 'none',
            underworldPalettes: 'none',
            sprite: ZsprSprite.fromBytes(new Uint8Array(0x7000).fill(0x3c)),
        });

        expect(adjusted.u8[0x180033]).toBe(0x08);
        expect(adjusted.u8[0x180048]).toBe(0x20);
        expect(adjusted.u8[0x6FA1E]).toBe(0x28);
        expect(adjusted.u8[0x65561]).toBe(0x0a);
        expect(adjusted.u8[0x80000]).toBe(0x3c);
        expect(adjusted.u8[0xDD308]).not.toBeUndefined();
    });

    it('adjust uses VT heart-color location when major version >= 3', () => {
        const rom = zeroRom();
        rom.seekWriteU8(0x7FE2, 0x03);
        const out = new RomPatcher().adjust(rom, {
            heartColor: 'green',
            menuSpeed: 'half',
            heartBeep: 'off',
        });
        expect(out.u8[0x187020]).toBe(0x02);
        expect(out.u8[0x180048]).toBe(0x04);
        expect(out.u8[0x180033]).toBe(0x00);
    });

    it('adjust accepts palette shuffle modes and remaining menu speeds', () => {
        const rom = zeroRom();
        const out = new RomPatcher().adjust(rom, {
            menuSpeed: 'triple',
            overworldPalettes: 'grayscale',
            underworldPalettes: 'blackout',
            heartColor: 'red',
        });
        expect(out.u8[0x180048]).toBe(0x18);
        expect(out.fileSize).toBe(rom.fileSize);

        const double = new RomPatcher().adjust(zeroRom(), { menuSpeed: 'double' });
        expect(double.u8[0x180048]).toBe(0x10);
    });

    it('adjust rejects invalid heart options', () => {
        expect(() => new RomPatcher().adjust(zeroRom(), {
            heartBeep: 'nope' as 'normal',
        })).toThrow('Invalid heart beep rate');
        expect(() => new RomPatcher().adjust(zeroRom(), {
            heartColor: 'purple' as 'red',
        })).toThrow('Invalid heart color');
    });
});
