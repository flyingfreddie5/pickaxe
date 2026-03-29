// ── rpc.js ───────────────────────────────────────────────────
// Fetches live data from Solana RPC and Jupiter price API.
// Updates the live strip in the HUD every 30 seconds.
//
// Data sources:
//   - Solana RPC  → Board account (round number, timestamp)
//   - Solana RPC  → Treasury account (motherlode pool)
//   - Jupiter API → ORE/USD price
//
// To use a dedicated RPC endpoint (recommended), replace
// RPC_ENDPOINT below with your Helius or QuickNode URL.

// ── CONFIG ───────────────────────────────────────────────────
var RPC_ENDPOINT   = 'https://api.mainnet-beta.solana.com';
var ORE_MINT       = 'oreoU2P8bN6jkk3jbaiVxYnG1dCXcYxwhwyK9jSybcp';
var TREASURY_ADDR  = '45db2FSR4mcXdSVVZbKbwojU6uYDpMyhpEi7cC8nHaWG';
var JUPITER_PRICE  = 'https://api.jup.ag/price/v2?ids=' + ORE_MINT;
var REFRESH_MS     = 30000; // refresh every 30 seconds

// ── FETCH HELPERS ────────────────────────────────────────────

// Generic Solana RPC call
async function rpcCall(method, params) {
  var res = await fetch(RPC_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: method,
      params: params,
    }),
  });
  var json = await res.json();
  if (json.error) throw new Error(json.error.message);
  return json.result;
}

// Fetch ORE/USD price from Jupiter
async function fetchOrePrice() {
  try {
    var res  = await fetch(JUPITER_PRICE);
    var json = await res.json();
    var price = json?.data?.[ORE_MINT]?.price;
    if (price) {
      ORE_PRICE = parseFloat(price); // update global used in game.js
      return ORE_PRICE;
    }
  } catch(e) {
    console.warn('[rpc] price fetch failed:', e.message);
  }
  return null;
}

// Fetch Treasury account data (motherlode pool)
// The motherlode is stored as a u64 in the account data.
// Offset and layout pulled from the ORE program state definition.
async function fetchMotherlode() {
  try {
    var result = await rpcCall('getAccountInfo', [
      TREASURY_ADDR,
      { encoding: 'base64' }
    ]);
    if (!result?.value?.data) return null;

    // Decode base64 → raw bytes
    var raw   = atob(result.value.data[0]);
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);

    // The motherlode pool is a u64 stored at a known offset in the Treasury.
    // Read as little-endian u64 and convert from lamports (1e9) to ORE.
    // NOTE: Offset needs verifying against the exact program layout —
    // update MOTHERLODE_OFFSET if the value looks wrong.
    var MOTHERLODE_OFFSET = 8; // placeholder — verify against IDL
    var view = new DataView(bytes.buffer);
    var lo   = view.getUint32(MOTHERLODE_OFFSET,     true);
    var hi   = view.getUint32(MOTHERLODE_OFFSET + 4, true);
    var raw_val = hi * 0x100000000 + lo;
    var ore_val = raw_val / 1e11; // ORE uses 11 decimals

    return ore_val;
  } catch(e) {
    console.warn('[rpc] motherlode fetch failed:', e.message);
    return null;
  }
}

// Fetch current round number from the Board account
async function fetchRoundInfo() {
  try {
    // Board account address — derive from program or use known address
    // TODO: replace with actual Board PDA once confirmed
    var BOARD_ADDR = 'BOARD_ACCOUNT_ADDRESS_HERE';
    var result = await rpcCall('getAccountInfo', [
      BOARD_ADDR,
      { encoding: 'base64' }
    ]);
    if (!result?.value?.data) return null;

    var raw   = atob(result.value.data[0]);
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    var view = new DataView(bytes.buffer);

    // Read round number (u64) at offset 8
    var round = view.getUint32(8, true);
    return { round };
  } catch(e) {
    console.warn('[rpc] round fetch failed:', e.message);
    return null;
  }
}

// ── UPDATE LIVE STRIP ────────────────────────────────────────
async function refreshLiveData() {
  // Price
  var price = await fetchOrePrice();
  if (price !== null) {
    document.getElementById('live-price').textContent = '$' + price.toFixed(2);
  }

  // Motherlode
  var ml = await fetchMotherlode();
  if (ml !== null) {
    document.getElementById('live-ml').textContent = ml.toFixed(1) + ' ORE';
  }

  // Round info
  var info = await fetchRoundInfo();
  if (info !== null) {
    document.getElementById('live-round').textContent = '#' + info.round;
  }
}

// ── BOOT ────────────────────────────────────────────────────
// Fetch immediately on load, then refresh every 30 seconds
window.addEventListener('load', function() {
  refreshLiveData();
  setInterval(refreshLiveData, REFRESH_MS);
});
