// ── draw.js ──────────────────────────────────────────────────
// All canvas rendering: board, buckets, character, axe, particles.

var C, X; // canvas and context
var BCX = 195, BCY = 84; // board center x/y
var HX = 48,   HY = 165; // hat hook x/y

var BUCKETS = [
  { x: 65,  n: 'RUSTY', cost: 0.50, bc: '#7a5510', rc: '#b8860b', ac: '#c49a3a', sc: '#e8c86a' },
  { x: 195, n: 'IRON',  cost: 2.00, bc: '#363646', rc: '#7878aa', ac: '#c0c0e0', sc: '#e8e8ff' },
  { x: 325, n: 'GOLD',  cost: 5.00, bc: '#7a6000', rc: '#ffd700', ac: '#FFD700', sc: '#ffffff' },
];

function initCanvas() {
  C = document.getElementById('gc');
  X = C.getContext('2d');
  X.imageSmoothingEnabled = false;
}

function draw() {
  if (!X) return;
  X.clearRect(0, 0, 390, 360);

  // background
  X.fillStyle = '#0a0600'; X.fillRect(0, 0, 390, 230);
  X.fillStyle = '#0f0900'; X.fillRect(0, 230, 390, 130);
  X.fillStyle = '#221400'; X.fillRect(0, 230, 390, 3);

  // wall lines
  X.strokeStyle = '#ffffff08'; X.lineWidth = 1;
  for (var i = 0; i < 390; i += 40) {
    X.beginPath(); X.moveTo(i, 0); X.lineTo(i, 230); X.stroke();
  }

  // ambient glow from board
  var g = X.createRadialGradient(BCX, 200, 8, BCX, 200, 160);
  g.addColorStop(0, 'rgba(255,153,0,0.09)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  X.fillStyle = g; X.fillRect(0, 0, 390, 360);

  drawHook(HX, HY);
  if (hatOnWall) drawHat(HX + 10, HY + 8, 1);
  drawBoard();
  drawBuckets();
  if (charData) drawChar();
  if (axeHeld && selBucket !== null) heldAxe();
}

// ── HOOK ────────────────────────────────────────────────────
function drawHook(x, y) {
  X.fillStyle = '#5a4020'; X.fillRect(x-6, y-4, 12, 8);
  X.strokeStyle = '#8a6030'; X.lineWidth = 1; X.strokeRect(x-6, y-4, 12, 8);
  X.strokeStyle = '#ccc'; X.lineWidth = 3; X.lineCap = 'round';
  X.beginPath(); X.moveTo(x, y); X.lineTo(x+10, y); X.lineTo(x+10, y+10); X.stroke();
  X.beginPath(); X.arc(x+10, y+12, 3, 0, Math.PI*2); X.fillStyle = '#ddd'; X.fill();
}

// ── HARD HAT ────────────────────────────────────────────────
function drawHat(cx, cy, sc) {
  sc = sc || 1; var S = sc * 2;
  function p(x, y, c) { X.fillStyle = c; X.fillRect(cx+(x-7)*S, cy+(y-4)*S, S, S); }
  for (var x=3; x<=11; x++) p(x, 0, '#FFD700');
  for (var x=2; x<=12; x++) p(x, 1, '#FFD700');
  for (var x=1; x<=13; x++) p(x, 2, '#FFD700');
  for (var x=1; x<=13; x++) p(x, 3, '#e6c200');
  for (var x=0; x<=14; x++) p(x, 4, '#e6c200');
  p(3, 0, '#fff8aa'); p(4, 0, '#fff8aa');
}

// ── DARTBOARD ───────────────────────────────────────────────
function drawBoard() {
  var cx = BCX, cy = BCY, r = 62;

  // mount
  X.fillStyle = '#5a3010'; X.fillRect(cx-4, cy-r-12, 8, 14);
  X.fillStyle = '#8a5020'; X.fillRect(cx-9, cy-r-14, 18, 5);

  // wood surround
  X.beginPath(); X.arc(cx, cy, r+9, 0, Math.PI*2);
  X.fillStyle = '#2a1000'; X.fill();
  X.strokeStyle = '#8a5020'; X.lineWidth = 3; X.stroke();

  // rings
  var rings = [
    {r:r,    c:'#1a0800'},
    {r:r*.82,c:'#cc000033'},
    {r:r*.65,c:'#200e00'},
    {r:r*.50,c:'#cc000044'},
    {r:r*.35,c:'#2c1400'},
    {r:r*.22,c:'#ff440077'},
    {r:r*.11,c:'#ff9900'},
  ];
  rings.forEach(function(rg) {
    X.beginPath(); X.arc(cx, cy, rg.r, 0, Math.PI*2);
    X.fillStyle = rg.c; X.fill();
    X.strokeStyle = '#ff990055'; X.lineWidth = 1; X.stroke();
  });

  // radial dividers
  for (var i = 0; i < 16; i++) {
    var a = (i/16)*Math.PI*2;
    X.beginPath(); X.moveTo(cx, cy);
    X.lineTo(cx+Math.cos(a)*r, cy+Math.sin(a)*r);
    X.strokeStyle = '#ffffff15'; X.lineWidth = .5; X.stroke();
  }

  // bullseye label
  X.beginPath(); X.arc(cx, cy, r*.11, 0, Math.PI*2);
  X.fillStyle = '#ff9900'; X.fill();
  X.font = 'bold 6px monospace'; X.fillStyle = '#000';
  X.textAlign = 'center'; X.textBaseline = 'middle';
  X.fillText('ML', cx, cy);

  // outer glow ring
  X.beginPath(); X.arc(cx, cy, r+9, 0, Math.PI*2);
  X.strokeStyle = '#ff9900'; X.lineWidth = 2; X.stroke();

  // impact flash
  if (impF > 0) {
    X.beginPath(); X.arc(cx, cy, r+9, 0, Math.PI*2);
    X.fillStyle = 'rgba(255,220,0,' + (impF/12)*.4 + ')';
    X.fill(); impF--;
  }
}

// ── BUCKETS ─────────────────────────────────────────────────
function drawBuckets() {
  BUCKETS.forEach(function(b, i) {
    var bx = b.x, by = 248, sel = (selBucket === i), ok = cashBal >= b.cost;

    // shadow
    X.fillStyle = 'rgba(0,0,0,0.5)';
    X.beginPath(); X.ellipse(bx, by+35, 20, 4, 0, 0, Math.PI*2); X.fill();

    // body
    X.beginPath();
    X.moveTo(bx-19, by+4); X.lineTo(bx+19, by+4);
    X.lineTo(bx+14, by+30); X.lineTo(bx-14, by+30);
    X.closePath();
    X.fillStyle = ok ? (sel ? ltn(b.bc, 60) : b.bc) : '#1a1a1a'; X.fill();
    X.strokeStyle = ok ? (sel ? '#ffcc00' : b.rc) : '#333';
    X.lineWidth = sel ? 3 : 2; X.stroke();

    // rim
    X.beginPath(); X.ellipse(bx, by+4, 19, 5, 0, 0, Math.PI*2);
    X.fillStyle = ok ? (sel ? ltn(b.rc, 50) : b.rc) : '#222'; X.fill();
    X.strokeStyle = 'rgba(255,255,255,0.15)'; X.lineWidth = 1; X.stroke();

    // axe handles sticking out
    [{x:bx-7,y:by-2},{x:bx+1,y:by-6},{x:bx+9,y:by}].forEach(function(pos) {
      X.fillStyle = ok ? '#8B4513' : '#222';
      X.fillRect(pos.x, pos.y-10, 2, 12);
      X.fillStyle = ok ? b.ac : '#1a1a1a';
      X.fillRect(pos.x-5, pos.y-14, 6, 5);
      X.fillRect(pos.x-4, pos.y-11, 4, 4);
      if (ok) { X.fillStyle = b.sc; X.fillRect(pos.x-5, pos.y-14, 2, 2); }
    });

    // name label — white, bold, readable
    X.font = 'bold 8px "Press Start 2P"'; X.textAlign = 'center';
    X.fillStyle = ok ? '#ffffff' : '#444';
    X.fillText(b.n, bx, by+46);

    // price in dollars
    X.font = '8px "Press Start 2P"';
    X.fillStyle = ok ? (sel ? '#ffcc00' : '#ff9900') : '#444';
    X.fillText('$' + b.cost.toFixed(2), bx, by+59);

    // can't afford
    if (!ok && cashBal > 0) {
      X.font = '5px "Press Start 2P"';
      X.fillStyle = '#ff4400';
      X.fillText('LOW $', bx, by+70);
    }

    // selection arrow
    if (sel) {
      X.fillStyle = '#ffcc00';
      X.font = 'bold 12px monospace';
      X.fillText('▼', bx, by-15);
    }
  });
}

// ── CHARACTER (back view) ───────────────────────────────────
function drawChar() {
  var px = charX, py = charY + crouch, S = 2, c = charData;
  var wlk = (state === 'walkToHat');
  var cr  = crouch > 4;

  X.save();
  X.fillStyle = 'rgba(0,0,0,0.4)';
  X.beginPath(); X.ellipse(px, charY+2, 13, 3, 0, 0, Math.PI*2); X.fill();

  function p(x, y, col) { X.fillStyle = col; X.fillRect(px-13+x*S, py-42+y*S, S, S); }

  // hat on head
  if (hasHat) {
    for (var x=3; x<=10; x++) p(x, 0, '#FFD700');
    for (var x=2; x<=11; x++) p(x, 1, '#FFD700');
    p(1,2,'#e6c200'); p(12,2,'#e6c200'); p(3,0,'#fff8aa');
  }

  // head
  for (var x=3; x<=10; x++) for (var y=2; y<=5; y++) p(x, y, c.sk);
  if (!hasHat) { for (var x=3; x<=10; x++) p(x, 2, c.hr); p(2,3,c.hr); p(11,3,c.hr); }
  else         { for (var x=3; x<=10; x++) p(x, 5, c.hr); p(2,3,c.hr); p(11,3,c.hr); }

  // torso
  var ts = cr ? 7 : 6;
  for (var ty=ts; ty<=11; ty++) for (var tx=3; tx<=11; tx++) p(tx, ty, c.sh);
  p(6, ts+1, '#5D4037'); p(8, ts+1, '#5D4037');

  // arms
  if (cr) {
    p(2,8,c.sk); p(1,9,c.sk); p(12,8,c.sk); p(13,9,c.sk);
  } else {
    p(2,6,c.sk); p(2,7,c.sk); p(2,8,c.sk); p(1,9,c.sk);
    if (axeHeld) { p(12,6,c.sk); p(13,5,c.sk); p(13,4,c.sk); p(12,4,c.sk); p(12,3,c.sk); }
    else         { p(12,6,c.sk); p(12,7,c.sk); p(12,8,c.sk); p(13,9,c.sk); }
  }

  // legs
  if (cr) {
    p(4,12,c.pt); p(3,13,c.pt); p(3,14,'#3a2818');
    p(9,12,c.pt); p(10,13,c.pt); p(10,14,'#3a2818');
    for (var x=5; x<=8; x++) p(x, 12, c.pt);
  } else {
    var lo = wlk ? (wFrame%2===0 ? 1 : -1) : 0;
    p(4,12,c.pt); p(4,13,c.pt); p(4,14+lo,c.pt); p(3,15+lo,'#3a2818');
    p(9,12,c.pt); p(9,13,c.pt); p(9,14-lo,c.pt); p(10,15-lo,'#3a2818');
    for (var x=5; x<=8; x++) { p(x,12,c.pt); p(x,13,c.pt); }
  }

  X.restore();
}

// ── AXE (held or flying) ────────────────────────────────────
function heldAxe() {
  if (!axeHeld || selBucket === null) return;
  var b = BUCKETS[selBucket];
  axeAt(charX+13, charY-48, -0.4, 1, b.ac, b.sc, 1);
}

function axeAt(cx, cy, rot, sc, ac, sh, al) {
  X.save();
  X.globalAlpha = al || 1;
  X.translate(cx, cy); X.rotate(rot); X.scale(sc||1, sc||1);
  var S = 4;
  function p(x, y, c) { X.fillStyle = c; X.fillRect(x*S, y*S, S, S); }
  var ox = -2, oy = -4;

  // handle
  p(ox+1,oy+3,'#6B3410'); p(ox+1,oy+4,'#8B4513'); p(ox+1,oy+5,'#8B4513');
  p(ox+1,oy+6,'#8B4513'); p(ox+1,oy+7,'#7a3c10'); p(ox+1,oy+8,'#6B3410');
  p(ox+2,oy+3,'#7a3c10'); p(ox+2,oy+4,'#8B4513'); p(ox+2,oy+5,'#8B4513');
  p(ox+2,oy+6,'#7a3c10'); p(ox+2,oy+7,'#6B3410'); p(ox+2,oy+8,'#5a2c0a');
  p(ox+1,oy+5,'#c8a060'); p(ox+2,oy+6,'#c8a060');

  // blade
  p(ox-4,oy,ac); p(ox-3,oy,ac); p(ox-2,oy,ac); p(ox-1,oy,ac); p(ox,oy,ac); p(ox+1,oy,ac);
  p(ox-5,oy+1,ac); p(ox-4,oy+1,ac); p(ox-3,oy+1,ac); p(ox-2,oy+1,ac); p(ox-1,oy+1,ac); p(ox,oy+1,ac); p(ox+1,oy+1,ac); p(ox+2,oy+1,ac);
  p(ox-5,oy+2,ac); p(ox-4,oy+2,ac); p(ox-3,oy+2,ac); p(ox-2,oy+2,ac); p(ox-1,oy+2,ac); p(ox,oy+2,ac); p(ox+1,oy+2,ac); p(ox+2,oy+2,ac);
  p(ox-4,oy+3,ac); p(ox-3,oy+3,ac); p(ox-2,oy+3,ac); p(ox-1,oy+3,ac); p(ox,oy+3,ac); p(ox+1,oy+3,ac);
  p(ox-3,oy+4,ac); p(ox-2,oy+4,ac); p(ox-1,oy+4,ac);
  p(ox-4,oy+5,ac); p(ox-3,oy+5,ac); p(ox-2,oy+5,ac); p(ox-1,oy+5,ac); p(ox,oy+5,ac); p(ox+1,oy+5,ac);
  p(ox-5,oy+6,ac); p(ox-4,oy+6,ac); p(ox-3,oy+6,ac); p(ox-2,oy+6,ac); p(ox-1,oy+6,ac); p(ox,oy+6,ac);
  p(ox-4,oy+7,ac); p(ox-3,oy+7,ac); p(ox-2,oy+7,ac); p(ox-1,oy+7,ac);
  p(ox-3,oy+8,ac); p(ox-2,oy+8,ac);

  // shine
  p(ox-5,oy+1,sh); p(ox-5,oy+2,sh); p(ox-4,oy,sh); p(ox-3,oy,sh);
  p(ox-5,oy+6,sh); p(ox-4,oy+7,sh); p(ox-3,oy+8,sh);

  X.restore();
}

// ── PARTICLES ───────────────────────────────────────────────
function sparks(bx, by, ml, isSp) {
  var pc  = document.getElementById('particles-c');
  var pX  = pc.getContext('2d');
  var st  = document.getElementById('game-stage');
  var sr  = st.getBoundingClientRect();
  var pr  = document.getElementById('pg').getBoundingClientRect();
  var ox  = sr.left - pr.left + bx;
  var oy  = sr.top  - pr.top  + by;
  var cnt = isSp ? 8 : (ml ? 34 : 12);
  var pts = [];

  for (var i = 0; i < cnt; i++) {
    var a  = Math.random() * Math.PI * 2;
    var sp = isSp ? 1.5 + Math.random()*2 : 1.5 + Math.random()*(ml?6:3);
    pts.push({
      x: ox, y: oy,
      vx: Math.cos(a)*sp,
      vy: Math.sin(a)*sp - (ml?2:1),
      life: 1,
      sz: isSp ? 2 : (ml ? 3 : 2.5),
      col: isSp ? '#FFD700' : (ml ? '#ffcc66' : '#ff9900'),
    });
  }

  function an() {
    pts.forEach(function(p) { p.x+=p.vx; p.y+=p.vy; p.vy+=.13; p.life-=isSp?.07:.04; });
    pts = pts.filter(function(p) { return p.life > 0; });
    pX.clearRect(0, 0, pc.width, pc.height);
    pts.forEach(function(p) {
      pX.globalAlpha = p.life;
      pX.fillStyle = p.col;
      pX.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.sz), Math.round(p.sz));
    });
    pX.globalAlpha = 1;
    if (pts.length > 0) requestAnimationFrame(an);
    else pX.clearRect(0, 0, pc.width, pc.height);
  }
  requestAnimationFrame(an);
}

// ── ORE FLOATING POP ────────────────────────────────────────
function popOre(x, y, txt) {
  var stage = document.getElementById('game-stage');
  var sr = stage.getBoundingClientRect();
  var pr = document.getElementById('pg').getBoundingClientRect();
  var el = document.createElement('div');
  el.className = 'ore-pop';
  el.textContent = txt + ' ORE';
  el.style.left = (sr.left - pr.left + x - 36) + 'px';
  el.style.top  = (sr.top  - pr.top  + y)      + 'px';
  document.getElementById('pg').appendChild(el);
  setTimeout(function() { el.remove(); }, 1050);
}

// ── UTILITY ─────────────────────────────────────────────────
function ltn(hex, amt) {
  var r = parseInt(hex.slice(1,3),16);
  var g = parseInt(hex.slice(3,5),16);
  var b = parseInt(hex.slice(5,7),16);
  return '#' + [Math.min(255,r+amt), Math.min(255,g+amt), Math.min(255,b+amt)]
    .map(function(v) { return v.toString(16).padStart(2,'0'); }).join('');
}
