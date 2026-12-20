'use strict';
/* ザ・バスケ — 1on1 バスケットボール
   選手をドラッグで動かし、攻撃はジャンプシュート／ダンク／フェイク、
   守備は手を広げた構えからブロック／スティール。
   得点・ミス・ブロック・スティールで攻守交代、11点先取。 */
const APP_VERSION = '1.1';
const APP_VERSION_CODE = 2;
const WIN_SCORE = 11;
const SHOT_CLOCK = 14;

const $ = id => document.getElementById(id);
const canvas = $('court'), ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;
// コート座標系: x 0..100, y 0..100（ゴールは上 y=10）
const HOOP = { x: 50, y: 11 };
const DIFF = {
  easy:   { cpuSpeed: 26, defSpeed: 30, cpuShoot: 0.42, stealResist: 0.35, blockSkill: 0.25, label: 'やさしい' },
  normal: { cpuSpeed: 34, defSpeed: 40, cpuShoot: 0.55, stealResist: 0.55, blockSkill: 0.45, label: 'ふつう' },
  hard:   { cpuSpeed: 43, defSpeed: 51, cpuShoot: 0.68, stealResist: 0.75, blockSkill: 0.65, label: 'つよい' },
};

const G = {
  mode: 'menu',           // menu | play | shot | pause | over
  diff: 'normal',
  possession: 'you',      // you | cpu
  score: { you: 0, cpu: 0 },
  clock: SHOT_CLOCK,
  you:  { x: 50, y: 62, jump: 0, jumpV: 0, arms: 0 },
  cpu:  { x: 50, y: 40, jump: 0, jumpV: 0, arms: 0 },
  ball: { x: 50, y: 58, z: 0, state: 'held', t: 0, from: null, to: null, make: false, points: 2, dunk: false, shooter: 'you' },
  pointer: null,
  fakeUntil: 0, fakeCooldownUntil: 0, stealCooldownUntil: 0, blockWindowUntil: 0,
  cpuPlan: 0, cpuDir: 1, msgTimer: 0, lastTs: 0, dribble: 0,
  moveAnim: null, moveCooldownUntil: 0, cpuFallUntil: 0, youFallUntil: 0,
  freeUntil: 0, lastMove: '', ankleBreaks: 0, cpuMoveAt: 0,
};

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function now() { return performance.now() / 1000; }

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const r = canvas.parentElement.getBoundingClientRect();
  W = r.width; H = r.height;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
window.addEventListener('resize', resize);

// コート座標 → 画面座標（縦長コートを中央に）
function courtRect() {
  const cw = Math.min(W * 0.96, H * 0.72), ch = cw / 0.72;
  return { x: (W - cw) / 2, y: (H - ch) / 2, w: cw, h: Math.min(ch, H * 0.98) };
}
function px(p) { const r = courtRect(); return { x: r.x + p.x / 100 * r.w, y: r.y + p.y / 100 * r.h, s: r.w / 100 }; }

