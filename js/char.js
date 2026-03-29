// ── char.js ──────────────────────────────────────────────────
// Deterministic character generation from miner name.
// Same name always produces the same character.

var SKIN   = ['#FDBCB4','#E8956D','#C67642','#8D5524','#4A2912'];
var HAIR   = ['#F4D03F','#E67E22','#922B21','#1C1C1C','#a07828','#6C3483'];
var SHIRT  = ['#E74C3C','#2980B9','#27AE60','#8E44AD','#F39C12','#1ABC9C'];
var PANT   = ['#2C3E50','#7F8C8D','#6E2F1A','#1A5276','#145A32'];
var CLASSES= ['PROSPECTOR','ROCK HOUND','VEIN SEEKER','DEEP MINER','LUCKY STRIKER','ORE BARON'];

function hashStr(s) {
  var h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
  return Math.abs(h);
}

function seededPick(seed, arr) {
  return arr[((seed * 1664525 + 1013904223) & 0x7fffffff) % arr.length];
}

function mkChar(name) {
  name = name.toUpperCase().trim() || 'MINER';
  return {
    n:  name,
    sk: seededPick(hashStr(name),       SKIN),
    hr: seededPick(hashStr(name + '1'), HAIR),
    sh: seededPick(hashStr(name + '2'), SHIRT),
    pt: seededPick(hashStr(name + '3'), PANT),
    cl: seededPick(hashStr(name + '4'), CLASSES),
  };
}

// Draw preview on the name screen canvas
function drawPreview(c) {
  var pc  = document.getElementById('prev-c');
  var pX  = pc.getContext('2d');
  var S   = 2;
  pX.clearRect(0, 0, 32, 48);

  function mp(x, y, col) { pX.fillStyle = col; pX.fillRect(x*S, y*S, S, S); }

  // hat
  for (var x = 3; x <= 10; x++) mp(x, 0, '#FFD700');
  for (var x = 2; x <= 11; x++) mp(x, 1, '#FFD700');
  // head
  for (var x = 3; x <= 10; x++) for (var y = 2; y <= 5; y++) mp(x, y, c.sk);
  for (var x = 3; x <= 10; x++) mp(x, 5, c.hr);
  mp(2, 3, c.hr); mp(11, 3, c.hr);
  // torso
  for (var ty = 6; ty <= 11; ty++) for (var tx = 3; tx <= 11; tx++) mp(tx, ty, c.sh);
  // arms
  mp(2,6,c.sk); mp(2,7,c.sk); mp(12,6,c.sk); mp(12,7,c.sk);
  // legs
  for (var x = 4; x <= 10; x++) { mp(x, 12, c.pt); mp(x, 13, c.pt); }
  mp(4,14,c.pt); mp(3,15,'#3a2818'); mp(9,14,c.pt); mp(10,15,'#3a2818');
}
