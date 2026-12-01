import { describe, expect, it } from 'vitest';

import {
    BinaryFile,
    BpsPatch,
    detectAndParsePatch,
    extractSinglePatchFromZip,
    IpsPatch,
    isZipMagic,
    listPatchEntriesFromZip,
} from '@avianart/rom-patcher-ts';
import { decodeUtf8 } from '../../RomPatcherTS/src/formats/ZipReader';

import {
    buildBpsBytes,
    buildIdentityBpsViaTargetRead,
    buildIpsBytes,
    buildSourceReadBps,
    encodeVlv,
    zipPatchEntries,
} from './helpers';

describe('IpsPatch', () => {
    it('parses and applies simple and RLE records, growing the ROM', () => {
        const ips = buildIpsBytes([
            { offset: 0x02, data: [0xaa, 0xbb] },
            { offset: 0x10, rle: { length: 4, byte: 0xcc } },
        ]);
        const patch = IpsPatch.parse(new BinaryFile(ips));
        expect(patch.format).toBe('ips');
        expect(patch.records).toHaveLength(2);

        const rom = new BinaryFile(new Uint8Array([1, 2, 3, 4]));
        const out = patch.apply(rom);
        expect(out.u8[2]).toBe(0xaa);
        expect(out.u8[3]).toBe(0xbb);
        expect(out.fileSize).toBe(0x14);
        expect([...out.u8.subarray(0x10, 0x14)]).toEqual([0xcc, 0xcc, 0xcc, 0xcc]);
    });

    it('supports truncate trailer and rejects bad magic', () => {
        const ips = buildIpsBytes([{ offset: 0, data: [9] }], 2);
        const patch = IpsPatch.parse(new BinaryFile(ips));
        expect(patch.truncate).toBe(2);
        const out = patch.apply(new BinaryFile(new Uint8Array([1, 2, 3, 4])));
        expect(out.fileSize).toBe(2);
        expect(out.u8[0]).toBe(9);

        expect(() => IpsPatch.parse(new BinaryFile(new Uint8Array([1, 2, 3, 4, 5])))).toThrow(
            'Invalid IPS patch',
        );
    });
});

describe('BpsPatch', () => {
    it('parses and applies TargetRead / SourceRead patches', () => {
        const source = Uint8Array.from([0x10, 0x20, 0x30, 0x40]);
        const viaTarget = BpsPatch.parse(new BinaryFile(buildIdentityBpsViaTargetRead(source)));
        expect(viaTarget.format).toBe('bps');
        expect(viaTarget.validateSource(new BinaryFile(source))).toBe(true);
        expect([...viaTarget.apply(new BinaryFile(source)).u8]).toEqual([...source]);

        const viaSource = BpsPatch.parse(new BinaryFile(buildSourceReadBps(source)));
        expect([...viaSource.apply(new BinaryFile(source)).u8]).toEqual([...source]);
    });

    it('applies SourceCopy and TargetCopy actions', () => {
        const source = Uint8Array.from([0xaa, 0xbb, 0xcc, 0xdd]);
        // Target: copy 2 from source at +0, then target-copy those 2 again → [aa,bb,aa,bb]
        const target = Uint8Array.from([0xaa, 0xbb, 0xaa, 0xbb]);
        const actions = [
            ...encodeVlv(((2 - 1) << 2) | 2), // SourceCopy len 2
            ...encodeVlv(0 << 1), // relative +0
            ...encodeVlv(((2 - 1) << 2) | 3), // TargetCopy len 2
            ...encodeVlv(0 << 1), // relative +0 from start
        ];
        const patchBytes = buildBpsBytes({ source, target, actions, metaData: 't' });
        const patch = BpsPatch.parse(new BinaryFile(patchBytes));
        expect(patch.metaData).toBe('t');
        expect([...patch.apply(new BinaryFile(source)).u8]).toEqual([...target]);
    });

    it('validates checksums and magic', () => {
        const source = Uint8Array.from([1, 2, 3]);
        const good = buildSourceReadBps(source);
        const patch = BpsPatch.parse(new BinaryFile(good));
        expect(() => patch.apply(new BinaryFile(new Uint8Array([9, 9, 9])))).toThrow('error_crc_input');
        expect([...patch.apply(new BinaryFile(source), false).u8]).toEqual([1, 2, 3]);

        const corrupt = good.slice();
        corrupt[corrupt.length - 1] ^= 0xff; // stored patch checksum
        expect(() => BpsPatch.parse(new BinaryFile(corrupt))).toThrow('error_crc_patch');
        expect(() => BpsPatch.parse(new BinaryFile(new Uint8Array([1, 2, 3, 4])))).toThrow(
            'Invalid BPS patch',
        );

        // SourceRead yields [1,2,3] but footer claims target CRC of [9,9,9]
        const mismatchedTarget = buildBpsBytes({
            source,
            target: Uint8Array.from([9, 9, 9]),
            actions: encodeVlv(((source.length - 1) << 2) | 0),
        });
        const badTargetPatch = BpsPatch.parse(new BinaryFile(mismatchedTarget));
        expect(() => badTargetPatch.apply(new BinaryFile(source))).toThrow('error_crc_output');
    });
});