function resetPossession(offense) {
  G.possession = offense;
  G.clock = SHOT_CLOCK;
  G.ball.state = 'held'; G.ball.z = 0;
  const off = offense === 'you' ? G.you : G.cpu;
  const def = offense === 'you' ? G.cpu : G.you;
  off.x = 50; off.y = 64; off.jump = 0; off.jumpV = 0;
  def.x = 50; def.y = 44; def.jump = 0; def.jumpV = 0;
  G.cpuPlan = now() + 2.2 + Math.random() * 2.4;
  G.moveAnim = null; G.cpuFallUntil = 0; G.youFallUntil = 0; G.freeUntil = 0;
  G.cpuMoveAt = now() + 1.2 + Math.random() * 1.6;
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

function updateHud() {
  $('scoreYou').textContent = G.score.you;
  $('scoreCpu').textContent = G.score.cpu;
  $('possession').textContent =
    G.mode === 'over' ? '試合終了' :
    G.possession === 'you' ? 'あなたの攻撃' : 'あなたの守備';
  const c = Math.max(0, Math.ceil(G.clock));
  $('clock').textContent = c;
  $('clock').classList.toggle('low', c <= 4 && G.mode === 'play');
  const offense = G.possession === 'you';
  $('btnShoot').textContent = offense ? 'シュート' : 'ブロック';
  $('btnFake').textContent = offense ? 'フェイク' : 'スティール';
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
  const dunk = dHoop < 17;
  const points = dHoop > 46 ? 3 : 2;
  const diff = DIFF[G.diff];
  let p;
  if (dunk) {
    p = 0.92 - (dDef < 13 ? 0.28 : 0);
  } else if (shooter === 'you') {
    p = 0.78 - dHoop * 0.008 - (dDef < 14 ? 0.30 : dDef < 22 ? 0.14 : 0);
    if (now() < G.fakeUntil) p += 0.22;           // フェイク成功直後
    if (now() < G.freeUntil) p += 0.25;           // アンクルブレイクでフリー
  } else {
    p = diff.cpuShoot - dHoop * 0.004 - (dDef < 14 ? 0.26 : dDef < 22 ? 0.12 : 0);
  }
  p = clamp(p, 0.08, 0.95);

  // ブロック判定（守備が近くで跳んでいる／CPUの技量）
  let blocked = false;
  if (dDef < 16) {
    if (shooter === 'cpu' && now() < G.blockWindowUntil && G.you.jump > 0.25) blocked = true;
    if (shooter === 'you' && Math.random() < diff.blockSkill * (dunk ? 0.55 : 1) && now() >= G.fakeUntil) {
      blocked = true; def.jumpV = 5.2;
    }
  }
  off.jumpV = dunk ? 6.4 : 5.0;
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
  if (b.blocked) { endPossession(other, 'ブロック！'); return; }
  if (b.make) {
    G.score[shooter] += b.points;
    updateHud();
    endPossession(other, b.dunk ? 'ダンク成功！ +' + b.points : '決まった！ +' + b.points);
  } else {
    endPossession(other, 'ミス！');
  }
}

/* ---------- 攻撃側アクション ---------- */
function fake() {
  if (G.mode !== 'play' || G.possession !== 'you') return;
  if (now() < G.fakeCooldownUntil) return;
  G.fakeCooldownUntil = now() + 2.4;
  G.you.jumpV = 2.2;
  const dDef = dist(G.you, G.cpu);
  if (dDef < 24 && Math.random() < 0.72) {
    G.cpu.jumpV = 5.4;                 // 相手が跳ばされた
    G.fakeUntil = now() + 1.1;
    showMessage('フェイク成功！', 800);
  } else {
    showMessage('フェイク', 600);
  }
}

/* ---------- ドリブルの技とアンクルブレイク ---------- */
const MOVES = {
  crossover: { label: 'クロスオーバー', side: 13, fwd: 3,  breakP: 0.30 },
  legs:      { label: 'レッグスルー',   side: 9,  fwd: 7,  breakP: 0.34 },
  behind:    { label: 'ビハインド',     side: -12, fwd: 5, breakP: 0.36 },
  spin:      { label: 'スピン',         side: 7,  fwd: 10, breakP: 0.38 },
};
function dribbleMove(type) {
  if (G.mode !== 'play' || G.possession !== 'you') return false;
  if (now() < G.moveCooldownUntil || G.moveAnim) return false;
  const mv = MOVES[type]; if (!mv) return false;
  G.moveCooldownUntil = now() + 1.15;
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
  const close = dDef > 6 && dDef < 25 && now() >= G.cpuFallUntil;
  const timing = dDef >= 11 && dDef <= 20 ? 1.35 : 0.8;   // ちょうどいい間合い
  const resist = { easy: 0.75, normal: 1, hard: 1.3 }[G.diff];
  if (close && Math.random() < mv.breakP * timing / resist) {
    G.cpuFallUntil = now() + 1.7;
    G.freeUntil = now() + 1.9;
    G.ankleBreaks++;
    G.cpu.jumpV = 2.6;
    showMessage('アンクルブレイク！', 1500);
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
  const p = { easy: 0.05, normal: 0.14, hard: 0.26 }[G.diff];
  if (d > 6 && d < 20 && Math.random() < p) {
    G.youFallUntil = now() + 1.1;
    showMessage('よろけた！', 900);
  } else {
    showMessage('CPU ' + mv.label, 600);
  }
}

function steal() {
  if (G.mode !== 'play' || G.possession !== 'cpu') return;
  if (now() < G.stealCooldownUntil) return;
  G.stealCooldownUntil = now() + 1.6;
  const d = dist(G.you, G.cpu);
  if (d < 15 && Math.random() > DIFF[G.diff].stealResist) {
    endPossession('you', 'スティール成功！');
  } else {
    showMessage(d < 15 ? 'スティール失敗' : '遠すぎる', 700);
    if (d < 15) G.cpuDir = G.cpu.x < 50 ? 1 : -1;  // かわされる
  }
}
function blockJump() {
  if (G.mode !== 'play' || G.possession !== 'cpu') return;
  if (G.you.jump <= 0.05) G.you.jumpV = 5.6;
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
      p.jump += p.jumpV * dt; p.jumpV -= 15 * dt;
      if (p.jump <= 0) { p.jump = 0; p.jumpV = 0; }
    }
    p.arms += ((p === (G.possession === 'you' ? G.cpu : G.you) ? 1 : 0.25) - p.arms) * Math.min(1, dt * 6);
  }
  G.dribble += dt * 7;

  if (G.mode === 'shot') {
    const b = G.ball;
    b.t += dt / (b.dunk ? 0.55 : 0.85);
    const t = Math.min(1, b.t);
    b.x = b.from.x + (b.to.x - b.from.x) * t;
    b.y = b.from.y + (b.to.y - b.from.y) * t;
    b.z = Math.sin(t * Math.PI) * (b.dunk ? 5 : 11);
    if (b.t >= 1) resolveShot();
    return;
  }
  if (G.mode !== 'play') return;

  G.clock -= dt;
  if (G.clock <= 0) {
    endPossession(G.possession === 'you' ? 'cpu' : 'you', '時間切れ！');
    return;
  }
  updateHud();

  // ドリブルの技のアニメーション
  if (G.moveAnim) {
    const a = G.moveAnim;
    a.t += dt / 0.38;
    const t = Math.min(1, a.t), e = 1 - (1 - t) * (1 - t);
    const p = a.who === 'you' ? G.you : G.cpu;
    p.x = a.from.x + (a.to.x - a.from.x) * e;
    p.y = a.from.y + (a.to.y - a.from.y) * e;
    if (a.t >= 1) G.moveAnim = null;
  }
  // あなたの移動（ドラッグ先へ。転んでいるときは動けない）
  if (G.pointer && now() >= G.youFallUntil && !(G.moveAnim && G.moveAnim.who === 'you')) {
    moveToward(G.you, G.pointer.x, G.pointer.y, 62, dt);
  }

  const diff = DIFF[G.diff];
  if (G.possession === 'you') {
    // CPU守備: あなたとゴールの間に入り、手を広げて付く
    const tx = G.you.x + (HOOP.x - G.you.x) * 0.28;
    const ty = G.you.y + (HOOP.y - G.you.y) * 0.30;
    if (G.cpu.jump <= 0.05 && now() >= G.cpuFallUntil) moveToward(G.cpu, tx, ty, diff.defSpeed, dt);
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
    const open = dist(G.cpu, G.you) > 20 || now() < G.youFallUntil;
    if ((now() > G.cpuPlan && (open || dHoop < 26)) || dHoop < 15 || G.clock < 2.5) {
      shoot('cpu');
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
  ctx.fillStyle = '#0a1a4a'; ctx.fillRect(0, 0, W, H);
  // 木目フロア
  ctx.save();
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 18); ctx.clip();
  ctx.fillStyle = '#d9a86c'; ctx.fillRect(r.x, r.y, r.w, r.h);
  const plank = r.h / 22;
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(160,105,50,.16)' : 'rgba(255,225,170,.14)';
    ctx.fillRect(r.x, r.y + i * plank, r.w, plank);
    ctx.fillStyle = 'rgba(120,75,35,.5)';
    ctx.fillRect(r.x, r.y + i * plank, r.w, 1.5);
  }
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, r.w * 0.008);
  const X = v => r.x + v / 100 * r.w, Y = v => r.y + v / 100 * r.h;
  ctx.strokeRect(X(3), Y(2), r.w * 0.94, r.h * 0.96);
  // ペイントエリアとフリースローサークル
  ctx.strokeRect(X(34), Y(2), r.w * 0.32, r.h * 0.30);
  ctx.beginPath(); ctx.arc(X(50), Y(32), r.w * 0.16, 0, Math.PI * 2); ctx.stroke();
  // 3ポイントライン
  ctx.beginPath();
  ctx.moveTo(X(8), Y(2)); ctx.lineTo(X(8), Y(24));
  ctx.arc(X(50), Y(11), r.w * 0.44, Math.PI * 0.82, Math.PI * 0.18, true);
  ctx.lineTo(X(92), Y(2)); ctx.stroke();
  // ハーフラインとセンターサークル
  ctx.beginPath(); ctx.moveTo(X(3), Y(98)); ctx.lineTo(X(97), Y(98)); ctx.stroke();
  ctx.beginPath(); ctx.arc(X(50), Y(98), r.w * 0.15, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // バックボードとリング
  const hoop = px(HOOP), s = hoop.s;
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  ctx.fillRect(hoop.x - 7 * s, hoop.y - 5.2 * s, 14 * s, 1.6 * s);
  ctx.strokeStyle = '#e65100'; ctx.lineWidth = Math.max(2.5, s * 0.7);
  ctx.beginPath(); ctx.ellipse(hoop.x, hoop.y, 3.4 * s, 1.7 * s, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1.2, s * 0.35);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(hoop.x + i * 1.5 * s, hoop.y + 1.2 * s);
    ctx.lineTo(hoop.x + i * 0.8 * s, hoop.y + 5.4 * s);
    ctx.stroke();
  }
}

