'use strict';
/* ザ・バスケ — 1on1 バスケットボール
   選手をドラッグで動かし、攻撃はジャンプシュート／ダンク／フェイク、
   守備は手を広げた構えからブロック／スティール。
   得点・ミス・ブロック・スティールで攻守交代、11点先取。 */
const APP_VERSION = '1.5';
const APP_VERSION_CODE = 6;
const WIN_SCORE = 11;
const SHOT_CLOCK = 14;

const $ = id => document.getElementById(id);
const canvas = $('court'), ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;
// コート座標系: x 0..100, y 0..100（ゴールは上 y=10）
const HOOP = { x: 50, y: 16 }; // 試作: リム(210,112)/420x600
// 試作版の速度換算: CPU攻撃150/182/212・守備168/198/228（420幅基準）
const DIFF = {
  easy:   { cpuSpeed: 36, defSpeed: 40, cpuShoot: 0.82, stealResist: 0.45, blockSkill: 0.70, react: 0.30, label: 'やさしい' },
  normal: { cpuSpeed: 43, defSpeed: 47, cpuShoot: 1.0,  stealResist: 0.25, blockSkill: 0.93, react: 0.20, label: 'ふつう' },
  hard:   { cpuSpeed: 50, defSpeed: 54, cpuShoot: 1.14, stealResist: 0.07, blockSkill: 1.13, react: 0.12, label: 'つよい' },
};
const PLAYER_SPEED = 53; // 試作224単位/秒の換算

const G = {
  mode: 'menu',           // menu | play | shot | pause | over
  diff: 'normal',
  possession: 'you',      // you | cpu
  score: { you: 0, cpu: 0 },
  clock: SHOT_CLOCK,
  you:  { x: 50, y: 73, jump: 0, jumpV: 0, arms: 0 },
  cpu:  { x: 50, y: 58, jump: 0, jumpV: 0, arms: 0 },
  ball: { x: 50, y: 58, z: 0, state: 'held', t: 0, from: null, to: null, make: false, points: 2, dunk: false, shooter: 'you' },
  pointer: null,
  fakeUntil: 0, fakeCooldownUntil: 0, stealCooldownUntil: 0, blockWindowUntil: 0,
  cpuPlan: 0, cpuDir: 1, msgTimer: 0, lastTs: 0, dribble: 0,
  moveAnim: null, moveCooldownUntil: 0, cpuFallUntil: 0, youFallUntil: 0, sound: true,
  freeUntil: 0, lastMove: '', ankleBreaks: 0, cpuMoveAt: 0,
};

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function now() { return performance.now() / 1000; }

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  // ステージの実サイズを測り、canvasのCSSサイズもpxで明示する。
  // 内部解像度はDPR倍にするので、描画時は必ずctx.setTransform(DPR,...)で
  // 座標を合わせる（合わせないと実機で左上に小さく描かれる。v1.3までの不具合）。
  const stage = canvas.parentElement;
  const r = stage.getBoundingClientRect();
  const w = Math.round(r.width), h = Math.round(r.height);
  if (w < 10 || h < 10) return;
  if (Math.abs(w - W) < 1 && Math.abs(h - H) < 1 &&
      canvas.width === Math.round(w * DPR)) return;
  W = w; H = h;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener('resize', resize);

// コート座標 → 画面座標（ステージ全体いっぱいに広げる。試作版と同じく幅も高さも使う）
function courtRect() {
  return { x: W * 0.01, y: H * 0.01, w: W * 0.98, h: H * 0.98 };
}
function px(p) { const r = courtRect(); return { x: r.x + p.x / 100 * r.w, y: r.y + p.y / 100 * r.h, s: r.w / 100 }; }

function resetPossession(offense) {
  G.possession = offense;
  G.clock = SHOT_CLOCK;
  G.ball.state = 'held'; G.ball.z = 0;
  const off = offense === 'you' ? G.you : G.cpu;
  const def = offense === 'you' ? G.cpu : G.you;
  off.x = 50; off.y = 73; // 試作: 攻撃(210,438) off.jump = 0; off.jumpV = 0;
  def.x = 50; def.y = 58; // 試作: 守備(210,352) def.jump = 0; def.jumpV = 0;
  G.cpuPlan = now() + 2.2 + Math.random() * 2.4;
  G.moveAnim = null; G.cpuFallUntil = 0; G.youFallUntil = 0; G.freeUntil = 0;
  G.cpuMoveAt = now() + 3.0; G.cpuStealAt = now() + 2.4; G.cpuTelegraphUntil = 0; G.cpuTarget = null; G.cpuTargetAt = 0;
  G.cpuDir = Math.random() < 0.5 ? -1 : 1;
  updateHud();
}

function startGame() {
  G.score = { you: 0, cpu: 0 };
  G.mode = 'play';
  $('overlay').style.display = 'none';
  resetPossession('you');
  showMessage('試合開始！');
}

