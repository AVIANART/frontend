import { describe, expect, it } from 'vitest';

import { int16AsBytes, SeededRng, snesToPc } from '../../RomPatcherTS/src/util/rng';

describe('SeededRng', () => {
    it('is deterministic for the same seed', () => {
        const a = new SeededRng(42);
        const b = new SeededRng(42);
        expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
    });

    it('diverges for different seeds', () => {
        const a = new SeededRng(1);
        const b = new SeededRng(2);
        expect(a.next()).not.toBe(b.next());
    });

    it('nextInt stays in range and rejects inverted bounds', () => {
        const rng = new SeededRng(99);
        for(let i = 0; i < 40; i++) {
            const n = rng.nextInt(3, 7);
            expect(n).toBeGreaterThanOrEqual(3);
            expect(n).toBeLessThanOrEqual(7);
        }
        expect(() => rng.nextInt(5, 4)).toThrow('Invalid RNG range');
    });

    it('choice and shuffle work', () => {
        const rng = new SeededRng(7);
        expect(rng.choice(['x', 'y', 'z'])).toMatch(/^[xyz]$/);
        expect(() => rng.choice([])).toThrow('Cannot choose from empty list');

        const shuffled = new SeededRng(123).shuffle([1, 2, 3, 4, 5]);
        expect(shuffled.slice().sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5]);
        expect(new SeededRng(123).shuffle([1, 2, 3, 4, 5])).toEqual(shuffled);
        expect(new SeededRng(124).shuffle([1, 2, 3, 4, 5])).not.toEqual(shuffled);
    });
});

describe('SNES address helpers', () => {
    it('snesToPc maps LoROM addresses', () => {
        expect(snesToPc(0x008000)).toBe(0x000000);
        expect(snesToPc(0x1A8BD0)).toBe(0x0D0BD0);
        expect(snesToPc(0x1A8CCC)).toBe(0x0D0CCC);
    });

    it('int16AsBytes returns little-endian bytes', () => {
        expect(int16AsBytes(0x2614)).toEqual([0x14, 0x26]);
        expect(int16AsBytes(0x00ff)).toEqual([0xff, 0x00]);
        expect(int16AsBytes(-1)).toEqual([0xff, 0xff]);
    });
});