describe('detectAndParsePatch + ZipReader', () => {
    it('detects IPS and BPS headers', () => {
        const ips = detectAndParsePatch(new BinaryFile(buildIpsBytes([{ offset: 0, data: [1] }])));
        expect(ips.format).toBe('ips');

        const source = Uint8Array.from([1, 2]);
        const bps = detectAndParsePatch(new BinaryFile(buildSourceReadBps(source)));
        expect(bps.format).toBe('bps');

        expect(() => detectAndParsePatch(new BinaryFile(new Uint8Array([0, 1, 2, 3])))).toThrow(
            'Unsupported or invalid patch file',
        );
    });

    it('detects zip magic and extracts a single patch', () => {
        const ips = buildIpsBytes([{ offset: 1, data: [0x55] }]);
        const zip = zipPatchEntries({ 'seed.ips': ips });
        const zipFile = new BinaryFile(zip);
        expect(isZipMagic(zipFile)).toBe(true);
        expect(isZipMagic(new BinaryFile(3))).toBe(false);

        const entries = listPatchEntriesFromZip(zipFile);
        expect(entries).toHaveLength(1);
        expect(entries[0]!.fileName).toBe('seed.ips');

        const extracted = extractSinglePatchFromZip(zip);
        const patch = detectAndParsePatch(extracted);
        const out = patch.apply(new BinaryFile(new Uint8Array([0, 0, 0])));
        expect(out.u8[1]).toBe(0x55);

        const nested = detectAndParsePatch(zipFile);
        expect(nested.format).toBe('ips');
    });

    it('handles multi-entry zip selection and empty zip errors', () => {
        const ipsA = buildIpsBytes([{ offset: 0, data: [1] }]);
        const multi = zipPatchEntries({
            'a.ips': ipsA,
            'folder/b.bps': buildSourceReadBps(Uint8Array.from([9])),
            'readme.txt': new Uint8Array([65]),
        });

        expect(() => extractSinglePatchFromZip(multi)).toThrow('Multiple patch files');
        const chosen = extractSinglePatchFromZip(multi, 'a.ips');
        expect(detectAndParsePatch(chosen).format).toBe('ips');
        expect(() => extractSinglePatchFromZip(multi, 'missing.ips')).toThrow(
            'Patch entry not found',
        );

        const empty = zipPatchEntries({ 'notes.txt': new Uint8Array([1]) });
        expect(() => extractSinglePatchFromZip(empty)).toThrow('No IPS/BPS patch found');

        expect(decodeUtf8(new Uint8Array([0x61, 0x62]))).toBe('ab');
    });
});