function showMessage(text, ms) {
  const el = $('message');
  el.textContent = text; el.classList.add('show');
  clearTimeout(G.msgTimer);
  G.msgTimer = setTimeout(() => el.classList.remove('show'), ms || 1300);
}

let audioCtx = null;
function beep(freq, ms) {
  if (!G.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + ms / 1000);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + ms / 1000);
  } catch (e) { /* 音が出なくても止めない */ }
}
function setBigButtons(offense) {
  $('btnShoot').innerHTML = offense
    ? '<span class="bl">シュート</span><small>決めにいく</small>'
    : '<span class="bl">ブロック</span><small>跳んで止める</small>';
  $('btnFake').innerHTML = offense
    ? '<span class="bl">フェイク</span><small>相手を跳ばす</small>'
    : '<span class="bl">スティール</span><small>ボールを奪う</small>';
}
function updateHud() {
  $('scoreYou').textContent = G.score.you;
  $('scoreCpu').textContent = G.score.cpu;
  const offense = G.possession === 'you';
  $('roleYou').textContent = offense ? '● オフェンス' : 'ディフェンス';
  $('roleCpu').textContent = offense ? 'ディフェンス' : '● オフェンス';
  $('roleYou').classList.toggle('off', offense);
  $('roleCpu').classList.toggle('off', !offense);
  $('cardYou').classList.toggle('offense', offense);
  $('cardCpu').classList.toggle('offense', !offense);
  const c = Math.max(0, Math.ceil(G.clock));
  $('clock').textContent = c;
  $('clock').classList.toggle('low', c <= 4 && G.mode === 'play');
  setBigButtons(offense);
  const live = G.mode === 'play';
  $('btnShoot').disabled = !live;
  $('btnFake').disabled = !live;
  $('btnPause').textContent = G.mode === 'pause' ? '再開' : '一時停止';
  $('btnPause').disabled = !(G.mode === 'play' || G.mode === 'pause' || G.mode === 'shot');
  document.querySelectorAll('#moves button').forEach(b => { b.disabled = !(live && offense); });
}

function endPossession(next, message) {
  if (message) showMessage(message);
  if (G.score.you >= WIN_SCORE || G.score.cpu >= WIN_SCORE) {
    G.mode = 'over';
    updateHud();
    const win = G.score.you >= WIN_SCORE;
    setTimeout(() => {
      $('overlay').style.display = 'flex';
      $('overlay').querySelector('h1').textContent = win ? 'あなたの勝ち！' : 'CPUの勝ち';
      $('overlay').querySelector('.sub').textContent =
        'あなた ' + G.score.you + ' - ' + G.score.cpu + ' CPU';
      $('btnStart').textContent = 'もう一試合';
    }, 1400);
    return;
  }
  G.mode = 'play';
  resetPossession(next);
}

/* ---------- シュート ---------- */
function shoot(shooter) {
  if (G.mode !== 'play') return;
  const off = shooter === 'you' ? G.you : G.cpu;
  const def = shooter === 'you' ? G.cpu : G.you;
  const dHoop = dist(off, HOOP);
  const dDef = dist(off, def);
  const dunk = dHoop < 28 && dDef > 8; // 試作: リム118以内・守備34超
  const points = dHoop > 57 ? 3 : 2; // 試作: 3P境界238
  const diff = DIFF[G.diff];
  // 試作: 成功率 距離<120で80% / <190で66% / <=238で56% / 3P44%
  let p = dHoop < 28 ? 0.80 : dHoop < 45 ? 0.66 : dHoop <= 57 ? 0.56 : 0.44;
  if (dunk) p = 0.92;
  if (dDef < 23) p -= 0.30 * (1 - dDef / 23);       // 守備95以内で最大-30%
  const defFallen = shooter === 'you' ? now() < G.cpuFallUntil : now() < G.youFallUntil;
  if (defFallen) p += 0.20;                          // 転倒中+20%
  if (shooter === 'you' && now() < G.fakeUntil) p += 0.15;
  if (shooter === 'cpu') p *= diff.cpuShoot;         // CPU難易度倍率
  p = clamp(p, 0.08, 0.93);

  // ブロック判定（守備が近くで跳んでいる／CPUの技量）
  let blocked = false;
  if (dDef < 19) { // 試作: ブロック78以内
    if (shooter === 'cpu' && now() < G.blockWindowUntil && G.you.jump > 0.25) blocked = true;
    if (shooter === 'you' && Math.random() < diff.blockSkill * (dunk ? 0.55 : 1) && now() >= G.fakeUntil) {
      blocked = true; def.jumpV = 5.2;
    }
  }
  off.jumpV = dunk ? 7.2 : 6.2; beep(dunk ? 520 : 440, 140);
  G.ball.state = 'flight'; G.ball.t = 0;
  G.ball.from = { x: off.x, y: off.y - 3 };
  G.ball.to = blocked ? { x: def.x + (Math.random() * 24 - 12), y: def.y + 16 }
                      : { x: HOOP.x + (Math.random() * 2 - 1), y: HOOP.y };
  G.ball.make = !blocked && Math.random() < p;
  G.ball.blocked = blocked;
  G.ball.points = points; G.ball.dunk = dunk; G.ball.shooter = shooter;
  G.mode = 'shot';
  if (dunk) showMessage(shooter === 'you' ? 'ダンク！' : 'CPUダンク！', 900);
  updateHud();
}

