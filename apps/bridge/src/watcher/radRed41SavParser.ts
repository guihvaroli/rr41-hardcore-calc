import type { PokemonInstance } from '@rr41/shared';

/**
 * Parser dedicado para arquivos .sav do Pokémon Radical Red 4.1 (base FireRed + CFRU).
 *
 * REGRAS DE SEGURANÇA E DETERMINISMO:
 * - A estrutura de containers de 128 KB (2 slots A/B de 14 setores de 4096 bytes)
 *   é padrão do hardware GBA / Pokémon FireRed.
 * - Entretanto, o Radical Red 4.1 utiliza CFRU (Complete FireRed Upgrade) com
 *   expansão de espécies, golpes, itens e layout próprio de save/party.
 * - TODOS os offsets internos específicos da versão 4.1 estão marcados explicitamente
 *   com `TODO(RR4.1-OFFSET)` e NÃO devem ser adivinhados.
 */

export const GBA_SAVE_SIZE_BYTES = 128 * 1024; // 131072 bytes
export const SECTOR_SIZE_BYTES = 4096;
export const SECTORS_PER_SLOT = 14;
export const SLOT_SIZE_BYTES = SECTOR_SIZE_BYTES * SECTORS_PER_SLOT; // 57344 bytes
export const FIRERED_SECTOR_SIGNATURE = 0x08012025;

export interface RR41SaveOffsets {
  /** Setor que contém o início da estrutura de party no RR 4.1. */
  partySectorId: number | null;
  /** Offset em bytes do contador de Pokémon na party (0..6) dentro do setor. */
  partyCountOffset: number | null;
  /** Offset em bytes do primeiro slot da party dentro do setor. */
  partyDataOffset: number | null;
  /** Tamanho em bytes de cada struct de Pokémon na party (padrão Gen3 = 100 bytes; confirmar no RR 4.1). */
  partyMonStructSize: number | null;
  /** Flag indicando se os sub-blocos (Growth/Attacks/EVs/Misc) ainda usam XOR por PID^OTID. */
  usesGen3SubstructEncryption: boolean | null;
}

/**
 * TODO(RR4.1-OFFSET): Preencher com os offsets verificados da ROM Radical Red 4.1
 * (via dump de RAM/save no mGBA ou símbolos oficiais do CFRU/RR 4.1).
 */
export const RR41_VERIFIED_OFFSETS: RR41SaveOffsets = {
  partySectorId: null, // TODO(RR4.1-OFFSET): confirmar ID do setor da party no RR 4.1 (ex: setor 1 no FR vanilla)
  partyCountOffset: null, // TODO(RR4.1-OFFSET): confirmar offset de gPlayerPartyCount no setor
  partyDataOffset: null, // TODO(RR4.1-OFFSET): confirmar offset de gPlayerParty[0] no setor
  partyMonStructSize: null, // TODO(RR4.1-OFFSET): confirmar tamanho da struct Pokemon (100 bytes ou expandido)
  usesGen3SubstructEncryption: null, // TODO(RR4.1-OFFSET): confirmar criptografia dos sub-blocos no RR 4.1
};

export interface SaveSlotSummary {
  slot: 'A' | 'B';
  saveIndex: number;
  validSectors: number;
  sectors: Map<number, Buffer>;
}

export interface SavParseResult {
  ok: boolean;
  party: PokemonInstance[];
  activeSlot?: 'A' | 'B';
  saveIndex?: number;
  errorCode?: 'INVALID_FILE_SIZE' | 'NO_VALID_SAVE_SLOT' | 'OFFSETS_NOT_CONFIGURED';
  message?: string;
}

function readSaveSlot(buffer: Buffer, slotOffset: number, label: 'A' | 'B'): SaveSlotSummary {
  const sectors = new Map<number, Buffer>();
  let saveIndex = -1;
  let validSectors = 0;

  for (let i = 0; i < SECTORS_PER_SLOT; i++) {
    const start = slotOffset + i * SECTOR_SIZE_BYTES;
    if (start + SECTOR_SIZE_BYTES > buffer.length) break;

    const sector = buffer.subarray(start, start + SECTOR_SIZE_BYTES);
    const sectorId = sector.readUInt16LE(0x0ff4);
    const signature = sector.readUInt32LE(0x0ff8);
    const sectorSaveIndex = sector.readUInt32LE(0x0ffc);

    if (signature === FIRERED_SECTOR_SIGNATURE && sectorId < SECTORS_PER_SLOT) {
      validSectors += 1;
      sectors.set(sectorId, sector);
      if (sectorSaveIndex > saveIndex) {
        saveIndex = sectorSaveIndex;
      }
    }
  }

  return {
    slot: label,
    saveIndex,
    validSectors,
    sectors,
  };
}

