// ── game.js ──────────────────────────────────────────────────
// Core game loop, state machine, round timer, throw mechanics.

// ── GAME STATE ───────────────────────────────────────────────
var charData   = null;
var budget     = 5;
var cashBal    = 5;
var state      = 'idle';
var selBucket  = null;
var axeHeld    = false;
var hasHat     = false;
var hatOnWall  = true;
var crouch     = 0;
var charX      = 420;
var charY      = 285;
var wFrame     = 0;
var wTimer     = null;
var arcAnim    = null;
var arcS       = { x: 0, y: 0 };
var arcE       = { x: 0, y: 0 };
var axeRot     = 0;
var arcT       = 0;
var impF       = 0;
var trail      = [];

// round state
var timeLeft   = 60;
var roundTimer = null;
var roundOn    = false;
var totOre     = 0;
var totThrows  = 0;
var totWins    = 0;
var totSpent   = 0;
var gotML      = false;
var throwLog   = [];

var ORE_PRICE  = 44.07; // updated by rpc.js when live price loads

// ── SCREEN NAV ───────────────────────────────────────────────
function showName() {
  document.querySelectorAll('.scr').forEach(function(s) { s.classList.add('hidden'); });
  document.getElementById('scr-name').classList.remove('hidden');
  stopTimer(); state = 'idle';
  if (wTimer)  clearInterval(wTimer);
  if (arcAnim) cancelAnimationFrame(arcAnim);
}

function startGame() {
  var n = document.getElementById('inp-name').value.toUpperCase().trim();
  if (!n) return;
  charData = mkChar(n);
  document.getElementById('h-name').textContent = charData.n.slice(0, 7);
  document.querySelectorAll('.scr').forEach(function(s) { s.classList.add('hidden'); });
  document.getElementById('scr-game').classList.remove('hidden');
  newRound();
}

function pickBudget(el, v) {
  budget = v;
  document.querySelectorAll('.bud').forEach(function(b) { b.classList.remove('on'); });
  el.classList.add('on');
}

// ── ROUND LIFECYCLE ──────────────────────────────────────────
function newRound() {
  selBucket = null; axeHeld = false; hasHat = false;
  hatOnWall = true; crouch = 0; trail = []; impF = 0;
  cashBal = budget;
  totOre = 0; totThrows = 0; totWins = 0; totSpent = 0;
  gotML = false; throwLog = [];
  timeLeft = 60; roundOn = false;
  state = 'walkToHat'; charX = 420; charY = 285; wFrame = 0;
  updHUD();
  document.getElementById('bar-fill').style.width = '100%';
  document.getElementById('bar-fill').style.background = '#ff9900';
  document.getElementById('timer-num').className = '';
  document.getElementById('timer-num').textContent = '60';
  hint('...');
  walkTo(HX + 30, charY, function() { hatPickup(); });
}

function startTimer() {
  roundOn = true;
  roundTimer = setInterval(function() {
    timeLeft--;
    document.getElementById('timer-num').textContent = timeLeft;
    if (timeLeft <= 10) document.getElementById('timer-num').className = 'urgent';
    if (timeLeft <= 0)  endRound();
  }, 1000);
}

function stopTimer() {
  if (roundTimer) { clearInterval(roundTimer); roundTimer = null; }
  roundOn = false;
}

function endRound() {
  stopTimer(); state = 'done';
  if (wTimer)  clearInterval(wTimer);
  if (arcAnim) cancelAnimationFrame(arcAnim);
  setTimeout(showResult, 400);
}

// ── HAT PICKUP ANIMATION ────────────────────────────────────
function hatPickup() {
  state = 'crouch'; hint('GRABBING HARD HAT...');
  var s = 0;
  var t = setInterval(function() {
    s++; crouch = s; draw();
    if (s >= 8) {
      clearInterval(t); hatOnWall = false; draw();
      setTimeout(function() {
        var t2 = setInterval(function() {
          crouch--; draw();
          if (crouch <= 0) {
            crouch = 0; clearInterval(t2);
            hasHat = true; draw();
            sparks(charX, charY - 42, false, true);
            hint('TAP A BUCKET — THROW AS MANY AXES AS YOU CAN!');
            state = 'idle';
            startTimer();
          }
        }, 40);
      }, 250);
    }
  }, 40);
}

