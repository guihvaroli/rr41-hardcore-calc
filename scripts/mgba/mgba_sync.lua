--[[
===============================================================================
  RR 4.1 Hardcore Live Calc — mGBA Lua Live RAM Sync (Radical Red 4.1 CFRU)
===============================================================================
  Como usar no mGBA (0.10+):
    1. No terminal, dentro da pasta do projeto, suba o bridge local:
         npm.cmd run dev:bridge   (para usar com o site da Netlify)
       ou:
         npm.cmd run dev          (para usar com http://localhost:5173)
    2. Abra a ROM Pokémon Radical Red 4.1 no mGBA.
    3. Vá em Tools -> Scripting... -> File -> Load script -> mgba_sync.lua.
    4. Qualquer mudança na party (HP, status, item, level, troca de Pokémon)
       é enviada automaticamente em tempo real ao bridge local!
===============================================================================
--]]

local CONFIG = {
  BRIDGE_HOST = "127.0.0.1",
  BRIDGE_PORT = 8765,
  BRIDGE_PATH = "/api/party/raw-ram",

  -- Intervalo de checagem em frames (30 frames ≈ 0.5s a 60fps)
  POLL_EVERY_N_FRAMES = 30,

  -- Endereços verificados de EWRAM no FireRed / CFRU (Pokémon Radical Red 4.1)
  ADDR_PARTY_COUNT = 0x02024029, -- uint8 (0..6)
  ADDR_PARTY_BASE  = 0x02024284, -- gPlayerParty[6], 100 bytes (0x64) por slot
  PARTY_MON_SIZE   = 100,
  MAX_PARTY_SLOTS  = 6,
}

local frameCounter = 0
local lastPartySnapshotHex = nil
local lastErrorAtFrame = -1000

local function bytesToHex(rawBytes)
  return (rawBytes:gsub(".", function(c)
    return string.format("%02x", string.byte(c))
  end))
end

local function postRawPartyToBridge(partyCount, rawHex)
  local payload = string.format(
    '{"partyCount":%d,"rawHex":"%s","note":"mGBA RAM live sync"}',
    partyCount,
    rawHex
  )

  local sock, err = socket.tcp()
  if not sock then
    console:error("[RR41-Sync] Falha ao criar socket TCP: " .. tostring(err))
    return false
  end

  local ok, connErr = sock:connect(CONFIG.BRIDGE_HOST, CONFIG.BRIDGE_PORT)
  if not ok then
    if frameCounter - lastErrorAtFrame > 300 then
      console:warn(
        "[RR41-Sync] Bridge offline em "
          .. CONFIG.BRIDGE_HOST
          .. ":"
          .. tostring(CONFIG.BRIDGE_PORT)
          .. " ("
          .. tostring(connErr)
          .. "). Rode `npm.cmd run dev:bridge`."
      )
      lastErrorAtFrame = frameCounter
    end
    sock:close()
    return false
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
  console:log("[RR41-Sync] Party sincronizada ao vivo (" .. tostring(partyCount) .. " Pokémon).")
  return true
end

local function onFrame()
  frameCounter = frameCounter + 1
  if frameCounter % CONFIG.POLL_EVERY_N_FRAMES ~= 0 then
    return
  end

  local partyCount = emu:read8(CONFIG.ADDR_PARTY_COUNT)
  if not partyCount or partyCount == 0 or partyCount > CONFIG.MAX_PARTY_SLOTS then
    return
  end

  local totalBytes = partyCount * CONFIG.PARTY_MON_SIZE
  local rawRange = emu:readRange(CONFIG.ADDR_PARTY_BASE, totalBytes)
  if not rawRange or #rawRange < totalBytes then
    return
  end

  local currentHex = bytesToHex(rawRange)
  if currentHex == lastPartySnapshotHex then
    return
  end

  -- Só grava o snapshot depois que o envio ao bridge tiver sucesso
  -- (assim, se o bridge subir depois do mGBA, sincroniza automaticamente!)
  if postRawPartyToBridge(partyCount, currentHex) then
    lastPartySnapshotHex = currentHex
  end
end

callbacks:add("frame", onFrame)
console:log(
  "[RR41-Sync] Ativo! Monitorando gPlayerParty (0x02024284) -> http://"
    .. CONFIG.BRIDGE_HOST
    .. ":"
    .. tostring(CONFIG.BRIDGE_PORT)
    .. CONFIG.BRIDGE_PATH
)
