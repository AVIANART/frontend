import { describe, expect, it } from 'vitest';

import {
    BinaryFile,
    crc32,
    isJapanese10Rom,
    JP_10_CRC32,
    padZeroes,
    writeSnesChecksum,
} from '@avianart/rom-patcher-ts';

describe('checksum helpers', () => {
    it('padZeroes left-pads hex to the requested width', () => {
        expect(padZeroes(0xab, 2)).toBe('00ab');
        expect(padZeroes(0x12345678, 2)).toBe('12345678');
        expect(padZeroes(0xffffffff, 4)).toBe('ffffffff');
        expect(padZeroes(0xff, 1)).toBe('ff');
    });

    it('crc32 matches known empty and ASCII values', () => {
        expect(crc32(new BinaryFile(0))).toBe(0);
        // CRC32 of "123456789"
        const digits = new BinaryFile(Uint8Array.from('123456789', c => c.charCodeAt(0)));
        expect(crc32(digits)).toBe(0xcbf43926);
    });

    it('crc32 honors headerSize and ignoreLast4Bytes', () => {
        const file = new BinaryFile(new Uint8Array([0xaa, 0xbb, 1, 2, 3, 4, 5, 6, 7, 8]));
        const withoutHeader = crc32(file, 2);
        const bodyOnly = crc32(new BinaryFile(file.u8.subarray(2)));
        expect(withoutHeader).toBe(bodyOnly);

        const ignoreTail = crc32(file, 0, true);
        const truncated = crc32(new BinaryFile(file.u8.subarray(0, file.fileSize - 4)));
        expect(ignoreTail).toBe(truncated);
    });

    it('isJapanese10Rom is false for synthetic buffers', () => {
        const empty = new BinaryFile(16);
        expect(isJapanese10Rom(empty)).toBe(false);
        expect(JP_10_CRC32).toBe(0x3322effc);
    });

    it('isJapanese10Rom is true when CRC matches JP 1.0', () => {
        // 4-byte payload forged so crc32 === JP_10_CRC32 (not a copyrighted ROM).
        const forged = new BinaryFile(Uint8Array.from([142, 123, 213, 181]));
        expect(crc32(forged)).toBe(JP_10_CRC32);
        expect(isJapanese10Rom(forged)).toBe(true);
    });

    it('writeSnesChecksum rejects undersized ROMs and writes inv/crc pair', () => {
        expect(() => writeSnesChecksum(new BinaryFile(0x100))).toThrow('ROM too small for SNES checksum');

        const rom = new BinaryFile(0x8000);
        rom.u8.fill(0x01, 0, 0x7FDC);
        rom.u8.fill(0x02, 0x7FE0);
        writeSnesChecksum(rom);

        const inv = rom.u8[0x7FDC]! | (rom.u8[0x7FDD]! << 8);
        const crc = rom.u8[0x7FDE]! | (rom.u8[0x7FDF]! << 8);
        expect((inv ^ crc) & 0xffff).toBe(0xffff);

        let sum = 0;
        for(let i = 0; i < 0x7FDC; i++) {
            sum = (sum + rom.u8[i]!) & 0xffff;
        }
        for(let i = 0x7FE0; i < rom.fileSize; i++) {
            sum = (sum + rom.u8[i]!) & 0xffff;
        }
        expect(crc).toBe((sum + 0x01fe) & 0xffff);
    });
});