/**
 * Localiza qual dos dois slots de save GBA (A ou B) é o mais recente e íntegro.
 */
export function selectActiveSaveSlot(buffer: Buffer): SaveSlotSummary | null {
  if (buffer.length < SLOT_SIZE_BYTES * 2) {
    return null;
  }

  const slotA = readSaveSlot(buffer, 0, 'A');
  const slotB = readSaveSlot(buffer, SLOT_SIZE_BYTES, 'B');

  const aValid = slotA.validSectors > 0;
  const bValid = slotB.validSectors > 0;

  if (!aValid && !bValid) return null;
  if (aValid && !bValid) return slotA;
  if (!aValid && bValid) return slotB;

  return slotB.saveIndex > slotA.saveIndex ? slotB : slotA;
}

/**
 * Decodifica a party do arquivo .sav do Radical Red 4.1.
 *
 * Enquanto os `TODO(RR4.1-OFFSET)` não forem preenchidos com endereços validados
 * da ROM 4.1, esta função valida o container GBA e retorna `OFFSETS_NOT_CONFIGURED`
 * de forma explícita e segura (sem fabricar dados).
 */
export function parseRadRed41Save(
  buffer: Buffer,
  offsets: RR41SaveOffsets = RR41_VERIFIED_OFFSETS,
): SavParseResult {
  if (buffer.length < GBA_SAVE_SIZE_BYTES) {
    return {
      ok: false,
      party: [],
      errorCode: 'INVALID_FILE_SIZE',
      message: `Arquivo .sav menor que 128 KB (${buffer.length} bytes).`,
    };
  }

  const activeSlot = selectActiveSaveSlot(buffer);
  if (!activeSlot) {
    return {
      ok: false,
      party: [],
      errorCode: 'NO_VALID_SAVE_SLOT',
      message: 'Nenhum bloco de save GBA válido (assinatura 0x08012025) encontrado.',
    };
  }

  if (
    offsets.partySectorId === null ||
    offsets.partyCountOffset === null ||
    offsets.partyDataOffset === null ||
    offsets.partyMonStructSize === null
  ) {
    return {
      ok: false,
      party: [],
      activeSlot: activeSlot.slot,
      saveIndex: activeSlot.saveIndex,
      errorCode: 'OFFSETS_NOT_CONFIGURED',
      message:
        `Save GBA válido detectado (Slot ${activeSlot.slot}, saveIndex=${activeSlot.saveIndex}), ` +
        'mas os offsets da party RR 4.1 ainda estão marcados como TODO(RR4.1-OFFSET) em radRed41SavParser.ts.',
    };
  }

  const partySector = activeSlot.sectors.get(offsets.partySectorId);
  if (!partySector) {
    return {
      ok: false,
      party: [],
      activeSlot: activeSlot.slot,
      saveIndex: activeSlot.saveIndex,
      errorCode: 'NO_VALID_SAVE_SLOT',
      message: `Setor ${offsets.partySectorId} não encontrado no Slot ${activeSlot.slot}.`,
    };
  }

  // TODO(RR4.1-OFFSET): Implementar leitura binária dos 6 slots assim que os offsets
  // e tabelas de ID -> Species / Move / Item / Ability do Radical Red 4.1 forem adicionados:
  // 1. Ler partyCount = partySector.readUInt32LE(offsets.partyCountOffset)
  // 2. Para i = 0..Math.min(6, partyCount) - 1:
  //    - Ler slice [partyDataOffset + i * partyMonStructSize, ...]
  //    - Extrair PID, OTID, nickname (tabela de caracteres Gen 3), level, currentHp, maxHp, status
  //    - Descriptografar sub-blocos (caso usesGen3SubstructEncryption === true) para speciesId, itemId, moves[4], ivs, evs, abilityBit
  //    - Mapear IDs internos do RR 4.1 (CFRU) para nomes canônicos do Showdown / @smogon/calc
  return {
    ok: false,
    party: [],
    activeSlot: activeSlot.slot,
    saveIndex: activeSlot.saveIndex,
    errorCode: 'OFFSETS_NOT_CONFIGURED',
    message:
      'Decodificação de structs CFRU RR 4.1 pendente de tabelas de IDs (TODO(RR4.1-OFFSET)).',
  };
}