function resolveShot() {
  const b = G.ball, shooter = b.shooter, other = shooter === 'you' ? 'cpu' : 'you';
  if (b.blocked) { beep(180, 180); endPossession(other, other === 'you' ? 'ブロック成功！ あなたのオフェンス' : 'ブロックされた… CPUのオフェンス'); return; }
  if (b.make) {
    G.score[shooter] += b.points;
    updateHud();
    beep(880, 220); endPossession(other, (shooter === 'you' ? (b.dunk ? 'ダンク決まった！ +' : '決まった！ +') + b.points : '決められた…') + (other === 'you' ? ' あなたのオフェンス' : ' CPUのオフェンス'));
  } else {
    endPossession(other, other === 'you' ? 'CPUのミス！ あなたのオフェンス' : 'ミス… CPUのオフェンス');
  }
}

/* ---------- 攻撃側アクション ---------- */
function fake() {
  if (G.mode !== 'play' || G.possession !== 'you') return;
  if (now() < G.fakeCooldownUntil) return;
  G.fakeCooldownUntil = now() + 0.8; // 試作クールダウン
  G.you.jumpV = 2.2;
  const dDef = dist(G.you, G.cpu);
  if (dDef < 25 && Math.random() < 0.72) {
    G.cpu.jumpV = 6.6;                 // 相手が跳ばされた
    G.fakeUntil = now() + 1.1;
    showMessage('フェイク成功！', 800);
  } else {
    showMessage('フェイク', 600);
  }
}

/* ---------- ドリブルの技とアンクルブレイク ---------- */
const MOVES = {
  crossover: { label: 'クロスオーバー', side: 27, fwd: 4,  dur: 0.30, cd: 0.95, breakP: 0.34 },
  legs:      { label: 'レッグスルー',   side: 14, fwd: 18, dur: 0.32, cd: 0.95, breakP: 0.27 },
  behind:    { label: 'ビハインド',     side: -20, fwd: -6, dur: 0.32, cd: 0.95, breakP: 0.20 },
  spin:      { label: 'スピン',         side: 18, fwd: 20, dur: 0.38, cd: 1.05, breakP: 0.26 },
};
function dribbleMove(type) {
  if (G.mode !== 'play' || G.possession !== 'you') return false;
  if (now() < G.moveCooldownUntil || G.moveAnim) return false;
  const mv = MOVES[type]; if (!mv) return false;
  G.moveCooldownUntil = now() + mv.cd;
  G.lastMove = type;
  const dir = G.you.x < 50 ? 1 : -1;
  const from = { x: G.you.x, y: G.you.y };
  const to = {
    x: clamp(G.you.x + mv.side * dir, 7, 93),
    y: clamp(G.you.y - mv.fwd, 12, 96),
  };
  G.moveAnim = { type, who: 'you', t: 0, from, to };
  // アンクルブレイク判定: 相手が近く、まだ転んでいないとき
  const dDef = dist(G.you, G.cpu);
  const close = dDef < 25 && now() >= G.cpuFallUntil; // 試作: 104以内で判定
  const timing = 1 + (25 - dDef) / 25 * 0.53; // 近いほど加算（試作: 最大+18%）
  const spam = Math.pow(0.6, Math.min(3, G.recentMoves || 0)); // 連発ペナルティ
  G.recentMoves = (now() - (G.lastMoveAt || 0) < 2.4) ? (G.recentMoves || 0) + 1 : 0;
  G.lastMoveAt = now();
  const resist = 1 / { easy: 1.3, normal: 1.05, hard: 0.8 }[G.diff]; // 試作の難易度倍率
  if (close && Math.random() < Math.min(0.88, mv.breakP * timing * spam / resist)) {
    G.cpuFallUntil = now() + 1.5; // 試作: 転倒1.5秒
    G.freeUntil = now() + 1.8;
    G.ankleBreaks++;
    G.cpu.jumpV = 2.6;
    beep(1200, 260); showMessage('ANKLE BREAK!', 1500);
  } else {
    showMessage(mv.label + '！', 650);
  }
  return true;
}
function cpuDribbleMove() {
  const types = Object.keys(MOVES);
  const type = types[Math.floor(Math.random() * types.length)];
  const mv = MOVES[type];
  const dir = G.cpu.x < 50 ? 1 : -1;
  G.moveAnim = {
    type, who: 'cpu', t: 0,
    from: { x: G.cpu.x, y: G.cpu.y },
    to: { x: clamp(G.cpu.x + mv.side * dir, 7, 93), y: clamp(G.cpu.y - mv.fwd, 14, 96) },
  };
  G.lastMove = 'cpu:' + type;
  // あなたが近すぎると、たまによろける（つよいほど多い）
  const d = dist(G.cpu, G.you);
  const p = mv.breakP * { easy: 0.38, normal: 0.58, hard: 0.8 }[G.diff] * 1.6;
  if (d > 6 && d < 20 && Math.random() < p) {
    G.youFallUntil = now() + 1.15; // 試作: 被転倒1.15秒
    showMessage('ANKLE BREAK!', 1200);
  } else {
    showMessage('CPU ' + mv.label, 600);
  }
}