// ── WALK ─────────────────────────────────────────────────────
function walkTo(tx, ty, cb) {
  if (wTimer) clearInterval(wTimer);
  wTimer = setInterval(function() {
    wFrame++;
    var dx = tx - charX;
    if (Math.abs(dx) < 7) {
      charX = tx; clearInterval(wTimer); wTimer = null; draw();
      if (cb) cb(); return;
    }
    charX += dx > 0 ? 7 : -7; draw();
  }, 50);
}

// ── HUD ──────────────────────────────────────────────────────
function updHUD() {
  document.getElementById('h-cash').textContent = '$' + cashBal.toFixed(2);
  document.getElementById('h-ore').textContent  = totOre.toFixed(3);
  var pct = Math.max(0, (cashBal / budget) * 100);
  document.getElementById('bar-fill').style.width      = pct + '%';
  document.getElementById('bar-fill').style.background = pct < 25 ? '#ff3300' : pct < 50 ? '#ff7700' : '#ff9900';
  document.getElementById('bar-pct').textContent = Math.round(pct) + '%';
}

function hint(t) { document.getElementById('hint').textContent = t; }

// ── INPUT ────────────────────────────────────────────────────
document.getElementById('game-stage').addEventListener('click', function(e) {
  if (!roundOn || state !== 'idle') return;
  var rect = document.getElementById('game-stage').getBoundingClientRect();
  var mx = e.clientX - rect.left;
  var my = e.clientY - rect.top;

  // tap bucket
  BUCKETS.forEach(function(b, i) {
    if (mx > b.x-32 && mx < b.x+32 && my > 230 && my < 360) {
      if (cashBal < b.cost) { hint('NEED $' + b.cost.toFixed(2) + ' FOR ' + b.n + ' AXE!'); return; }
      selBucket = i; axeHeld = true; draw();
      hint('NOW TAP THE BOARD TO THROW!');
    }
  });

  // tap board to throw
  if (axeHeld && selBucket !== null) {
    var dx = mx - BCX, dy = my - BCY;
    if (dx*dx + dy*dy < 80*80) throwAxe();
  }
});

document.getElementById('game-stage').addEventListener('touchstart', function(e) {
  e.preventDefault();
  var t = e.touches[0];
  document.getElementById('game-stage').dispatchEvent(
    new MouseEvent('click', { clientX: t.clientX, clientY: t.clientY })
  );
}, { passive: false });

// ── THROW ────────────────────────────────────────────────────
function throwAxe() {
  if (!axeHeld || selBucket === null) return;
  var b = BUCKETS[selBucket];
  cashBal   = Math.max(0, parseFloat((cashBal  - b.cost).toFixed(2)));
  totSpent  = parseFloat((totSpent + b.cost).toFixed(2));
  totThrows++;
  axeHeld = false;
  updHUD();
  hint(cashBal > 0 ? 'GRAB ANOTHER AXE!' : 'OUT OF BUDGET!');

  var bIdx = selBucket, bc = BUCKETS[bIdx];
  selBucket = null;

  arcS = { x: charX + 12, y: charY - 42 };
  arcE = { x: BCX + Math.random()*26 - 13, y: BCY + Math.random()*26 - 13 };
  arcT = 0; axeRot = 0; trail = [];
  var fr = 0, tot = 68;

  function anim() {
    fr++; arcT = fr / tot;
    axeRot += 0.19 + 0.11 * Math.sin(arcT * Math.PI);
    var cx = arcS.x + (arcE.x - arcS.x) * arcT;
    var cy = (arcS.y + (arcE.y - arcS.y) * arcT) - 195 * 4 * arcT * (1 - arcT);
    trail.push({ x: cx, y: cy, r: axeRot, t: arcT });
    if (trail.length > 15) trail.shift();
    draw();
    for (var i = 0; i < trail.length; i++) {
      var tp = trail[i];
      axeAt(tp.x, tp.y, tp.r, 0.25 + 0.6*(i/trail.length), bc.ac, bc.sc, (i/trail.length)*0.4);
    }
    axeAt(cx, cy, axeRot, 1.35, bc.ac, bc.sc, 1);
    if (arcT < 1) { arcAnim = requestAnimationFrame(anim); }
    else { arcAnim = null; trail = []; impF = 12; resolveHit(arcE.x, arcE.y, bIdx, b.cost); }
  }
  arcAnim = requestAnimationFrame(anim);

  if (cashBal <= 0) setTimeout(function() { if (roundOn) endRound(); }, 1800);
}

