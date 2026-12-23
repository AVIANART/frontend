import { zipSync } from 'fflate';

import { BinaryFile, crc32 } from '@avianart/rom-patcher-ts';

/** SNES LoROM size large enough for adjuster + shuffler PC offsets. */
export const SYNTHETIC_ROM_SIZE = 0x200000;

export function zeroRom(size = SYNTHETIC_ROM_SIZE, fileName = 'synth.sfc'): BinaryFile {
    return new BinaryFile(size, fileName);
}

export function encodeVlv(value: number): number[] {
    const out: number[] = [];
    let remaining = value >>> 0;
    for(;;) {
        let x = remaining & 0x7f;
        remaining >>>= 7;
        if(remaining === 0) {
            out.push(x | 0x80);
            return out;
        }
        out.push(x);
        remaining -= 1;
    }
}

export function buildIpsBytes(records: Array<{
    offset: number;
    data?: number[];
    rle?: { length: number; byte: number };
}>, truncate?: number): Uint8Array {
    const bytes: number[] = [0x50, 0x41, 0x54, 0x43, 0x48]; // PATCH
    for(const rec of records) {
        bytes.push((rec.offset >> 16) & 0xff, (rec.offset >> 8) & 0xff, rec.offset & 0xff);
        if(rec.rle) {
            bytes.push(0x00, 0x00);
            bytes.push((rec.rle.length >> 8) & 0xff, rec.rle.length & 0xff);
            bytes.push(rec.rle.byte & 0xff);
        } else {
            const data = rec.data ?? [];
            bytes.push((data.length >> 8) & 0xff, data.length & 0xff);
            bytes.push(...data);
        }
    }
    bytes.push(0x45, 0x4f, 0x46); // EOF
    if(truncate !== undefined) {
        bytes.push((truncate >> 16) & 0xff, (truncate >> 8) & 0xff, truncate & 0xff);
    }
    return Uint8Array.from(bytes);
}

export function buildBpsBytes(options: {
    source: Uint8Array;
    target: Uint8Array;
    actions: number[];
    metaData?: string;
}): Uint8Array {
    const body: number[] = [
        0x42, 0x50, 0x53, 0x31, // BPS1
        ...encodeVlv(options.source.length),
        ...encodeVlv(options.target.length),
    ];
    const meta = options.metaData ?? '';
    body.push(...encodeVlv(meta.length));
    for(let i = 0; i < meta.length; i++) {
        body.push(meta.charCodeAt(i) & 0xff);
    }
    body.push(...options.actions);

    const withChecksumSlots = new Uint8Array(body.length + 12);
    withChecksumSlots.set(body);

    const sourceFile = new BinaryFile(options.source);
    const targetFile = new BinaryFile(options.target);
    const view = new DataView(withChecksumSlots.buffer);
    view.setUint32(body.length, crc32(sourceFile), true);
    view.setUint32(body.length + 4, crc32(targetFile), true);

    const patchForCrc = new BinaryFile(withChecksumSlots);
    view.setUint32(body.length + 8, crc32(patchForCrc, 0, true), true);
    return withChecksumSlots;
}

/** Identity BPS: TargetRead of the same bytes (covers TargetRead path). */
export function buildIdentityBpsViaTargetRead(source: Uint8Array): Uint8Array {
    const length = source.length;
    const actionHeader = encodeVlv(((length - 1) << 2) | 1);
    return buildBpsBytes({
        source,
        target: source.slice(),
        actions: [...actionHeader, ...source],
    });
}

/** SourceRead BPS that copies the whole source into an equal-sized target. */
export function buildSourceReadBps(source: Uint8Array): Uint8Array {
    const length = source.length;
    const actionHeader = encodeVlv(((length - 1) << 2) | 0);
    return buildBpsBytes({
        source,
        target: source.slice(),
        actions: actionHeader,
    });
}

export function zipPatchEntries(entries: Record<string, Uint8Array>): Uint8Array {
    return zipSync(entries);
}

export function buildMinimalZspr(options?: {
    sprite?: number[];
    paletteSize?: 0 | 0x78 | 0x7c;
    palette?: number[];
    gloves?: number[];
    name?: string;
    author?: string;
}): Uint8Array {
    const sprite = options?.sprite ?? [0x01, 0x02, 0x03, 0x04];
    const paletteSize = options?.paletteSize ?? 0x7c;
    const palette = options?.palette ?? Array.from({ length: 0x78 }, (_, i) => i & 0xff);
    const gloves = options?.gloves ?? [0xaa, 0xbb, 0xcc, 0xdd];
    const name = options?.name ?? 'Test';
    const author = options?.author ?? '';

    const encodeUtf16le = (text: string): number[] => {
        const bytes: number[] = [];
        for(const ch of text) {
            const code = ch.charCodeAt(0);
            bytes.push(code & 0xff, (code >> 8) & 0xff);
        }
        bytes.push(0, 0);
        return bytes;
    };

    // Header through reserved (0x00-0x1C), strings start at 0x1D.
    const stringBytes = [
        ...encodeUtf16le(name),
        ...encodeUtf16le(author),
        ...[...author].map((ch) => ch.charCodeAt(0) & 0xff),
        0,
    ];
    const spriteOffset = 0x1D + stringBytes.length;
    const paletteOffset = spriteOffset + sprite.length;
    const total = paletteOffset + (paletteSize === 0 ? 0 : paletteSize);

    const out = new Uint8Array(total);
    const view = new DataView(out.buffer);
    out[0] = 0x5a; // Z
    out[1] = 0x53; // S
    out[2] = 0x50; // P
    out[3] = 0x52; // R
    view.setUint32(0x9, spriteOffset, true);
    view.setUint16(0xd, sprite.length, true);
    view.setUint32(0xf, paletteOffset, true);
    view.setUint16(0x13, paletteSize, true);
    out.set(stringBytes, 0x1D);
    out.set(sprite, spriteOffset);
    if(paletteSize === 0x78) {
        out.set(palette.slice(0, 0x78), paletteOffset);
    } else if(paletteSize === 0x7c) {
        out.set(palette.slice(0, 0x78), paletteOffset);
        out.set(gloves.slice(0, 4), paletteOffset + 0x78);
    }
    return out;
}