function steal() {
  if (G.mode !== 'play' || G.possession !== 'cpu') return;
  if (now() < G.stealCooldownUntil) return;
  G.stealCooldownUntil = now() + 0.95;
  const d = dist(G.you, G.cpu);
  if (d < 19 && Math.random() < clamp((1.05 - d / 20) * 0.95, 0.08, 0.82)) {
    beep(660, 180); endPossession('you', 'スティール成功！ あなたのオフェンス');
  } else {
    showMessage(d < 19 ? 'スティール失敗' : '遠すぎる', 700);
    if (d < 19) { G.youStumbleUntil = now() + 0.55; G.cpuDir = G.cpu.x < 50 ? 1 : -1; } // 失敗よろけ
  }
}
function blockJump() {
  if (G.mode !== 'play' || G.possession !== 'cpu') return;
  if (G.you.jump <= 0.05) G.you.jumpV = 6.8;
  G.blockWindowUntil = now() + 0.55;
}

/* ---------- 更新 ---------- */
function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 0.5) return;
  const step = Math.min(d, speed * dt);
  p.x += dx / d * step; p.y += dy / d * step;
  p.x = clamp(p.x, 6, 94); p.y = clamp(p.y, 8, 96);
}

function update(dt) {
  // ジャンプ物理（両者共通）
  for (const p of [G.you, G.cpu]) {
    if (p.jumpV !== 0 || p.jump > 0) {
      p.jump += p.jumpV * dt; p.jumpV -= 16 * dt;
      if (p.jump <= 0) { p.jump = 0; p.jumpV = 0; }
    }
    p.arms += ((p === (G.possession === 'you' ? G.cpu : G.you) ? 1 : 0.25) - p.arms) * Math.min(1, dt * 6);
  }
  G.dribble += dt * 7;

  if (G.mode === 'shot') {
    const b = G.ball;
    b.t += dt / (b.dunk ? 0.62 : clamp(0.55 + dist(b.from, HOOP) * 2.2 / 520, 0.62, 1.05)); // 試作の放物線時間
    const t = Math.min(1, b.t);
    b.x = b.from.x + (b.to.x - b.from.x) * t;
    b.y = b.from.y + (b.to.y - b.from.y) * t;
    b.z = Math.sin(t * Math.PI) * (b.dunk ? 7 : 13);
    if (b.t >= 1) resolveShot();
    return;
  }
  if (G.mode !== 'play') return;

  G.clock -= dt;
  if (G.clock <= 0) {
    endPossession(G.possession === 'you' ? 'cpu' : 'you', G.possession === 'you' ? '時間切れ… CPUのオフェンス' : '時間切れ！ あなたのオフェンス');
    return;
  }
  updateHud();

  // ドリブルの技のアニメーション
  if (G.moveAnim) {
    const a = G.moveAnim;
    a.t += dt / (MOVES[a.type] ? MOVES[a.type].dur : 0.32);
    const t = Math.min(1, a.t), e = 1 - (1 - t) * (1 - t);
    const p = a.who === 'you' ? G.you : G.cpu;
    p.x = a.from.x + (a.to.x - a.from.x) * e;
    p.y = a.from.y + (a.to.y - a.from.y) * e;
    if (a.t >= 1) G.moveAnim = null;
  }
  // あなたの移動（ドラッグ先へ。転んでいるときは動けない）
  if (G.pointer && now() >= G.youFallUntil && !(G.moveAnim && G.moveAnim.who === 'you')) {
    const pd = dist(G.you, G.pointer);
    const pSpeed = now() < (G.youStumbleUntil || 0) ? 19 : PLAYER_SPEED * clamp(pd / 14, 0.25, 1);
    moveToward(G.you, G.pointer.x, G.pointer.y, pSpeed, dt);
  }

  const diff = DIFF[G.diff];
  if (G.possession === 'you') {
    // CPU守備: あなたとゴールの間に入り、手を広げて付く
    const dH = Math.max(1, dist(G.you, HOOP));
    const tx = G.you.x + (HOOP.x - G.you.x) / dH * 16; // 試作: 間合い66
    const ty = G.you.y + (HOOP.y - G.you.y) / dH * 16;
    if (G.cpu.jump <= 0.05 && now() >= G.cpuFallUntil) moveToward(G.cpu, tx, ty, diff.defSpeed, dt);
    // CPUスティール（試作: 76以内・間隔2.6〜4.8秒）
    if (now() > (G.cpuStealAt || 0) && dist(G.cpu, G.you) < 18 && now() >= G.cpuFallUntil) {
      G.cpuStealAt = now() + 2.6 + Math.random() * 2.2;
      const sd = dist(G.cpu, G.you);
      const sp = clamp((1.05 - sd / 20) * { easy: 0.55, normal: 0.75, hard: 0.93 }[G.diff], 0.08, 0.82);
      if (Math.random() < sp) { endPossession('cpu', 'スティールされた… CPUのオフェンス'); return; }
      showMessage('かわした！', 700);
    }
  } else {
    // CPU攻撃: ドリブルで近づき、時々方向転換、頃合いでシュート
    const dHoop = dist(G.cpu, HOOP);
    const weave = Math.sin(now() * 1.7) * 16 * G.cpuDir;
    moveToward(G.cpu, clamp(HOOP.x + weave, 14, 86), Math.max(20, G.cpu.y - 9), diff.cpuSpeed, dt);
    if (Math.random() < dt * 0.35) G.cpuDir *= -1;
    if (!G.moveAnim && now() > G.cpuMoveAt && G.clock > 3.5) {
      cpuDribbleMove();
      G.cpuMoveAt = now() + 1.8 + Math.random() * 2.0;
    }
    const open = dist(G.cpu, G.you) > 22 || now() < G.youFallUntil;
    if (G.cpuTelegraphUntil && now() >= G.cpuTelegraphUntil) {
      G.cpuTelegraphUntil = 0; shoot('cpu');
    } else if (!G.cpuTelegraphUntil &&
        ((now() > G.cpuPlan && (open || dHoop < 30)) || dHoop < 18 || G.clock < 2.6)) {
      G.cpuTelegraphUntil = now() + 0.48; // 試作: シュート予告0.48秒
    }
  }
  // ボールは保持者の手元
  const holder = G.possession === 'you' ? G.you : G.cpu;
  if (G.moveAnim) {
    const a = G.moveAnim, ang = a.t * Math.PI * 2;
    G.ball.x = holder.x + Math.cos(ang) * 5.2;
    G.ball.y = holder.y + Math.sin(ang) * 2.2;
    G.ball.z = 1.2;
    return;
  }
  G.ball.x = holder.x + 3.4;
  G.ball.y = holder.y + 1.5;
  G.ball.z = Math.abs(Math.sin(G.dribble)) * 1.6;
}

