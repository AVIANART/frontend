import { describe, expect, it } from 'vitest';

import { BinaryFile } from '@avianart/rom-patcher-ts';

describe('BinaryFile', () => {
    it('constructs from size, views, ArrayBuffer, and copies', () => {
        const sized = new BinaryFile(4, 'a.bin', 'application/x-test');
        expect(sized.fileSize).toBe(4);
        expect(sized.fileName).toBe('a.bin');
        expect(sized.fileType).toBe('application/x-test');
        expect([...sized.u8]).toEqual([0, 0, 0, 0]);

        const view = new Uint8Array([1, 2, 3, 4]);
        const fromView = new BinaryFile(view, 'v.bin');
        expect([...fromView.u8]).toEqual([1, 2, 3, 4]);

        const fromAb = new BinaryFile(view.buffer.slice(0), 'ab.bin');
        expect(fromAb.fileSize).toBe(4);

        const clone = new BinaryFile(fromView);
        clone.seekWriteU8(0, 9);
        expect(fromView.u8[0]).toBe(1);
        expect(clone.u8[0]).toBe(9);
        expect(clone.fileName).toBe('v.bin');
    });

    it('rejects invalid size and source', () => {
        expect(() => new BinaryFile(-1)).toThrow('Invalid BinaryFile size');
        expect(() => new BinaryFile(1.5)).toThrow('Invalid BinaryFile size');
        expect(() => new BinaryFile({} as never)).toThrow('Invalid BinaryFile source');
    });

    it('seeks, skips, and reports EOF', () => {
        const file = new BinaryFile(new Uint8Array([10, 20, 30]));
        expect(file.isEOF()).toBe(false);
        file.seek(2);
        expect(file.offset).toBe(2);
        file.skip(1);
        expect(file.isEOF()).toBe(true);
        expect(() => file.seek(-1)).toThrow('Seek out of bounds');
        expect(() => file.seek(4)).toThrow('Seek out of bounds');
    });

    it('reads and writes integers in both endiannesses', () => {
        const file = new BinaryFile(16);
        file.littleEndian = false;
        file.writeU8(0x11);
        file.writeU16(0x2233);
        file.writeU24(0x445566);
        file.writeU32(0x778899aa);
        file.seek(0);
        expect(file.readU8()).toBe(0x11);
        expect(file.readU16()).toBe(0x2233);
        expect(file.readU24()).toBe(0x445566);
        expect(file.readU32()).toBe(0x778899aa);

        file.seek(0);
        file.littleEndian = true;
        file.writeU16(0xbbcc);
        file.writeU24(0xddeeff);
        file.writeU32(0x10203040);
        file.seek(0);
        expect(file.readU16()).toBe(0xbbcc);
        expect(file.readU24()).toBe(0xddeeff);
        expect(file.readU32()).toBe(0x10203040);
    });

    it('reads and writes bytes and strings', () => {
        const file = new BinaryFile(8);
        file.writeBytes([1, 2, 3]);
        file.writeString('AB');
        file.writeString('Z', 3);
        file.seek(0);
        expect(file.readBytes(3)).toEqual([1, 2, 3]);
        expect(file.readString(2)).toBe('AB');
        expect(file.seekReadBytes(5, 3)).toEqual([0x5a, 0, 0]);

        file.seekWriteBytes(0, [9, 8]);
        expect(file.seekReadBytes(0, 2)).toEqual([9, 8]);
        file.seekWriteU8(2, 7);
        expect(file.u8[2]).toBe(7);
    });

    it('slices and copyToFile', () => {
        const src = new BinaryFile(new Uint8Array([1, 2, 3, 4, 5]));
        src.littleEndian = true;
        const sliced = src.slice(1, 3);
        expect([...sliced.u8]).toEqual([2, 3, 4]);
        expect(sliced.littleEndian).toBe(true);
        expect(() => src.slice(4, 5)).toThrow('Slice out of bounds');

        const dest = new BinaryFile(5);
        src.copyToFile(dest, 1, 2, 3);
        expect([...dest.u8]).toEqual([0, 0, 0, 2, 3]);
        expect(() => src.copyToFile(dest, 4, 5)).toThrow('copyToFile source out of bounds');
        expect(() => src.copyToFile(dest, 0, 3, 4)).toThrow('copyToFile target out of bounds');
    });

    it('guards reads and writes past EOF', () => {
        const file = new BinaryFile(2);
        file.seek(1);
        expect(() => file.readU16()).toThrow('Read past end of file');
        expect(() => file.writeU16(1)).toThrow('Write past end of file');
    });

    it('loads from Blob and exports toBlob', async () => {
        const blob = new Blob([new Uint8Array([5, 6, 7])], { type: 'application/octet-stream' });
        const fromBlob = await BinaryFile.fromBlob(blob, 'blob.bin');
        expect(fromBlob.fileName).toBe('blob.bin');
        expect([...fromBlob.u8]).toEqual([5, 6, 7]);

        const file = new File([new Uint8Array([1])], 'named.bin', { type: 'application/x-bin' });
        const fromFile = await BinaryFile.fromBlob(file);
        expect(fromFile.fileName).toBe('named.bin');
        expect(fromFile.fileType).toBe('application/x-bin');

        const out = fromBlob.toBlob();
        expect(out.type).toBe('application/octet-stream');
        expect(new Uint8Array(await out.arrayBuffer())).toEqual(new Uint8Array([5, 6, 7]));
    });
});
