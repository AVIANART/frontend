import { describe, expect, it } from 'vitest';

import { BinaryFile } from '@avianart/rom-patcher-ts';
import { applyJsonPatch } from '@/scripts/rom/applyJsonPatch';

describe('applyJsonPatch', () => {
    it('writes valid offsets and skips bad entries', () => {
        const rom = new BinaryFile(64, 'test.sfc');
        const result = applyJsonPatch(rom, {
            '4': [10, 20, 30],
            'not-a-number': [1, 2, 3],
            '8': [],
            '16': 'nope' as unknown as number[],
            'Infinity': [9],
        });

        expect(result.fileSize).toBe(64);
        expect(Array.from(result.u8.subarray(4, 7))).toEqual([10, 20, 30]);
        expect(result.u8[8]).toBe(0);
        expect(result.u8[16]).toBe(0);
    });

    it('grows the buffer when a patch extends past the current size', () => {
        const rom = new BinaryFile(8, 'tiny.sfc');
        const result = applyJsonPatch(rom, {
            '100': [7, 8, 9],
        });

        expect(result.fileSize).toBeGreaterThanOrEqual(103);
        expect(result.fileSize).toBe(0x200000);
        expect(Array.from(result.u8.subarray(100, 103))).toEqual([7, 8, 9]);
        expect(Array.from(result.u8.subarray(0, 8))).toEqual(Array.from(rom.u8));
    });
});