// ── RESOLVE HIT ──────────────────────────────────────────────
function resolveHit(lx, ly, bIdx, cost) {
  var ml    = Math.random() < (1/625);
  var hit   = Math.random() < .5 || ml;
  var share = 20 + Math.floor(Math.random() * 60);
  var base  = hit ? (ml ? 14.6 : 1.0) : 0;
  var ore   = hit ? parseFloat((base * share / 100).toFixed(3)) : 0;

  if (hit) {
    totOre  = parseFloat((totOre + ore).toFixed(3));
    totWins++;
    if (ml) gotML = true;
    updHUD();
    popOre(BCX, BCY - 20, '+' + ore.toFixed(3));
    sparks(lx, ly, ml, false);
  }

  impF = 12; draw();
  throwLog.push({ n: BUCKETS[bIdx].n, cost: cost, hit: hit, ml: ml, ore: ore.toFixed(3) });
}

// ── RESULT ───────────────────────────────────────────────────
function showResult() {
  document.querySelectorAll('.scr').forEach(function(s) { s.classList.add('hidden'); });
  document.getElementById('scr-result').classList.remove('hidden');

  document.getElementById('r-title').textContent = gotML ? '⚡ MOTHERLODE ROUND!' : 'ROUND OVER';
  document.getElementById('r-ore').textContent   = '+' + totOre.toFixed(3);
  document.getElementById('r-ore').style.color   = totOre > 0 ? '#ff9900' : '#555';
  document.getElementById('r-throws').textContent = totThrows;
  document.getElementById('r-wins').textContent   = totWins;
  document.getElementById('r-spent').textContent  = '$' + totSpent.toFixed(2);
  document.getElementById('r-val').textContent    = '~$' + (totOre * ORE_PRICE).toFixed(2);
  document.getElementById('r-dep').textContent    = '$' + totSpent.toFixed(2);
  document.getElementById('r-fee').textContent    = '-$' + (totSpent * .1).toFixed(2);
  document.getElementById('r-ml').style.display   = gotML ? 'block' : 'none';

  var logEl = document.getElementById('r-log');
  logEl.innerHTML = '';
  throwLog.forEach(function(t) {
    var d = document.createElement('div');
    d.innerHTML =
      '<span style="color:#ff9900;">' + t.n + ' $' + t.cost.toFixed(2) + '</span>' +
      (t.hit
        ? '<span style="color:#ffcc00;">+' + t.ore + (t.ml ? ' ⚡' : '') + '</span>'
        : '<span style="color:#555;">MISS</span>');
    logEl.appendChild(d);
  });

  if (totOre > 0) sparks(195, 200, gotML, false);
}

// ── NAME INPUT LIVE PREVIEW ──────────────────────────────────
document.getElementById('inp-name').addEventListener('input', function() {
  var n   = this.value.toUpperCase().trim();
  var pw  = document.getElementById('prev-wrap');
  var btn = document.getElementById('btn-start');
  if (n.length >= 2) {
    var c = mkChar(n);
    drawPreview(c);
    document.getElementById('prev-name').textContent = c.n;
    document.getElementById('prev-cls').textContent  = c.cl;
    pw.style.display  = 'flex';
    btn.style.display = 'block';
  } else {
    pw.style.display  = 'none';
    btn.style.display = 'none';
  }
});

document.getElementById('inp-name').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') startGame();
});

// ── BOOT ────────────────────────────────────────────────────
window.addEventListener('load', function() {
  initCanvas();
  draw();
});