function drawPlayer(p, color, dark, label, fallen, spinning) {
  const q = px(p), s = q.s;
  const lift = p.jump * 3.2 * s;
  // 影
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(q.x, q.y + 5.4 * s, 5.2 * s, 2 * s, 0, 0, Math.PI * 2); ctx.fill();
  const cy = q.y - lift;
  ctx.save();
  if (fallen) { ctx.translate(q.x, q.y + 3 * s); ctx.rotate(1.25); ctx.translate(-q.x, -(q.y + 3 * s)); }
  if (spinning) { ctx.translate(q.x, cy); ctx.scale(Math.cos(now() * 16), 1); ctx.translate(-q.x, -cy); }
  // 手（守備は大きく広げる）
  const spread = (4.5 + p.arms * 6.5) * s, handY = cy - p.arms * 3.4 * s;
  ctx.strokeStyle = dark; ctx.lineWidth = Math.max(3, s * 1.5); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(q.x - 3 * s, cy); ctx.lineTo(q.x - spread, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(q.x + 3 * s, cy); ctx.lineTo(q.x + spread, handY); ctx.stroke();
  // 体
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(q.x, cy, 5.4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, s * 0.7); ctx.stroke();
  // 頭
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(q.x, cy - 1.2 * s, 2.7 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(q.x, cy - 2.1 * s, 2.7 * s, Math.PI, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.max(11, s * 3.4) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(fallen ? label + ' 💫' : label, q.x, q.y + 10.5 * s);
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
  drawCourt();
  const spinWho = G.moveAnim && G.moveAnim.type === 'spin' ? G.moveAnim.who : '';
  drawPlayer(G.cpu, '#e53935', '#8e1414', 'CPU', now() < G.cpuFallUntil, spinWho === 'cpu');
  drawPlayer(G.you, '#1e88e5', '#0d47a1', 'あなた', now() < G.youFallUntil, spinWho === 'you');
  drawBall();
}

function frame(ts) {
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
$('btnFeedback').addEventListener('click', () => {
  const url = 'https://k3286.github.io/';
  if (window.AndroidLink && AndroidLink.open) AndroidLink.open(url);
  else window.open(url, '_blank');
});

$('verText').textContent = 'バージョン ' + APP_VERSION;
$('verText2').textContent = 'ザ・バスケ バージョン ' + APP_VERSION;
resize();
resetPossession('you');
G.mode = 'menu';
updateHud();
requestAnimationFrame(frame);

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
  }),
  setPlayer: (x, y) => { G.you.x = x; G.you.y = y; },
  setCpu: (x, y) => { G.cpu.x = x; G.cpu.y = y; },
  setScore: (you, cpu) => { G.score = { you, cpu }; updateHud(); },
  dribble: type => dribbleMove(type),
  resetCooldowns: () => { G.moveCooldownUntil = 0; G.moveAnim = null; G.cpuFallUntil = 0; },
};
