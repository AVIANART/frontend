import { BinaryFile } from '@avianart/rom-patcher-ts';

function ensureCapacity(rom: BinaryFile, needed: number): BinaryFile {
    if(rom.fileSize >= needed) {
        return rom;
    }
    const size = Math.max(needed, 0x200000);
    const expanded = new Uint8Array(size);
    expanded.set(rom.u8);
    return new BinaryFile(expanded.buffer, rom.fileName, rom.fileType);
}

/** Apply ALTTPR-style JSON patch map (offset → byte array) onto a ROM. */
export function applyJsonPatch(
    rom: BinaryFile,
    patch: Record<string, number[]>,
): BinaryFile {
    let working = rom;
    for(const [offsetRaw, bytes] of Object.entries(patch)) {
        const offset = Number(offsetRaw);
        if(!Number.isFinite(offset) || !Array.isArray(bytes) || bytes.length === 0) {
            continue;
        }
        working = ensureCapacity(working, offset + bytes.length);
        working.seekWriteBytes(offset, bytes);
    }
    return working;
}