/* ---------- 描画 ---------- */
function drawCourt() {
  const r = courtRect();
  ctx.fillStyle = '#050d24'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 14); ctx.clip();
  // 木目フロア（縦板）
  ctx.fillStyle = '#d29a5b'; ctx.fillRect(r.x, r.y, r.w, r.h);
  const plank = r.w / 9;
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(150,95,40,.18)' : 'rgba(255,220,165,.16)';
    ctx.fillRect(r.x + i * plank, r.y, plank, r.h);
    ctx.fillStyle = 'rgba(115,70,30,.55)';
    ctx.fillRect(r.x + i * plank, r.y, 1.6, r.h);
    // 板の継ぎ目
    ctx.fillRect(r.x + i * plank, r.y + ((i * 37) % 100) / 100 * r.h, plank, 1.4);
  }
  const X = v => r.x + v / 100 * r.w, Y = v => r.y + v / 100 * r.h;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2.2, r.w * 0.009);
  // ペイント（紺）
  ctx.fillStyle = '#274b7a';
  ctx.fillRect(X(34), Y(2), r.w * 0.32, r.h * 0.30);
  ctx.strokeRect(X(3), Y(2), r.w * 0.94, r.h * 0.96);
  ctx.strokeRect(X(34), Y(2), r.w * 0.32, r.h * 0.30);
  // フリースローサークル
  ctx.beginPath(); ctx.arc(X(50), Y(32), r.w * 0.16, 0, Math.PI * 2); ctx.stroke();
  // 制限区域の弧
  ctx.beginPath(); ctx.arc(X(50), Y(11), r.w * 0.11, 0, Math.PI); ctx.stroke();
  // 3ポイントライン
  ctx.beginPath();
  ctx.moveTo(X(8), Y(2)); ctx.lineTo(X(8), Y(25));
  ctx.arc(X(50), Y(11), r.w * 0.455, Math.PI * 0.83, Math.PI * 0.17, true);
  ctx.lineTo(X(92), Y(2)); ctx.stroke();
  // センターサークル（下部）
  ctx.beginPath(); ctx.arc(X(50), Y(98), r.w * 0.17, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // バックボードとリング
  const hoop = px(HOOP), s = hoop.s;
  ctx.fillStyle = 'rgba(240,246,255,.95)';
  ctx.fillRect(hoop.x - 8 * s, hoop.y - 6.4 * s, 16 * s, 5.6 * s);
  ctx.strokeStyle = '#274b7a'; ctx.lineWidth = Math.max(1.6, s * 0.45);
  ctx.strokeRect(hoop.x - 3.6 * s, hoop.y - 5.2 * s, 7.2 * s, 4.4 * s);
  ctx.strokeStyle = '#e65100'; ctx.lineWidth = Math.max(2.5, s * 0.7);
  ctx.beginPath(); ctx.ellipse(hoop.x, hoop.y, 3.4 * s, 1.7 * s, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1.2, s * 0.35);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(hoop.x + i * 1.5 * s, hoop.y + 1.2 * s);
    ctx.lineTo(hoop.x + i * 0.8 * s, hoop.y + 5.6 * s);
    ctx.stroke();
  }
}

