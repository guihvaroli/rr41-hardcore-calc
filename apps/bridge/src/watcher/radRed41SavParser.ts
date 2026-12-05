import {
  parseRadRed41SaveBytes,
  type RadRed41SavParseResult,
} from '@rr41/shared';

export type SavParseResult = RadRed41SavParseResult;

/**
 * Decodifica a party de um arquivo `.sav` (128 KB) do Pokémon Radical Red 4.1
 * usando o parser binário compartilhado de `@rr41/shared` (offsets CFRU verificados).
 */
export function parseRadRed41Save(buffer: Buffer): SavParseResult {
  const bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  return parseRadRed41SaveBytes(bytes);
}
