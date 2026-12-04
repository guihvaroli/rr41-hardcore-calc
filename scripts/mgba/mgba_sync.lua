--[[
===============================================================================
  RR 4.1 Hardcore Live Calc — mGBA Lua Memory Sync Script (Template)
===============================================================================
  Como usar no mGBA (0.10+):
    1. Suba o bridge local (`npm run dev` -> http://127.0.0.1:8765).
    2. Abra a ROM Pokémon Radical Red 4.1 no mGBA.
    3. Vá em Tools -> Scripting... -> File -> Load script -> mgba_sync.lua.

  AVISO DE DETERMINISMO:
    Este script segue exatamente a API de scripting do mGBA (`emu:read*`,
    `callbacks:add("frame", ...)` e `socket.tcp()`), mas TODOS os endereços
    de RAM e tabelas de espécies/golpes/itens específicos da ROM Radical Red 4.1
    estão marcados como `TODO(RR4.1-OFFSET)` para evitar leitura incorreta.
    Substitua-os pelos endereços confirmados no Memory Viewer do mGBA.
===============================================================================
--]]

local CONFIG = {
  BRIDGE_HOST = "127.0.0.1",
  BRIDGE_PORT = 8765,
  BRIDGE_PATH = "/api/party",

  -- Intervalo de leitura em frames (60 frames ≈ 1 segundo)
  POLL_EVERY_N_FRAMES = 30,

  -- TODO(RR4.1-OFFSET): Endereço em EWRAM/IWRAM do contador da party (uint8, 0..6)
  -- Exemplo FireRed vanilla (NÃO usar sem confirmar no RR 4.1): 0x02024029
  ADDR_PARTY_COUNT = nil,

  -- TODO(RR4.1-OFFSET): Endereço inicial do array gPlayerParty[6] na RAM do RR 4.1
  -- Exemplo FireRed vanilla (NÃO usar sem confirmar no RR 4.1): 0x02024284
  ADDR_PARTY_BASE = nil,

  -- TODO(RR4.1-OFFSET): Tamanho em bytes de cada struct de Pokémon na party do RR 4.1
  -- (Gen 3 padrão = 100 bytes; confirmar se o CFRU 4.1 manteve 100 bytes na RAM)
  PARTY_MON_SIZE = 100,

  MAX_PARTY_SLOTS = 6,
}

-- Tabelas de mapeamento interno (ID numérico da ROM -> Nome Showdown / @smogon/calc)
-- TODO(RR4.1-OFFSET): Carregar/preencher tabelas completas do CFRU / Radical Red 4.1
local SPECIES_BY_ID = {
  -- [1] = "Bulbasaur",
  -- [25] = "Pikachu",
}

local MOVES_BY_ID = {
  -- [1] = "Pound",
  -- [85] = "Thunderbolt",
}

local ITEMS_BY_ID = {
  -- [0] = nil,
  -- [155] = "Oran Berry",
}

local NATURES = {
  "Hardy", "Lonely", "Brave", "Adamant", "Naughty",
  "Bold", "Docile", "Relaxed", "Impish", "Lax",
  "Timid", "Hasty", "Serious", "Jolly", "Naive",
  "Modest", "Mild", "Quiet", "Bashful", "Rash",
  "Calm", "Gentle", "Sassy", "Careful", "Quirky",
}

local frameCounter = 0
local lastPartySnapshotHex = nil
local warnedNotConfigured = false

-- Serializador JSON mínimo (sem dependências externas no runtime Lua do mGBA)
local function escapeJsonString(str)
  return tostring(str)
    :gsub("\\", "\\\\")
    :gsub('"', '\\"')
    :gsub("\n", "\\n")
    :gsub("\r", "\\r")
end

local function jsonEncode(val)
  local t = type(val)
  if val == nil then
    return "null"
  elseif t == "boolean" or t == "number" then
    return tostring(val)
  elseif t == "string" then
    return '"' .. escapeJsonString(val) .. '"'
  elseif t == "table" then
    -- Detecta se é array (chaves 1..#val)
    local isArray = true
    local count = 0
    for k, _ in pairs(val) do
      count = count + 1
      if type(k) ~= "number" or k < 1 or k > count then
        isArray = false
        break
      end
    end

    local parts = {}
    if isArray and count > 0 then
      for i = 1, #val do
        parts[#parts + 1] = jsonEncode(val[i])
      end
      return "[" .. table.concat(parts, ",") .. "]"
    else
      for k, v in pairs(val) do
        parts[#parts + 1] = '"' .. escapeJsonString(k) .. '":' .. jsonEncode(v)
      end
      return "{" .. table.concat(parts, ",") .. "}"
    end
  end
  return "null"
end

-- Decodifica campo de status Gen 3 (uint32) para StatusCondition do schema compartilhado
local function decodeStatus(statusWord)
  if not statusWord or statusWord == 0 then
    return nil
  end
  if (statusWord & 0x07) ~= 0 then return "slp" end
  if (statusWord & 0x08) ~= 0 then return "psn" end
  if (statusWord & 0x10) ~= 0 then return "brn" end
  if (statusWord & 0x20) ~= 0 then return "frz" end
  if (statusWord & 0x40) ~= 0 then return "par" end
  if (statusWord & 0x80) ~= 0 then return "tox" end
  return nil
end

-- Converte bytes brutos para hex (usado no diff determinístico de memória)
local function bytesToHex(rawBytes)
  return (rawBytes:gsub(".", function(c)
    return string.format("%02x", string.byte(c))
  end))
end

-- Lê um único slot da party a partir do endereço base na RAM
local function readPartySlot(slotIndex)
  local base = CONFIG.ADDR_PARTY_BASE + (slotIndex * CONFIG.PARTY_MON_SIZE)

  -- TODO(RR4.1-OFFSET): Confirmar offsets internos da struct de Pokémon no RR 4.1.
  -- Os campos abaixo ilustram o layout Gen 3 padrão; valide antes de ativar:
  local personality = emu:read32(base + 0x00)
  local otId        = emu:read32(base + 0x04)
  local statusWord  = emu:read32(base + 0x50)
  local level       = emu:read8(base + 0x54)
  local currentHp   = emu:read16(base + 0x56)
  local maxHp       = emu:read16(base + 0x58)

  if personality == 0 or level == 0 or maxHp == 0 then
    return nil
  end

  -- TODO(RR4.1-OFFSET): Descriptografar sub-blocos (Growth, Attacks, EVs, Misc)
  -- usando key = personality ~ otId e ordem = personality % 24 (se aplicável no RR 4.1)
  local speciesId = 0 -- TODO(RR4.1-OFFSET): extrair speciesId do sub-bloco Growth
  local itemId    = 0 -- TODO(RR4.1-OFFSET): extrair heldItemId do sub-bloco Growth
  local moveIds   = { 0, 0, 0, 0 } -- TODO(RR4.1-OFFSET): extrair 4 moveIds do sub-bloco Attacks

  local speciesName = SPECIES_BY_ID[speciesId] or ("Unknown#" .. tostring(speciesId))
  local natureName  = NATURES[(personality % 25) + 1] or "Hardy"

  local moves = {}
  for i = 1, 4 do
    local moveName = MOVES_BY_ID[moveIds[i]]
    if moveName then
      moves[#moves + 1] = moveName
    end
  end

  return {
    id = "mgba-slot-" .. tostring(slotIndex),
    slot = slotIndex,
    species = speciesName,
    level = level,
    gender = "N", -- TODO(RR4.1-OFFSET): derivar do gender ratio + (personality & 0xFF)
    ability = "", -- TODO(RR4.1-OFFSET): derivar do ability bit + espécie no RR 4.1
    item = ITEMS_BY_ID[itemId],
    nature = natureName,
    ivs = { hp = 31, atk = 31, def = 31, spa = 31, spd = 31, spe = 31 }, -- Hardcore MGM default
    evs = { hp = 0, atk = 0, def = 0, spa = 0, spd = 0, spe = 0 },
    moves = moves,
    currentHp = currentHp,
    maxHp = maxHp,
    status = decodeStatus(statusWord),
    boosts = { atk = 0, def = 0, spa = 0, spd = 0, spe = 0 },
    rrFlags = {
      minimalGrindingMode = true,
    },
  }
end

-- Envia HTTP POST JSON para o bridge local via API `socket` do mGBA
local function postPartyToBridge(party)
  local payload = jsonEncode({
    timestamp = os.date("!%Y-%m-%dT%H:%M:%SZ"),
    source = "mgba-lua",
    party = party,
    meta = {
      note = "mGBA RAM sync",
    },
  })

  local sock, err = socket.tcp()
  if not sock then
    console:error("[RR41-Sync] Falha ao criar socket TCP: " .. tostring(err))
    return
  end

  local ok, connErr = sock:connect(CONFIG.BRIDGE_HOST, CONFIG.BRIDGE_PORT)
  if not ok then
    console:warn("[RR41-Sync] Bridge offline em " .. CONFIG.BRIDGE_HOST .. ":" .. tostring(CONFIG.BRIDGE_PORT) .. " (" .. tostring(connErr) .. ")")
    sock:close()
    return
  end

  local request = table.concat({
    "POST " .. CONFIG.BRIDGE_PATH .. " HTTP/1.1",
    "Host: " .. CONFIG.BRIDGE_HOST .. ":" .. tostring(CONFIG.BRIDGE_PORT),
    "Content-Type: application/json",
    "Content-Length: " .. tostring(#payload),
    "Connection: close",
    "",
    payload,
  }, "\r\n")

  sock:send(request)
  sock:close()
  console:log("[RR41-Sync] Party sincronizada (" .. tostring(#party) .. " Pokémon).")
end

-- Loop principal disparado pelo callback de frame do mGBA
local function onFrame()
  frameCounter = frameCounter + 1
  if frameCounter % CONFIG.POLL_EVERY_N_FRAMES ~= 0 then
    return
  end

  if not CONFIG.ADDR_PARTY_COUNT or not CONFIG.ADDR_PARTY_BASE then
    if not warnedNotConfigured then
      console:warn("[RR41-Sync] Script carregado, mas ADDR_PARTY_COUNT e ADDR_PARTY_BASE precisam ser preenchidos (TODO(RR4.1-OFFSET)).")
      warnedNotConfigured = true
    end
    return
  end

  local partyCount = emu:read8(CONFIG.ADDR_PARTY_COUNT)
  if partyCount == 0 or partyCount > CONFIG.MAX_PARTY_SLOTS then
    return
  end

  -- Lê o bloco inteiro da party para detecção rápida de diff de bytes
  local totalBytes = partyCount * CONFIG.PARTY_MON_SIZE
  local rawRange = emu:readRange(CONFIG.ADDR_PARTY_BASE, totalBytes)
  if not rawRange then
    return
  end

  local currentHex = bytesToHex(rawRange)
  if currentHex == lastPartySnapshotHex then
    return -- Nenhuma mudança na RAM da party
  end

  lastPartySnapshotHex = currentHex

  local party = {}
  for i = 0, partyCount - 1 do
    local mon = readPartySlot(i)
    if mon then
      party[#party + 1] = mon
    end
  end

  if #party > 0 then
    postPartyToBridge(party)
  end
end

callbacks:add("frame", onFrame)
console:log("[RR41-Sync] Callback de sincronização registrado. Aguardando alterações da party...")
