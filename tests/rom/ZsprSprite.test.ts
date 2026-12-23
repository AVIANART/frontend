import { describe, expect, it } from 'vitest';

import {
    AlttpAdjuster,
    BinaryFile,
    DEFAULT_GLOVE_PALETTE,
    DEFAULT_SPRITE_PALETTE,
    encodeAuthorCredits,
    ZsprSprite,
} from '@avianart/rom-patcher-ts';

import { buildMinimalZspr, zeroRom } from './helpers';

describe('ZsprSprite', () => {
    it('parses raw 0x7000 / 0x7078 / 0x707C formats', () => {
        const raw = ZsprSprite.fromBytes(new Uint8Array(0x7000).fill(0x11));
        expect(raw.sprite).toHaveLength(0x7000);
        expect(raw.sprite[0]).toBe(0x11);
        expect(raw.palette).toEqual(DEFAULT_SPRITE_PALETTE);
        expect(raw.glovePalette).toEqual(DEFAULT_GLOVE_PALETTE);

        const withPal = new Uint8Array(0x7078);
        withPal.fill(0x22, 0, 0x7000);
        withPal.fill(0x33, 0x7000, 0x7078);
        withPal[0x7036] = 0xa1;
        withPal[0x7037] = 0xa2;
        withPal[0x7054] = 0xb1;
        withPal[0x7055] = 0xb2;
        const from7078 = ZsprSprite.fromBytes(withPal);
        expect(from7078.palette[0]).toBe(0x33);
        expect(from7078.glovePalette).toEqual([0xa1, 0xa2, 0xb1, 0xb2]);

        const withGloves = new Uint8Array(0x707C);
        withGloves.fill(0x44, 0, 0x7000);
        withGloves.fill(0x55, 0x7000, 0x7078);
        withGloves.set([1, 2, 3, 4], 0x7078);
        const from707c = ZsprSprite.fromBytes(new BinaryFile(withGloves));
        expect(from707c.glovePalette).toEqual([1, 2, 3, 4]);
    });

    it('parses ZSPR containers including palette-size variants', () => {
        const emptyPal = ZsprSprite.fromBytes(buildMinimalZspr({ paletteSize: 0, sprite: [9, 8] }));
        expect(emptyPal.sprite).toEqual([9, 8]);
        expect(emptyPal.palette).toEqual(DEFAULT_SPRITE_PALETTE);
        expect(emptyPal.glovePalette).toEqual(DEFAULT_GLOVE_PALETTE);

        const pal78 = ZsprSprite.fromBytes(buildMinimalZspr({
            paletteSize: 0x78,
            sprite: [1],
            palette: Array.from({ length: 0x78 }, () => 0x77),
        }));
        expect(pal78.palette.every(b => b === 0x77)).toBe(true);
        expect(pal78.glovePalette).toEqual(DEFAULT_GLOVE_PALETTE);

        const full = ZsprSprite.fromBytes(buildMinimalZspr({
            paletteSize: 0x7c,
            gloves: [0x10, 0x20, 0x30, 0x40],
        }));
        expect(full.glovePalette).toEqual([0x10, 0x20, 0x30, 0x40]);
    });

    it('extracts sprite graphics from a synthetic full-size ROM image', () => {
        const rom = zeroRom(0x100000);
        rom.u8.fill(0xab, 0x80000, 0x80000 + 0x7000);
        rom.u8.fill(0xcd, 0xDD308, 0xDD308 + 0x78);
        rom.seekWriteBytes(0xDEDF5, [0x11, 0x22, 0x33, 0x44]);

        const sprite = ZsprSprite.fromBytes(rom);
        expect(sprite.sprite[0]).toBe(0xab);
        expect(sprite.palette[0]).toBe(0xcd);
        expect(sprite.glovePalette).toEqual([0x11, 0x22, 0x33, 0x44]);
    });

    it('rejects unrecognized formats and bad ZSPR palette sizes', () => {
        expect(() => ZsprSprite.fromBytes(new Uint8Array([1, 2, 3, 4, 5]))).toThrow(
            'Unrecognized sprite format',
        );

        const badPal = buildMinimalZspr({ paletteSize: 0x7c });
        // Force unsupported palette size 0x10 at offset 0x13
        badPal[0x13] = 0x10;
        badPal[0x14] = 0x00;
        expect(() => ZsprSprite.fromBytes(badPal)).toThrow('Unsupported ZSPR palette size');
    });

    it('parses ZSPR ASCII author into credits tile pairs', () => {
        const sprite = ZsprSprite.fromBytes(buildMinimalZspr({
            author: 'Fish_waffle64',
            paletteSize: 0x7c,
        }));
        expect(sprite.authorName).toBe('Fish_waffle64');
        expect(sprite.authorCredits).toEqual(encodeAuthorCredits('Fish_waffle64'));
        expect(sprite.authorCredits).toHaveLength(28);
    });

    it('writes YourSpriteCredits over the seed Nintendo default', () => {
        const rom = zeroRom(0x200000);
        // YourSpriteCreditsHi/Lo headers + Nintendo placeholder
        rom.seekWriteBytes(0x118000, [0x02, 0x37, ...Array(28).fill(0x9F)]);
        rom.seekWriteBytes(0x11801E, [0x02, 0x37, ...Array(28).fill(0x9F)]);
        const nintendo = encodeAuthorCredits('Nintendo');
        for(let i = 0; i < 28; i++) {
            rom.u8[0x118002 + i] = nintendo[i]![0];
            rom.u8[0x118020 + i] = nintendo[i]![1];
        }

        const sprite = ZsprSprite.fromBytes(buildMinimalZspr({
            author: 'KatDevsGames',
            sprite: Array.from({ length: 0x7000 }, () => 0x11),
            paletteSize: 0x7c,
        }));
        new AlttpAdjuster(rom).apply({ sprite });

        const expected = encodeAuthorCredits('KatDevsGames');
        for(let i = 0; i < 28; i++) {
            expect(rom.u8[0x118002 + i]).toBe(expected[i]![0]);
            expect(rom.u8[0x118020 + i]).toBe(expected[i]![1]);
        }
    });
});