function drawPlayer(p, color, dark, label, fallen, spinning, number, isOffense) {
  const q = px(p), s = q.s * 1.18; // 試作版のキャラの大きさに合わせる
  const lift = p.jump * 3.4 * s;
  // 影とオフェンスのリング
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(q.x, q.y + 8.6 * s, 5.4 * s, 1.9 * s, 0, 0, Math.PI * 2); ctx.fill();
  if (isOffense) {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(2.4, s * 0.7);
    ctx.beginPath(); ctx.ellipse(q.x, q.y + 8.6 * s, 6.2 * s, 2.3 * s, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const cy = q.y - lift; // 体の中心
  ctx.save();
  if (fallen) { // 座り込んで星が回る
    ctx.translate(q.x, q.y + 6 * s); ctx.rotate(1.15); ctx.translate(-q.x, -(q.y + 6 * s));
  }
  if (spinning) { ctx.translate(q.x, cy); ctx.scale(Math.cos(now() * 15), 1); ctx.translate(-q.x, -cy); }
  const skin = '#f2c79b';
  // 脚とシューズ
  ctx.strokeStyle = skin; ctx.lineWidth = Math.max(3, s * 1.7); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(q.x - 2.2 * s, cy + 4.6 * s); ctx.lineTo(q.x - 2.6 * s, cy + 8.2 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(q.x + 2.2 * s, cy + 4.6 * s); ctx.lineTo(q.x + 2.6 * s, cy + 8.2 * s); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(q.x - 2.7 * s, cy + 8.7 * s, 2 * s, 1 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(q.x + 2.7 * s, cy + 8.7 * s, 2 * s, 1 * s, 0, 0, Math.PI * 2); ctx.fill();
  // 腕（守備は大きく上に広げる、攻撃は下ろす）
  const spread = (5.5 + p.arms * 5.5) * s;
  const handY = cy - 1 * s - p.arms * 6.5 * s + (1 - p.arms) * 3.5 * s;
  ctx.strokeStyle = skin; ctx.lineWidth = Math.max(3, s * 1.6);
  ctx.beginPath(); ctx.moveTo(q.x - 3.6 * s, cy - 2.4 * s); ctx.lineTo(q.x - spread, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(q.x + 3.6 * s, cy - 2.4 * s); ctx.lineTo(q.x + spread, handY); ctx.stroke();
  // ユニフォーム（上）とパンツ
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(q.x - 4.4 * s, cy - 3.6 * s, 8.8 * s, 6.4 * s, 2 * s); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.roundRect(q.x - 4.2 * s, cy + 2.6 * s, 8.4 * s, 3 * s, 1.4 * s); ctx.fill();
  // 背番号
  ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.max(12, s * 4.2) + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(number, q.x, cy - 0.2 * s);
  // 頭・顔・ヘッドバンド
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(q.x, cy - 6.8 * s, 3.3 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(q.x, cy - 7.7 * s, 3.3 * s, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillStyle = color;
  ctx.fillRect(q.x - 3.3 * s, cy - 8.1 * s, 6.6 * s, 1.5 * s);
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(q.x - 1.2 * s, cy - 6.6 * s, 0.42 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(q.x + 1.2 * s, cy - 6.6 * s, 0.42 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#263238'; ctx.lineWidth = Math.max(1.4, s * 0.4);
  ctx.beginPath(); ctx.arc(q.x, cy - 5.9 * s, 1.1 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
  if (fallen) {
    ctx.font = Math.max(14, s * 5) + 'px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('💫', q.x + 6 * s, q.y - 2 * s);
  }
  // 名前ラベル（頭の上・黒い丸み帯）
  ctx.font = 'bold ' + Math.max(10, s * 3.1) + 'px sans-serif';
  const tw = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(8,12,28,.78)';
  ctx.beginPath(); ctx.roundRect(q.x - tw / 2, cy - 14.6 * s, tw, Math.max(16, s * 4.4), 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, q.x, cy - 14.6 * s + Math.max(16, s * 4.4) / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawBall() {
  const b = G.ball, q = px(b), s = q.s;
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(q.x, q.y + 2.4 * s, 2.4 * s, 1 * s, 0, 0, Math.PI * 2); ctx.fill();
  const cy = q.y - b.z * s;
  ctx.fillStyle = '#ef6c00';
  ctx.beginPath(); ctx.arc(q.x, cy, 2.9 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4e2600'; ctx.lineWidth = Math.max(1.2, s * 0.4);
  ctx.beginPath(); ctx.arc(q.x, cy, 2.9 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(q.x - 2.9 * s, cy); ctx.lineTo(q.x + 2.9 * s, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(q.x, cy - 2.9 * s); ctx.lineTo(q.x, cy + 2.9 * s); ctx.stroke();
}

function draw() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawCourt();
  const spinWho = G.moveAnim && G.moveAnim.type === 'spin' ? G.moveAnim.who : '';
  drawPlayer(G.cpu, '#e53935', '#b71c1c', 'CPU', now() < G.cpuFallUntil, spinWho === 'cpu', '4', G.possession === 'cpu');
  drawPlayer(G.you, '#1e88e5', '#1565c0', 'あなた', now() < G.youFallUntil, spinWho === 'you', '7', G.possession === 'you');
  drawBall();
  if (G.cpuTelegraphUntil && now() < G.cpuTelegraphUntil) {
    const q = px(G.cpu);
    ctx.fillStyle = '#ffb300'; ctx.font = 'bold ' + Math.max(22, q.s * 8) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', q.x, q.y - 17 * q.s + Math.sin(now() * 18) * 3);
  }
}

function frame(ts) {
  resize(); // WebView表示直後の小さいサイズで固定されないよう毎回確認
  const dt = Math.min(0.05, G.lastTs ? (ts - G.lastTs) / 1000 : 0.016);
  G.lastTs = ts;
  if (G.mode !== 'pause') update(dt);
  draw();
  requestAnimationFrame(frame);
}

/* ---------- 入力 ---------- */
function pointerCourt(e) {
  const rect = canvas.getBoundingClientRect(), r = courtRect();
  return {
    x: clamp((e.clientX - rect.left - r.x) / r.w * 100, 6, 94),
    y: clamp((e.clientY - rect.top - r.y) / r.h * 100, 8, 96),
  };
}
canvas.addEventListener('pointerdown', e => { G.pointer = pointerCourt(e); canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (G.pointer) G.pointer = pointerCourt(e); });
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { G.pointer = null; });

document.querySelectorAll('#moves button').forEach(btn => {
  btn.addEventListener('click', () => dribbleMove(btn.dataset.move));
});
$('btnShoot').addEventListener('click', () => {
  if (G.possession === 'you') shoot('you'); else blockJump();
});
$('btnFake').addEventListener('click', () => {
  if (G.possession === 'you') fake(); else steal();
});
$('btnPause').addEventListener('click', () => {
  if (G.mode === 'play' || G.mode === 'shot') { G.prevMode = G.mode; G.mode = 'pause'; showMessage('一時停止', 700); }
  else if (G.mode === 'pause') { G.mode = G.prevMode || 'play'; }
  updateHud();
});
$('btnStart').addEventListener('click', () => {
  $('overlay').querySelector('h1').textContent = 'ザ・バスケ';
  $('overlay').querySelector('.sub').textContent = '1on1 バスケットボール';
  startGame();
});
document.querySelectorAll('.diff button').forEach(btn => {
  btn.addEventListener('click', () => {
    G.diff = btn.dataset.diff;
    document.querySelectorAll('.diff button').forEach(b => b.classList.toggle('sel', b === btn));
  });
});
$('btnHelp').addEventListener('click', () => { $('help').hidden = false; });
$('btnHelpClose').addEventListener('click', () => { $('help').hidden = true; });
function openExternal(url) {
  if (window.AndroidLink && AndroidLink.open) AndroidLink.open(url);
  else window.open(url, '_blank');
}
$('btnFeedback').addEventListener('click', () => openExternal('https://k3286.github.io/'));

$('btnReset').addEventListener('click', () => {
  if (G.mode === 'menu') return;
  G.score = { you: 0, cpu: 0 }; G.mode = 'play';
  $('overlay').style.display = 'none';
  resetPossession('you'); showMessage('試合開始！');
});
$('btnSound').addEventListener('click', () => {
  G.sound = !G.sound;
  $('btnSound').textContent = G.sound ? '音 ON' : '音 OFF';
  if (G.sound) beep(880, 120);
});
$('verText').textContent = 'バージョン ' + APP_VERSION;
$('verText2').textContent = 'ザ・バスケ バージョン ' + APP_VERSION;
resize();
resetPossession('you');
G.mode = 'menu';
updateHud();
requestAnimationFrame(frame);


/* ---------- 更新のお知らせ ----------
   公開中のバージョン情報ファイル（GitHub Pages の docs/version.json）を取得し、
   自分より新しい版があればバナーを出す。取得はこの確認だけに使い、
   個人情報は送らない。取得できないとき（オフライン等）は静かに何もしない。
   version.json は Play で公開されてから上げる運用（先に上げない）。 */
const UPDATE_INFO_URL = 'https://k3286.github.io/the-basketball/version.json';
const UPDATE_DISMISS_KEY = 'the-basketball-update-dismissed';

function checkForUpdate() {
  if (!window.fetch) return Promise.resolve();
  return fetch(UPDATE_INFO_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(r => r.json())
    .then(info => {
      if (!info || typeof info.versionCode !== 'number') return;
      if (info.versionCode <= APP_VERSION_CODE) return;
      let dismissed = 0;
      try { dismissed = parseInt(localStorage.getItem(UPDATE_DISMISS_KEY) || '0', 10) || 0; } catch (e) { /* ignore */ }
      if (dismissed >= info.versionCode) return;
      showUpdateBanner(info);
    })
    .catch(() => { /* 取得できないときは何もしない（ゲームは普通に始まる） */ });
}

function showUpdateBanner(info) {
  if (document.getElementById('updateBanner')) return;
  const bar = document.createElement('div');
  bar.id = 'updateBanner';
  bar.className = 'update-banner';
  const msg = document.createElement('span');
  msg.className = 'update-banner-msg';
  msg.textContent = '新しいバージョン ' + (info.versionName || '') + ' があります。更新しますか？';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'update-banner-btn';
  btn.textContent = 'Playで更新';
  btn.addEventListener('click', () => {
    if (window.AndroidUpdate && AndroidUpdate.openStorePage) AndroidUpdate.openStorePage();
    else openExternal('https://play.google.com/store/apps/details?id=jp.k3286.thebasketball');
  });
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'update-banner-close';
  close.setAttribute('aria-label', '閉じる');
  close.textContent = '×';
  close.addEventListener('click', () => {
    try { localStorage.setItem(UPDATE_DISMISS_KEY, String(info.versionCode)); } catch (e) { /* ignore */ }
    bar.remove();
  });
  bar.appendChild(msg);
  bar.appendChild(btn);
  bar.appendChild(close);
  if (document.body) document.body.insertBefore(bar, document.body.firstChild);
}
window.__update = { checkForUpdate, showUpdateBanner, UPDATE_INFO_URL, UPDATE_DISMISS_KEY };
window.addEventListener('load', () => { setTimeout(checkForUpdate, 1500); });

// レンダーテスト用フック
window.__theBasketball = {
  state: () => ({
    mode: G.mode, possession: G.possession, score: { ...G.score },
    clock: Math.round(G.clock), diff: G.diff,
    you: { x: Math.round(G.you.x), y: Math.round(G.you.y), arms: +G.you.arms.toFixed(2) },
    cpu: { x: Math.round(G.cpu.x), y: Math.round(G.cpu.y), arms: +G.cpu.arms.toFixed(2) },
    ballState: G.ball.state, version: APP_VERSION, versionCode: APP_VERSION_CODE,
    lastMove: G.lastMove, cpuFallen: now() < G.cpuFallUntil,
    youFallen: now() < G.youFallUntil, ankleBreaks: G.ankleBreaks,
    moving: !!G.moveAnim,
    court: (() => { const r = courtRect(); return { x: Math.round(r.x), w: Math.round(r.w), stageW: Math.round(W), stageH: Math.round(H), dpr: DPR, canvasW: canvas.width, canvasH: canvas.height, cssW: canvas.clientWidth, cssH: canvas.clientHeight }; })(),
  }),
  setPlayer: (x, y) => { G.you.x = x; G.you.y = y; },
  setCpu: (x, y) => { G.cpu.x = x; G.cpu.y = y; },
  setScore: (you, cpu) => { G.score = { you, cpu }; updateHud(); },
  dribble: type => dribbleMove(type),
  resetCooldowns: () => { G.moveCooldownUntil = 0; G.moveAnim = null; G.cpuFallUntil = 0; },
};
