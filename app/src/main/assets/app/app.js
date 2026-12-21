'use strict';
/* ザ・バスケ — 1on1 バスケットボール
   Web試作版（バスケ1on1試作）のロジック・描画・操作感をそのまま移植。
   論理コート 420x600、ジョイスティック式ドラッグ、check/dead の攻守交代、
   パーティクル・ポーズ描画まで試作と同じ。Android版の追加は
   遊び方・設定／フィードバック／更新のお知らせ／広告表示判定。 */
const APP_VERSION = '2.3';
const APP_VERSION_CODE = 14;


var cv=document.getElementById('court'), ctx=cv.getContext('2d');
var stage=document.getElementById('stage');
var W=420,H=600;                       // logical court size
var RIM={x:210,y:112};
var COURT={x:22,y:30,w:376,h:544};
var CLOCK=14;
/* 点数設定（v2.1）: 先取点数を5/7/11点から選択（初期値11、保存して次回も覚える）。
   GOALは「今の試合の先取点数」。1人プレイとホストは自分の設定、
   Bluetooth対戦のゲストは部屋を出した人（ホスト）の設定を使う
   （ゲスト自身の設定は上書きしない）。 */
var GOAL_OPTIONS=[5,7,11];
var GOAL_KEY='the-basketball-goal';
function validGoal(v){ v=parseInt(v,10); return GOAL_OPTIONS.indexOf(v)>=0?v:null; }
var goalSetting=11;
try{ goalSetting=validGoal(localStorage.getItem(GOAL_KEY))||11; }catch(e){ /* 保存できない環境では初期値 */ }
var GOAL=goalSetting;
function syncGoalUI(){
  var t=document.getElementById('targetText');
  if(t) t.textContent=GOAL+'点先取';
  var bt=document.getElementById('btGoalText');
  if(bt) bt.textContent='オフェンス1人・ディフェンス最大2人／'+GOAL+'点先取'+
    (MP.active&&MP.role==='guest'?'（ホストの設定）':'');
  document.querySelectorAll('.goal button').forEach(function(b){
    var sel=parseInt(b.getAttribute('data-goal'),10)===goalSetting;
    b.setAttribute('aria-pressed',sel?'true':'false');
    b.classList.toggle('sel',sel);
  });
}
function setGoalSetting(v){
  var g=validGoal(v); if(!g) return;
  goalSetting=g;
  try{ localStorage.setItem(GOAL_KEY,String(g)); }catch(e){ /* ignore */ }
  if(!MP.active||MP.role==='host') GOAL=g;
  syncGoalUI();
}
function applyHostGoal(v){
  var g=validGoal(v); if(!g) return;
  GOAL=g; syncGoalUI();
}
/* 得点ルール（v2.2）: 5点先取のときだけ通常1点・ダンクと
   3ポイントラインの外からのシュート（スリー）が2点。
   7点・11点先取は通常2点・スリー3点・ダンク2点の従来どおり。
   Bluetooth対戦でもGOAL（ホスト設定）で判定するので同じルールになる。 */
function scoreRule(){ return GOAL===5?{normal:1,three:2,dunk:2}:{normal:2,three:3,dunk:2}; }
function isThreeRange(p){ return distXY(p.x,p.y,RIM)>238; }
function shotPoints(p){ var r=scoreRule(); return isThreeRange(p)?r.three:r.normal; }
function dunkPoints(){ return scoreRule().dunk; }
/* シュートボタンの補足表示（今の位置で入れたら何点か） */
function shotNote(p){ return shotPoints(p)+'ポイント'; }

var DIFF={
  easy:  {cpuSpeed:150, defSpeed:168, block:0.45, steal:0.30, shot:0.82, react:0.30, label:'やさしい'},
  normal:{cpuSpeed:182, defSpeed:198, block:0.68, steal:0.50, shot:1.00, react:0.20, label:'ふつう'},
  hard:  {cpuSpeed:212, defSpeed:228, block:0.88, steal:0.68, shot:1.14, react:0.12, label:'つよい'}
};
var diffKey='normal';

function mkPlayer(color,dark,num){
  return {x:210,y:430,vx:0,vy:0,z:0,vz:0,face:1,run:0,pose:'dribble',poseT:0,
          color:color,dark:dark,num:num,stumble:0,cool:0,lunge:0,skin:'#f2c79b',hair:'#26221f',
          fallen:0,moveT:0,moveDur:0,moveType:null,moveCool:0,dashVx:0,dashVy:0,dashCurve:0,chain:0,chainT:0};
}
var you=mkPlayer('#2f7bff','#1750b8','7');
var cpu=mkPlayer('#ff4757','#b81f30','4'); cpu.hair='#101010';
var ball={x:210,y:430,z:0,state:'dribble',t:0,dur:1,fx:0,fy:0,tx:0,ty:0,make:false,pts:2,three:false,shooter:null,blocked:false,spin:0};
var G=null;
function newGame(){
  return {mode:'menu', poss:'you', score:{you:0,cpu:0}, clock:CLOCK, timer:0,
          paused:false, shake:0, net:0, rimShake:0, msg:'', msgT:0, big:'', bigT:0,
          stats:{block:0,steal:0,dunk:0,shot:0,made:0,ankle:0},
          cpuPlan:null, cpuPlanT:0, cpuWindup:0, cpuStealT:2.2, cpuMoveT:3.0, idleT:0,
          shotPhase:0, pendingBlock:0, winner:null, started:false};
}
G=newGame();
var MP={active:false}; /* Bluetooth対戦の状態（詳細は末尾） */

var particles=[];
var lastMove='';
function moveKey(t){ return t==='crossover'?'cross':t; }
function burst(x,y,n,colors,pow){
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2, s=(0.3+Math.random()*0.7)*(pow||160);
    particles.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-70,life:0.7+Math.random()*0.6,t:0,
      c:colors[(Math.random()*colors.length)|0],r:2.5+Math.random()*3.5});
  }
}

/* ---------- audio ---------- */
var AC=null, soundOn=true;
function audio(){
  if(!soundOn) return null;
  if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } }
  if(AC.state==='suspended') AC.resume();
  return AC;
}
function tone(f0,f1,dur,type,vol){
  var ac=audio(); if(!ac) return;
  var o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime;
  o.type=type||'sine'; o.frequency.setValueAtTime(f0,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
  g.gain.setValueAtTime(vol||0.12,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t+dur+0.02);
}
function noise(dur,vol,freq){
  var ac=audio(); if(!ac) return;
  var n=Math.floor(ac.sampleRate*dur), buf=ac.createBuffer(1,n,ac.sampleRate), d=buf.getChannelData(0);
  for(var i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
  var src=ac.createBufferSource(); src.buffer=buf;
  var f=ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq||1200;
  var g=ac.createGain(); g.gain.value=vol||0.15;
  src.connect(f); f.connect(g); g.connect(ac.destination); src.start();
}
var SFX={
  bounce:function(){ tone(150,70,0.09,'sine',0.05); },
  shoot:function(){ noise(0.18,0.05,2400); },
  swish:function(){ noise(0.32,0.22,1600); tone(660,990,0.22,'triangle',0.07); },
  rim:function(){ tone(420,380,0.28,'square',0.045); tone(1240,1100,0.18,'sine',0.05); },
  dunk:function(){ tone(180,45,0.35,'sine',0.30); noise(0.25,0.18,500); },
  block:function(){ tone(300,90,0.16,'square',0.10); noise(0.14,0.16,900); },
  steal:function(){ noise(0.12,0.16,3000); tone(880,1320,0.14,'triangle',0.08); },
  whistle:function(){ tone(2300,2300,0.32,'square',0.05); },
  buzzer:function(){ tone(180,180,0.7,'square',0.10); },
  squeak:function(){ tone(2100,1500,0.09,'sine',0.045); noise(0.07,0.05,4200); },
  fall:function(){ tone(140,45,0.28,'sine',0.26); noise(0.2,0.16,420); },
  cheer:function(){ noise(0.75,0.13,950); tone(523,784,0.4,'triangle',0.06); setTimeout(function(){tone(659,988,0.4,'triangle',0.06);},130); }
};

/* ---------- BGM（v1.9） ----------
   通常はファンク、どちらかが先取まであと1点（リーチ）で運命風オーケストラ、
   両者リーチで合唱＋激しいドラム。切り替えはクロスフェード。
   開始画面では鳴らさず、試合中だけ。音OFF・一時停止・試合終了で止まる。
   Bluetooth対戦でも各端末が自分のスコア表示から判定して鳴らす（同期不要）。 */
var BGM_TRACKS=[
  {src:'bgm/bgm-normal.mp3', vol:0.30},  // 通常
  {src:'bgm/bgm-reach.mp3',  vol:0.34},  // リーチ（先取まであと1点）
  {src:'bgm/bgm-final.mp3',  vol:0.38}   // 両者リーチ
];
var bgm={els:[], current:-1, desired:-1};
function bgmLevelForScores(scores){
  var reach=0;
  for(var i=0;i<scores.length;i++){
    if(scores[i]>=GOAL) return -1;  // 決着後は鳴らさない
    if(scores[i]>=GOAL-1) reach++;
  }
  return reach>=2?2:(reach===1?1:0);
}
function bgmDesiredLevel(){
  if(!soundOn) return -1;
  if(MP.active){
    if(!MP.started||MP.paused||MP.mode==='lobby'||MP.mode==='over') return -1;
    return bgmLevelForScores(MP.scores.slice(0,MP.count||MP.scores.length));
  }
  if(!G.started||G.paused||G.mode==='menu'||G.mode==='over') return -1;
  return bgmLevelForScores([G.score.you,G.score.cpu]);
}
function bgmEnsure(){
  if(bgm.els.length) return bgm.els;
  bgm.els=BGM_TRACKS.map(function(t){
    var a=new Audio(t.src);
    a.loop=true; a.preload='auto'; a.volume=0;
    return a;
  });
  return bgm.els;
}
function bgmFade(el,target,ms,done){
  if(el._bgmFade) clearInterval(el._bgmFade);
  var from=el.volume, t0=performance.now();
  el._bgmFade=setInterval(function(){
    var k=ms>0?Math.min(1,(performance.now()-t0)/ms):1;
    el.volume=clamp(from+(target-from)*k,0,1);
    if(k>=1){
      clearInterval(el._bgmFade); el._bgmFade=0;
      if(done) done();
    }
  },40);
}
function bgmPlay(el,target,ms){
  var p;
  try{ p=el.play(); }catch(e){ p=null; }
  if(p&&p.catch) p.catch(function(){ /* 自動再生不可なら次の操作で再試行 */ });
  bgmFade(el,target,ms);
}
function bgmRefresh(){
  var desired=bgmDesiredLevel();
  var els=bgmEnsure();
  if(desired<0){
    // 音OFFは即めに、終了・一時停止は少しフェードして止める（位置は保持）
    els.forEach(function(el){
      if(!el.paused) bgmFade(el,0,soundOn?500:150,function(){ el.pause(); });
    });
    bgm.desired=-1;
    return;
  }
  bgm.desired=desired;
  var el=els[desired], target=BGM_TRACKS[desired].vol;
  if(bgm.current!==desired){
    els.forEach(function(other,i){
      if(i!==desired&&!other.paused)
        bgmFade(other,0,900,function(){ other.pause(); other.currentTime=0; });
    });
    bgm.current=desired;
    el.volume=0;
    bgmPlay(el,target,900);
  }else if(el.paused){
    bgmPlay(el,target,500);
  }else if(!el._bgmFade&&Math.abs(el.volume-target)>0.01){
    bgmFade(el,target,400);
  }
}
document.addEventListener('visibilitychange',function(){
  if(document.hidden){
    bgm.els.forEach(function(el){ if(!el.paused){ el.pause(); } });
  }else bgmRefresh();
});
window.__bgm={
  levelForScores:bgmLevelForScores,
  refresh:bgmRefresh,
  state:function(){
    return {desired:bgm.desired,current:bgm.current,soundOn:soundOn,
      tracks:bgm.els.map(function(el){ return {paused:el.paused,
        volume:Math.round(el.volume*100)/100,src:el.getAttribute('src')}; })};
  }
};

/* ---------- helpers ---------- */
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function dist(a,b){ var dx=a.x-b.x, dy=a.y-b.y; return Math.sqrt(dx*dx+dy*dy); }
function distXY(x,y,b){ var dx=x-b.x, dy=y-b.y; return Math.sqrt(dx*dx+dy*dy); }
function off(){ return G.poss==='you'?you:cpu; }
function def(){ return G.poss==='you'?cpu:you; }
function isDunkRange(p){ return distXY(p.x,p.y,RIM)<118; }

var bannerEl=document.getElementById('message'), bannerTimer=0;
function banner(text,ms){
  bannerEl.textContent=text; bannerEl.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer=setTimeout(function(){ bannerEl.classList.remove('show'); }, ms||1300);
}
function bigText(t){ G.big=t; G.bigT=1.05; bannerEl.textContent=t; }

/* ---------- flow ---------- */
function resetPositions(){
  var o=off(), d=def();
  o.x=210; o.y=438; o.vx=o.vy=0; o.z=0; o.vz=0; o.pose='dribble'; o.stumble=0; o.lunge=0;
  d.x=210; d.y=352; d.vx=d.vy=0; d.z=0; d.vz=0; d.pose='defense'; d.stumble=0; d.lunge=0;
  [o,d].forEach(function(p){ p.fallen=0; p.moveT=0; p.moveType=null; p.moveCool=0; p.chain=0; p.chainT=0; });
  you.face=1; cpu.face=-1;
  ball.state='dribble'; ball.shooter=null; ball.blocked=false;
  G.clock=CLOCK; G.cpuWindup=0; G.cpuPlan=null; G.cpuPlanT=0; G.cpuStealT=2.4; G.cpuMoveT=3.0; G.idleT=0;
  updateBallDribble(0);
}
function startPossession(poss,reason){
  G.poss=poss;
  resetPositions();
  G.mode='check'; G.timer=0.95;
  if(reason) banner(reason,1150);
  syncHUD();
}
function swapPossession(reason){
  var next=(G.poss==='you')?'cpu':'you';
  startPossession(next, reason || (next==='you'?'あなたのオフェンス':'CPUのオフェンス'));
}
function checkWin(){
  if(G.score.you>=GOAL||G.score.cpu>=GOAL){
    G.mode='over'; G.winner=G.score.you>=GOAL?'you':'cpu';
    bgmRefresh();
    SFX.buzzer();
    document.getElementById('overTitle').textContent = G.winner==='you'?'勝利！':'敗北…';
    document.getElementById('overText').innerHTML =
      'あなた <b>'+G.score.you+'</b> − <b>'+G.score.cpu+'</b> CPU<br>'+
      'ダンク '+G.stats.dunk+'回 ・ アンクルブレイク '+G.stats.ankle+'回<br>ブロック '+G.stats.block+'回 ・ スティール '+G.stats.steal+'回';
    document.getElementById('over').hidden=false;
    adRefresh();
    if(G.winner==='you') burst(210,240,90,['#ffb020','#2f7bff','#ffffff','#ff4757'],260);
    return true;
  }
  return false;
}
function endPossession(reason,delay){
  G.mode='dead'; G.timer=delay||1.05; G.nextReason=reason;
}
function scorePoints(shooterIsYou,pts,isDunk){
  if(shooterIsYou){ G.score.you+=pts; G.stats.made++; } else G.score.cpu+=pts;
  G.net=1; G.rimShake=1;
  burst(RIM.x,RIM.y, isDunk?46:30, ['#ffb020','#ffffff','#ff8a3d'], isDunk?230:170);
  syncHUD();
}

/* ---------- shooting ---------- */
function jump(p,power){ if(p.z<=0){ p.vz=power||430; } }
function startShot(shooterIsYou){
  var o=off(), d=def();
  o.moveT=0; o.moveType=null;
  var dunk=isDunkRange(o) && dist(o,d)>34;
  ball.shooter=shooterIsYou?'you':'cpu';
  ball.pts=shotPoints(o); ball.three=isThreeRange(o);
  ball.blocked=false;
  G.shotPhase=0;
  if(dunk){
    G.mode='dunk'; G.timer=0.62;
    o.pose='dunk'; o.poseT=0.62;
    ball.state='held';
    G.dunkFrom={x:o.x,y:o.y};
    if(shooterIsYou) G.stats.dunk++;
    bigText('DUNK!');
  }else{
    G.mode='shot'; G.timer=0;
    o.pose='shoot'; o.poseT=0.55;
    jump(o,400);
    ball.state='held';
    ball.x=o.x+o.face*8; ball.y=o.y-52; ball.z=58;
    // make probability
    var dd=distXY(o.x,o.y,RIM);
    var p = dd<120?0.80 : dd<190?0.66 : dd<=238?0.56 : 0.44;
    var contest=dist(o,d);
    if(d.fallen>0) p+=0.20;                       // wide open after an ankle break
    else if(contest<95) p-=(95-contest)/95*0.30;
    if(o.stumble>0) p-=0.15;
    if(!shooterIsYou) p*=DIFF[diffKey].shot;
    else G.stats.shot++;
    ball.make=Math.random()<clamp(p,0.06,0.93);
    ball.fx=o.x+o.face*10; ball.fy=o.y-58;
    if(ball.make){ ball.tx=RIM.x; ball.ty=RIM.y; }
    else{
      var a=Math.random()*Math.PI*2;
      ball.tx=RIM.x+Math.cos(a)*17; ball.ty=RIM.y+Math.sin(a)*10-4;
    }
    ball.dur=clamp(0.55+dd/520,0.62,1.05);
    G.pendingBlock=0.34; // check moment after release
    // CPU defender reaction
    if(shooterIsYou && dist(o,d)<110){
      G.cpuBlockAt=DIFF[diffKey].react+Math.random()*0.10;
    }else G.cpuBlockAt=-1;
    SFX.shoot();
  }
  syncHUD();
}
function releaseBall(){
  ball.state='flight'; ball.t=0;
  ball.x=ball.fx; ball.y=ball.fy; ball.z=64;
}
function tryBlockCheck(){
  // called once shortly after release
  var d=def(), o=off();
  if(ball.blocked||ball.state!=='flight') return;
  if(d.fallen<=0 && d.z>16 && dist(d,o)<78){
    var chance=clamp(1.0-dist(d,o)/78,0.08,0.9);
    if(G.poss==='you') chance*=DIFF[diffKey].block+0.25; // cpu blocking you
    else chance*=1.6; // your well-timed block
    if(Math.random()<chance){
      ball.blocked=true; ball.state='loose'; ball.t=0;
      ball.fx=ball.x; ball.fy=ball.y;
      var dir=(ball.x<210?-1:1);
      ball.tx=clamp(ball.x+dir*(90+Math.random()*70),40,380);
      ball.ty=clamp(ball.y+70+Math.random()*60,60,540);
      d.pose='block'; d.poseT=0.5;
      G.shake=Math.max(G.shake,5);
      SFX.block();
      if(G.poss==='cpu'){ G.stats.block++; bigText('BLOCK!'); }
      else bigText('ブロックされた！');
      burst(ball.x,ball.y-30,16,['#ffffff','#9fd0ff'],150);
      endPossession(G.poss==='you'?'ブロック！ CPUのオフェンス':'ブロック成功！ あなたのオフェンス',1.15);
    }
  }
}
function finishShot(){
  var shooterIsYou=(ball.shooter==='you');
  if(ball.make){
    scorePoints(shooterIsYou,ball.pts,false);
    SFX.swish();
    bigText(ball.three?ball.pts+'ポイント！':'ナイスシュート！');
    ball.state='loose'; ball.t=0; ball.fx=RIM.x; ball.fy=RIM.y+6;
    ball.tx=RIM.x+(Math.random()*40-20); ball.ty=RIM.y+66;
    if(checkWin()) return;
    endPossession(shooterIsYou?'得点！ 交代してCPUのオフェンス':'得点された… あなたのオフェンス',1.15);
  }else{
    SFX.rim(); G.rimShake=1;
    bigText('はずれた！');
    ball.state='loose'; ball.t=0; ball.fx=ball.tx; ball.fy=ball.ty;
    ball.tx=clamp(ball.tx+(Math.random()*170-85),45,375);
    ball.ty=clamp(ball.ty+90+Math.random()*90,80,545);
    endPossession(shooterIsYou?'ミス… CPUのオフェンス':'ミス！ あなたのオフェンス',1.15);
  }
}
function finishDunk(){
  var shooterIsYou=(ball.shooter==='you');
  var d=def(), o=off();
  // block chance at the rim
  var blockChance=0;
  if(d.fallen<=0 && d.z>20 && dist(d,o)<72) blockChance=clamp(0.85-dist(d,o)/90,0.1,0.7);
  if(shooterIsYou) blockChance*=DIFF[diffKey].block;
  if(Math.random()<blockChance){
    ball.blocked=true; ball.state='loose'; ball.t=0;
    ball.fx=RIM.x; ball.fy=RIM.y;
    ball.tx=clamp(RIM.x+(Math.random()<0.5?-130:130),45,375); ball.ty=RIM.y+150;
    d.pose='block'; d.poseT=0.5;
    SFX.block(); G.shake=6;
    if(!shooterIsYou){ G.stats.block++; bigText('BLOCK!'); } else bigText('ブロックされた！');
    endPossession(shooterIsYou?'ブロック！ CPUのオフェンス':'ブロック成功！ あなたのオフェンス',1.2);
    return;
  }
  o.x=RIM.x+(o.x<RIM.x?-16:16); o.y=RIM.y+34;
  scorePoints(shooterIsYou,dunkPoints(),true);
  SFX.dunk(); G.shake=8;
  ball.state='loose'; ball.t=0; ball.fx=RIM.x; ball.fy=RIM.y+8;
  ball.tx=RIM.x+(Math.random()*50-25); ball.ty=RIM.y+78;
  if(checkWin()) return;
  endPossession(shooterIsYou?'ダンク決まった！ CPUのオフェンス':'ダンクされた… あなたのオフェンス',1.25);
}

/* ---------- steal / fake / block inputs ---------- */
function attemptSteal(byYou){
  var d=def(), o=off();
  if(d.cool>0||d.stumble>0||d.fallen>0) return;
  d.cool=0.95; d.pose='steal'; d.poseT=0.38; d.lunge=0.28;
  var dd=dist(d,o);
  var chance=0;
  if(dd<80) chance=clamp(1.05-dd/82,0.08,0.82);
  if(o.moveT>0) chance*=(o.moveType==='legs'||o.moveType==='behind')?0.30:0.55; // ball protected mid-move
  if(byYou){ chance*=0.95; }
  else chance*=DIFF[diffKey].steal+0.25;
  if(G.cpuWindup>0 && byYou) chance+=0.18; // stealing during windup
  if(Math.random()<chance){
    SFX.steal();
    if(byYou){ G.stats.steal++; bigText('STEAL!'); }
    else bigText('取られた！');
    burst(o.x,o.y-20,14,['#ffffff','#ffb020'],130);
    G.cpuWindup=0;
    endPossession(byYou?'スティール成功！ あなたのオフェンス':'スティールされた… CPUのオフェンス',1.0);
  }else{
    d.stumble=0.55; // beaten by the dribble
    if(byYou) banner('かわされた！',700);
  }
}
function pumpFake(){
  var o=you;
  if(o.cool>0||G.mode!=='play'||G.poss!=='you') return;
  o.cool=0.8; o.pose='fake'; o.poseT=0.42;
  var d=cpu;
  if(d.fallen<=0 && dist(o,d)<105 && Math.random()<0.72){
    jump(d,430); d.pose='block'; d.poseT=0.55;
    banner('フェイクに跳んだ！',800);
  }
}
function userBlockJump(){
  if(you.z>0||you.stumble>0||you.fallen>0) return;
  jump(you,460); you.pose='block'; you.poseT=0.55;
  noise(0.1,0.04,1800);
}

/* ---------- dribble moves & ankle break ---------- */
var MOVES={
  cross: {label:'クロスオーバー',       speed:445, dur:0.30, ankle:0.34, cool:0.95},
  legs:  {label:'レッグスルー',         speed:400, dur:0.32, ankle:0.27, cool:0.95},
  behind:{label:'ビハインド・ザ・バック',speed:375, dur:0.32, ankle:0.20, cool:0.95},
  spin:  {label:'スピンムーブ',         speed:425, dur:0.38, ankle:0.26, cool:1.05}
};
function ankleBreak(d,attackerIsYou){
  d.fallen=attackerIsYou?1.5:1.15;
  d.pose='fallen'; d.poseT=d.fallen; d.vx=0; d.vy=0; d.lunge=0; d.stumble=0;
  G.shake=Math.max(G.shake,7);
  SFX.fall(); SFX.cheer();
  burst(d.x,d.y+10,24,['#ffffff','#ffb020','#ffd76a'],180);
  if(attackerIsYou){
    G.stats.ankle++;
    bigText('ANKLE BREAK!');
    banner('アンクルブレイク！今がチャンス',1500);
  }else{
    bigText('転ばされた！');
    banner('アンクルブレイクされた…',1300);
  }
  syncHUD();
}
function doDribbleMove(isYou,type){
  if(MP.active){ if(isYou) mpLocalAction('move:'+type); return true; }
  if(!G.started||G.paused||G.mode!=='play') return false;
  if(G.poss!==(isYou?'you':'cpu')) return false;
  var o=isYou?you:cpu, d=isYou?cpu:you, M=MOVES[type];
  if(!M||o.fallen>0||o.moveCool>0||o.z>0) return false;
  // direction: stick input if any, otherwise a sensible default per move
  var iv=isYou?inputVector():{x:0,y:0,mag:0};
  var rx=RIM.x-o.x, ry=RIM.y-o.y, rm=Math.sqrt(rx*rx+ry*ry)||1;
  var dx,dy;
  if(iv.mag>0.1){ dx=iv.x; dy=iv.y; }
  else if(type==='cross'){ dx=-o.face; dy=-0.30; }
  else if(type==='behind'){ dx=o.face*0.85; dy=0.55; }        // step back-side to make space
  else { dx=rx/rm; dy=ry/rm; }                                  // legs / spin: attack the rim
  if(type==='cross'&&Math.abs(dx)<0.55){ dx=(dx<0?-1:1)*0.85; } // crossover must cut sideways
  var dm=Math.sqrt(dx*dx+dy*dy)||1; dx/=dm; dy/=dm;
  o.dashVx=dx*M.speed; o.dashVy=dy*M.speed;
  o.dashCurve=(type==='spin')?((o.x<210?-1:1)*2.4):0;           // spin arcs around the defender
  o.moveT=o.moveDur=M.dur; o.moveType=type; o.moveCool=M.cool;
  if(isYou) lastMove=type;
  o.pose='move'; o.poseT=M.dur;
  if(type==='cross'||type==='behind') o.face=dx>=0?1:-1;         // ball changes hands
  SFX.squeak();
  burst(o.x,o.y+24,8,['rgba(255,255,255,0.9)'],90);
  // spam guard: chaining moves back-to-back makes the break rarer
  if(o.chainT>0) o.chain++; else o.chain=0;
  o.chainT=2.4;
  // does the defender's ankle survive?
  var dd=dist(o,d), broke=false, shook=false;
  if(dd<104&&d.fallen<=0&&d.z<=0){
    var chance=M.ankle+(104-dd)/104*0.18;
    if(d.lunge>0) chance+=0.34;                                  // lunging at the ball: fatal
    var ds=Math.sqrt(d.vx*d.vx+d.vy*d.vy);
    if(ds>60){
      var dot=(d.vx*dx+d.vy*dy)/ds;
      if(dot<-0.35) chance+=0.20;                                // weight going the wrong way
      else if(dot>0.6) chance-=0.10;
    }
    if(isYou) chance*=(diffKey==='easy'?1.3:diffKey==='hard'?0.8:1.05);
    else chance*=(diffKey==='easy'?0.38:diffKey==='hard'?0.8:0.58);
    chance*=Math.pow(0.6,Math.min(o.chain,3));
    if(Math.random()<clamp(chance,0,0.88)){ ankleBreak(d,isYou); broke=true; }
    else if(dd<80&&Math.random()<0.45){ d.stumble=Math.max(d.stumble,0.38); shook=true; }
  }
  if(!broke){
    if(shook&&isYou) banner('かわした！',650);
    else banner((isYou?'':'CPUの')+M.label+'！',650);
  }
  refreshButtons(true);
  return true;
}
function applyDash(p,dt){
  if(p.dashCurve){
    var a=p.dashCurve*dt, cs=Math.cos(a), sn=Math.sin(a);
    var nvx=p.dashVx*cs-p.dashVy*sn;
    p.dashVy=p.dashVx*sn+p.dashVy*cs; p.dashVx=nvx;
  }
  var decay=0.72+0.28*clamp(p.moveT/Math.max(p.moveDur,0.01),0,1);
  p.vx=p.dashVx*decay; p.vy=p.dashVy*decay;
  p.x+=p.vx*dt; p.y+=p.vy*dt;
  if(Math.abs(p.vx)>14) p.face=p.vx>0?1:-1;
  if(Math.random()<0.75)
    particles.push({x:p.x-p.vx*0.05,y:p.y+16+Math.random()*16,vx:-p.vx*0.35,vy:24,
      life:0.3,t:0,c:'rgba(255,255,255,0.85)',r:2});
}

/* ---------- input ---------- */
var keys={}, joy=null;
window.addEventListener('keydown',function(e){
  keys[e.key.toLowerCase()]=true;
  if(e.key===' '){ e.preventDefault(); mainAction(); }
  if(e.key.toLowerCase()==='shift'||e.key.toLowerCase()==='x') subAction();
  var moveKeys={'1':'cross','2':'legs','3':'behind','4':'spin'};
  if(moveKeys[e.key]){ audio(); doDribbleMove(true,moveKeys[e.key]); }
});
window.addEventListener('keyup',function(e){ keys[e.key.toLowerCase()]=false; });

function canvasPos(e){
  var r=cv.getBoundingClientRect();
  var sx=(e.clientX-r.left), sy=(e.clientY-r.top);
  var s=Math.min(r.width/W,r.height/H);
  var ox=(r.width-W*s)/2, oy=(r.height-H*s)/2;
  return {x:(sx-ox)/s, y:(sy-oy)/s, sx:sx, sy:sy};
}
cv.addEventListener('pointerdown',function(e){
  audio();
  var p=canvasPos(e);
  joy={id:e.pointerId,ox:p.x,oy:p.y,x:p.x,y:p.y};
  cv.setPointerCapture(e.pointerId);
  e.preventDefault();
});
cv.addEventListener('pointermove',function(e){
  if(joy&&e.pointerId===joy.id){ var p=canvasPos(e); joy.x=p.x; joy.y=p.y; }
});
function joyEnd(e){ if(joy&&e.pointerId===joy.id) joy=null; }
cv.addEventListener('pointerup',joyEnd);
cv.addEventListener('pointercancel',joyEnd);

function inputVector(){
  var x=0,y=0;
  if(keys['arrowleft']||keys['a'])x-=1;
  if(keys['arrowright']||keys['d'])x+=1;
  if(keys['arrowup']||keys['w'])y-=1;
  if(keys['arrowdown']||keys['s'])y+=1;
  if(x||y){ var m=Math.sqrt(x*x+y*y); return {x:x/m,y:y/m,mag:1}; }
  if(joy){
    var dx=joy.x-joy.ox, dy=joy.y-joy.oy;
    var d=Math.sqrt(dx*dx+dy*dy);
    if(d>7) return {x:dx/d,y:dy/d,mag:clamp(d/58,0.25,1)};
  }
  return {x:0,y:0,mag:0};
}

function mainAction(){
  audio();
  if(MP.active){ mpLocalAction('main'); return; }
  if(!G.started||G.paused||G.mode==='menu'||G.mode==='over') return;
  if(G.mode!=='play') {
    // allow block jump while cpu shot is in the air
    if(G.mode==='shot'&&G.poss==='cpu') userBlockJump();
    return;
  }
  if(G.poss==='you'){
    if(you.stumble>0) return;
    startShot(true);
  }else{
    userBlockJump();
  }
}
function subAction(){
  audio();
  if(MP.active){ mpLocalAction('sub'); return; }
  if(!G.started||G.paused||G.mode!=='play') return;
  if(G.poss==='you') pumpFake();
  else attemptSteal(true);
}
document.getElementById('btnShoot').addEventListener('pointerdown',function(e){ e.preventDefault(); mainAction(); });
document.getElementById('btnFake').addEventListener('pointerdown',function(e){ e.preventDefault(); subAction(); });
document.querySelectorAll('#moves button').forEach(function(b){
  b.addEventListener('pointerdown',function(e){
    e.preventDefault(); audio();
    doDribbleMove(true,moveKey(b.getAttribute('data-move')));
  });
});

/* ---------- movement & AI ---------- */
function movePlayer(p,tx,ty,speed,dt){
  var dx=tx-p.x, dy=ty-p.y, d=Math.sqrt(dx*dx+dy*dy);
  if(d<3){ p.vx*=0.7; p.vy*=0.7; return d; }
  var sp=Math.min(speed, d/Math.max(dt,0.001));
  p.vx=dx/d*sp; p.vy=dy/d*sp;
  p.x+=p.vx*dt; p.y+=p.vy*dt;
  if(Math.abs(p.vx)>12) p.face=p.vx>0?1:-1;
  return d;
}
function clampCourt(p){
  p.x=clamp(p.x,COURT.x+20,COURT.x+COURT.w-20);
  p.y=clamp(p.y,COURT.y+52,COURT.y+COURT.h-16);
}
function separate(){
  if(you.fallen>0||cpu.fallen>0) return;   // step over a fallen defender
  var d=dist(you,cpu);
  if(d<46&&d>0.01){
    var push=(46-d)/2, dx=(cpu.x-you.x)/d, dy=(cpu.y-you.y)/d;
    you.x-=dx*push; you.y-=dy*push;
    cpu.x+=dx*push; cpu.y+=dy*push;
    clampCourt(you); clampCourt(cpu);
  }
}
function physics(p,dt,offensePlayer){
  if(p.z>0||p.vz>0){
    p.z+=p.vz*dt; p.vz-=1150*dt;
    if(p.z<=0){ p.z=0; p.vz=0; }
  }
  if(p.poseT>0){ p.poseT-=dt; if(p.poseT<=0&&p.fallen<=0) p.pose=(p===(offensePlayer||off())?'dribble':'defense'); }
  if(p.fallen>0){ p.fallen-=dt; if(p.fallen<=0){ p.fallen=0; p.pose=(p===(offensePlayer||off())?'dribble':'defense'); p.stumble=Math.max(p.stumble,0.3); } }
  if(p.moveT>0){ p.moveT-=dt; if(p.moveT<=0){ p.moveT=0; p.moveType=null; } }
  if(p.moveCool>0)p.moveCool-=dt;
  if(p.chainT>0){ p.chainT-=dt; if(p.chainT<=0)p.chain=0; }
  if(p.cool>0)p.cool-=dt;
  if(p.stumble>0)p.stumble-=dt;
  if(p.lunge>0)p.lunge-=dt;
  var sp=Math.sqrt(p.vx*p.vx+p.vy*p.vy);
  p.run+=dt*(4+sp/16);
}
var dribblePhase=0, lastBounce=0;
function updateBallDribble(dt){
  var o=off();
  if(G.cpuWindup>0||o.pose==='fake'){
    ball.x=o.x+o.face*6; ball.y=o.y-36; ball.z=40;
    return;
  }
  if(o.moveT>0&&o.moveType){
    var pr=1-clamp(o.moveT/Math.max(o.moveDur,0.01),0,1);
    if(o.moveType==='cross'){            // ball sweeps low across the body
      ball.x=o.x+o.face*(-24+48*pr); ball.y=o.y+18; ball.z=5+Math.sin(pr*Math.PI)*9;
    }else if(o.moveType==='legs'){       // through the legs
      ball.x=o.x+Math.sin(pr*Math.PI*2)*8; ball.y=o.y+14; ball.z=Math.abs(Math.sin(pr*Math.PI*2))*15;
    }else if(o.moveType==='behind'){     // hidden behind the back
      ball.x=o.x-o.face*20; ball.y=o.y+10; ball.z=16+Math.sin(pr*Math.PI)*14;
    }else{                               // spin: ball orbits the body
      var ang=pr*Math.PI*2;
      ball.x=o.x+Math.cos(ang)*26; ball.y=o.y+8+Math.sin(ang)*10; ball.z=22;
    }
    return;
  }
  dribblePhase+=dt*7.2;
  var bounce=Math.abs(Math.sin(dribblePhase));
  ball.x=o.x+o.face*24;
  ball.y=o.y+16;
  ball.z=bounce*30;
  if(bounce<0.12&&performance.now()-lastBounce>260&&G.mode==='play'){
    lastBounce=performance.now(); SFX.bounce();
  }
}

function cpuOffense(dt){
  var o=cpu, d=you, D=DIFF[diffKey];
  if(G.cpuWindup>0){
    G.cpuWindup-=dt; o.vx*=0.8; o.vy*=0.8; o.pose='fake';
    if(G.cpuWindup<=0) startShot(false);
    return;
  }
  if(o.moveT>0){ applyDash(o,dt); return; }
  G.cpuMoveT-=dt;
  if(G.cpuMoveT<=0){
    var rimNow=distXY(o.x,o.y,RIM);
    if(dist(o,d)<125&&rimNow>105&&G.clock>3.5&&o.z===0&&Math.random()<0.8){
      var bag=['cross','cross','legs','spin','behind'];
      if(doDribbleMove(false,bag[(Math.random()*bag.length)|0])){
        G.cpuPlan=null;
        G.cpuMoveT=(2.8+Math.random()*2.2)*(diffKey==='hard'?0.75:1);
        return;
      }
    }
    G.cpuMoveT=0.7;
  }
  G.cpuPlanT-=dt;
  var dd=dist(o,d), rimD=distXY(o.x,o.y,RIM);
  if(!G.cpuPlan||G.cpuPlanT<=0){
    var r=Math.random();
    if(rimD<150&&r<0.55) G.cpuPlan={x:RIM.x+(Math.random()<0.5?-34:34),y:RIM.y+52};       // drive to rim
    else if(r<0.45) G.cpuPlan={x:clamp(o.x+(Math.random()<0.5?-1:1)*(90+Math.random()*90),60,360),
                               y:clamp(o.y-40-Math.random()*70,120,520)};                 // crossover drive
    else if(r<0.72) G.cpuPlan={x:clamp(210+(Math.random()*260-130),55,365),y:330+Math.random()*130}; // pull back
    else G.cpuPlan={x:clamp(o.x+(Math.random()*160-80),55,365),y:clamp(o.y+(Math.random()*90-60),140,540)};
    G.cpuPlanT=0.85+Math.random()*0.7;
  }
  var sp=D.cpuSpeed*(o.stumble>0?0.4:1);
  movePlayer(o,G.cpuPlan.x,G.cpuPlan.y,sp,dt);
  // decide to shoot
  var open=dd>92, veryOpen=dd>128;
  var want=false;
  if(G.clock<2.6) want=true;
  else if(rimD<118&&dd>52&&Math.random()<dt*2.2) want=true;                    // dunk chance
  else if(veryOpen&&G.clock<11&&Math.random()<dt*1.5) want=true;
  else if(open&&rimD<230&&G.clock<8&&Math.random()<dt*1.1) want=true;
  else if(G.clock<5&&Math.random()<dt*1.6) want=true;
  if(want&&o.z===0){
    G.cpuWindup=0.48;   // telegraph: user can block / steal
    o.pose='fake'; o.poseT=0.48;
  }
}
function cpuDefense(dt){
  var d=cpu, o=you, D=DIFF[diffKey];
  if(d.fallen>0){ d.vx=0; d.vy=0; return; }
  // stand between you and the rim
  var dx=RIM.x-o.x, dy=RIM.y-o.y, m=Math.sqrt(dx*dx+dy*dy)||1;
  var tx=o.x+dx/m*66, ty=o.y+dy/m*66;
  // if you are already close to rim, guard the rim side tighter
  var sp=D.defSpeed*(d.stumble>0?0.35:1)*(d.z>0?0.25:1);
  movePlayer(d,tx,ty,sp,dt);
  if(d.poseT<=0) d.pose='defense';
  // steal attempts: when you linger close
  G.cpuStealT-=dt;
  if(G.cpuStealT<=0){
    if(dist(d,o)<76&&d.z===0){
      attemptSteal(false);
      G.cpuStealT=2.6+Math.random()*2.2;
    }else G.cpuStealT=0.5;
  }
}

function update(dt){
  if(G.shake>0)G.shake=Math.max(0,G.shake-dt*26);
  if(G.net>0)G.net=Math.max(0,G.net-dt*2.2);
  if(G.rimShake>0)G.rimShake=Math.max(0,G.rimShake-dt*3);
  if(G.bigT>0)G.bigT-=dt;
  for(var i=particles.length-1;i>=0;i--){
    var pt=particles[i]; pt.t+=dt;
    pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.vy+=340*dt;
    if(pt.t>pt.life)particles.splice(i,1);
  }
  if(G.paused||G.mode==='menu'||G.mode==='over') return;

  physics(you,dt); physics(cpu,dt);

  if(G.mode==='check'){
    G.timer-=dt;
    updateBallDribble(dt);
    if(G.timer<=0){ G.mode='play'; SFX.whistle(); syncHUD(); }
    return;
  }
  if(G.mode==='dead'){
    G.timer-=dt;
    if(ball.state==='loose') updateLoose(dt);
    if(G.timer<=0) swapPossession(G.nextReason);
    return;
  }
  if(G.mode==='dunk'){
    var o=off(), d=def();
    G.timer-=dt;
    var t=1-clamp(G.timer/0.62,0,1);
    var ease=t*t*(3-2*t);
    o.x=G.dunkFrom.x+(RIM.x+(G.dunkFrom.x<RIM.x?-16:16)-G.dunkFrom.x)*ease;
    o.y=G.dunkFrom.y+(RIM.y+34-G.dunkFrom.y)*ease;
    o.z=Math.sin(t*Math.PI)*74;
    o.face=RIM.x>=G.dunkFrom.x?1:-1;
    ball.x=o.x+o.face*16; ball.y=o.y-66-o.z*0.4; ball.z=o.z+70;
    // defender jumps to contest
    if(G.poss==='you'&&d.fallen<=0&&d.z===0&&t>0.25&&dist(d,o)<120) { jump(d,450); d.pose='block'; d.poseT=0.6; }
    if(G.timer<=0){ o.z=0; finishDunk(); }
    return;
  }
  if(G.mode==='shot'){
    var oo=off();
    G.timer+=dt;
    if(ball.state==='held'){
      ball.x=oo.x+oo.face*8; ball.y=oo.y-52; ball.z=58+oo.z;
      if(G.timer>=0.20) releaseBall();
    }
    if(ball.state==='flight'){
      ball.t+=dt/ball.dur;
      var tt=clamp(ball.t,0,1);
      ball.x=ball.fx+(ball.tx-ball.fx)*tt;
      ball.y=ball.fy+(ball.ty-ball.fy)*tt;
      ball.z=64+Math.sin(tt*Math.PI)*(120+distXY(ball.fx,ball.fy,RIM)*0.22)-tt*64;
      ball.spin+=dt*9;
      if(G.cpuBlockAt>0){
        G.cpuBlockAt-=dt;
        if(G.cpuBlockAt<=0&&cpu.fallen<=0){ jump(cpu,460); cpu.pose='block'; cpu.poseT=0.55; }
      }
      if(G.pendingBlock>0){
        G.pendingBlock-=dt;
        if(G.pendingBlock<=0) tryBlockCheck();
      }
      if(ball.t>=1&&G.mode==='shot') finishShot();
    }
    return;
  }

  /* play */
  G.clock-=dt;
  if(G.clock<=0){
    G.clock=0; SFX.buzzer(); bigText('時間切れ！');
    endPossession(G.poss==='you'?'ショットクロック違反… CPUのオフェンス':'守り切った！ あなたのオフェンス',1.1);
    syncHUD(); return;
  }
  // user movement
  var iv=inputVector();
  if(you.fallen>0){ you.vx=0; you.vy=0; }
  else if(you.moveT>0){ applyDash(you,dt); }
  else{
    var uSpeed=you.stumble>0?80:(you.z>0?60:224);
    you.vx=iv.x*iv.mag*uSpeed; you.vy=iv.y*iv.mag*uSpeed;
    you.x+=you.vx*dt; you.y+=you.vy*dt;
    if(Math.abs(you.vx)>14) you.face=you.vx>0?1:-1;
  }
  if(you.poseT<=0&&you.fallen<=0) you.pose=(G.poss==='you'?'dribble':'defense');
  clampCourt(you);

  if(G.poss==='you') cpuDefense(dt); else cpuOffense(dt);
  clampCourt(cpu);
  separate();
  updateBallDribble(dt);
  syncClock();
}
function updateLoose(dt){
  ball.t+=dt*1.6;
  var t=clamp(ball.t,0,1);
  ball.x=ball.fx+(ball.tx-ball.fx)*t;
  ball.y=ball.fy+(ball.ty-ball.fy)*t;
  ball.z=Math.abs(Math.sin(t*Math.PI*2.2))*(1-t)*46;
  ball.spin+=dt*7;
}

/* ---------- drawing ---------- */
var view={s:1,ox:0,oy:0,w:0,h:0};
var playarea=document.getElementById('playarea');
var rail=document.getElementById('rail');
/* コート枠そのものを420:600の比率で置く（縦に伸ばさない）。
   ボタン列もコートと同じ高さに揃える。 */
function layoutCourt(){
  var pr=playarea.getBoundingClientRect();
  if(pr.width<10||pr.height<10) return;
  var railW=rail.getBoundingClientRect().width||110;
  var availW=pr.width-16-railW-8;   // 左右paddingとgapを除く
  var stageH=Math.min(pr.height,availW*H/W);
  var stageW=stageH*W/H;
  stage.style.width=Math.round(stageW)+'px';
  stage.style.height=Math.round(stageH)+'px';
  rail.style.height=Math.round(Math.min(stageH,780))+'px';
}
function resize(){
  layoutCourt();
  var r=stage.getBoundingClientRect();
  if(r.width<10||r.height<10) return;
  var dpr=Math.min(window.devicePixelRatio||1,2);
  cv.style.width=Math.round(r.width)+'px'; cv.style.height=Math.round(r.height)+'px';
  cv.width=Math.round(r.width*dpr); cv.height=Math.round(r.height*dpr);
  view.w=r.width; view.h=r.height;
  view.s=Math.min(r.width/W,r.height/H);
  view.ox=(r.width-W*view.s)/2; view.oy=(r.height-H*view.s)/2;
  view.dpr=dpr;
}
window.addEventListener('resize',resize);

var grain=[];
(function(){
  var seed=7;
  function rnd(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
  for(var i=0;i<130;i++) grain.push({x:rnd()*W,y:rnd()*H,l:30+rnd()*90,a:0.04+rnd()*0.07});
})();

function drawCourt(){
  // wood floor
  var plankW=47;
  for(var x=0,i=0;x<W;x+=plankW,i++){
    ctx.fillStyle=i%2?'#c98d4e':'#d29a58';
    ctx.fillRect(x,0,plankW,H);
    ctx.fillStyle='rgba(120,72,30,0.35)';
    ctx.fillRect(x,0,1.5,H);
  }
  ctx.strokeStyle='rgba(140,90,40,0.5)'; ctx.lineWidth=1;
  grain.forEach(function(g){
    ctx.globalAlpha=g.a*2.2;
    ctx.beginPath(); ctx.moveTo(g.x,g.y);
    ctx.quadraticCurveTo(g.x+3,g.y+g.l/2,g.x,g.y+g.l); ctx.stroke();
  });
  ctx.globalAlpha=1;
  // painted key
  ctx.fillStyle='rgba(23,64,120,0.82)';
  ctx.fillRect(150,COURT.y,120,196);
  ctx.fillStyle='rgba(23,64,120,0.35)';
  ctx.beginPath(); ctx.arc(210,COURT.y+196,60,0,Math.PI); ctx.fill();
  // lines
  ctx.strokeStyle='#ffffff'; ctx.lineWidth=3;
  ctx.strokeRect(COURT.x,COURT.y,COURT.w,COURT.h);
  ctx.strokeRect(150,COURT.y,120,196);
  ctx.beginPath(); ctx.arc(210,COURT.y+196,60,0,Math.PI*2); ctx.stroke();
  // 3pt: corner lines + arc (arc bulges toward half court)
  ctx.beginPath();
  ctx.moveTo(48,COURT.y); ctx.lineTo(48,286);
  ctx.arc(RIM.x,RIM.y,238,Math.atan2(286-RIM.y,48-RIM.x),Math.atan2(286-RIM.y,372-RIM.x),true);
  ctx.lineTo(372,COURT.y);
  ctx.stroke();
  // restricted arc
  ctx.beginPath(); ctx.arc(RIM.x,RIM.y,44,0.15*Math.PI,0.85*Math.PI); ctx.stroke();
  // center circle (bottom, half court line)
  ctx.beginPath(); ctx.arc(210,COURT.y+COURT.h,74,Math.PI,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(COURT.x,COURT.y+COURT.h); ctx.lineTo(COURT.x+COURT.w,COURT.y+COURT.h); ctx.stroke();
  // check-ball spot
  ctx.fillStyle='rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(210,438,4,0,Math.PI*2); ctx.fill();
}
function drawHoopBack(){
  // support + backboard
  ctx.fillStyle='#33415c';
  ctx.fillRect(204,COURT.y-2,12,34);
  ctx.fillStyle='rgba(240,246,255,0.94)';
  ctx.strokeStyle='#22304d'; ctx.lineWidth=2.5;
  roundRect(162,52,96,58,5); ctx.fill(); ctx.stroke();
  ctx.strokeStyle='#f2760a'; ctx.lineWidth=3;
  ctx.strokeRect(192,72,36,28);
}
function drawHoopFront(){
  var shx=G.rimShake>0?Math.sin(performance.now()/28)*2.2*G.rimShake:0;
  // net
  var sway=G.net>0?Math.sin(performance.now()/70)*7*G.net:0;
  ctx.strokeStyle='rgba(255,255,255,0.92)'; ctx.lineWidth=1.8;
  var topW=17,botW=10,topY=RIM.y+3,botY=RIM.y+34;
  for(var i=-2;i<=2;i++){
    ctx.beginPath();
    ctx.moveTo(RIM.x+shx+i*(topW/2),topY);
    ctx.quadraticCurveTo(RIM.x+shx+i*(botW/2)+sway*0.4,(topY+botY)/2,RIM.x+shx+i*(botW/2)+sway,botY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(RIM.x+shx+i*(topW/2),topY);
    ctx.lineTo(RIM.x+shx+(i+(i<2?1:0))*(botW/2)+sway,botY-8);
    ctx.stroke();
  }
  // rim
  ctx.strokeStyle='#e85d04'; ctx.lineWidth=4.5;
  ctx.beginPath(); ctx.ellipse(RIM.x+shx,RIM.y,19,6.5,0,0,Math.PI*2); ctx.stroke();
}
function roundRect(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function limb(x1,y1,x2,y2,x3,y3,w,color){
  ctx.strokeStyle=color; ctx.lineWidth=w; ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineTo(x3,y3); ctx.stroke();
}
function drawBall(x,y,z,scale){
  var r=13*(scale||1)*(1+z/260);
  var by=y-z;
  ctx.fillStyle='rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x,y+16,r*0.85,r*0.32,0,0,Math.PI*2); ctx.fill();
  var g=ctx.createRadialGradient(x-r*0.35,by-r*0.4,r*0.2,x,by,r);
  g.addColorStop(0,'#ffb066'); g.addColorStop(0.55,'#f2760a'); g.addColorStop(1,'#c25302');
  ctx.fillStyle=g;
  ctx.beginPath(); ctx.arc(x,by,r,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle='rgba(90,40,5,0.75)'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.arc(x,by,r-0.8,0,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x-r,by); ctx.quadraticCurveTo(x,by+r*0.35,x+r,by); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x,by-r); ctx.quadraticCurveTo(x+r*0.4*Math.cos(ball.spin),by,x,by+r); ctx.stroke();
}
function drawFallen(p,label){
  // sitting on the court, stars circling — the ankle-break payoff
  ctx.save();
  ctx.translate(p.x,p.y+4);
  var skin=p.skin;
  limb(-8,12,-24,28,-31,42,8.5,skin);
  limb(8,12,24,28,31,42,8.5,skin);
  ctx.fillStyle='#ffffff';
  roundRect(-39,38,16,7,3); ctx.fill();
  roundRect(23,38,16,7,3); ctx.fill();
  limb(-13,-24,-27,-6,-31,12,7.5,skin);   // arms braced behind
  limb(13,-24,27,-6,31,12,7.5,skin);
  ctx.fillStyle=skin;
  ctx.beginPath(); ctx.arc(-31,12,4.6,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(31,12,4.6,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=p.dark;
  roundRect(-15,0,30,16,5); ctx.fill();
  ctx.rotate(-0.07);
  ctx.fillStyle=p.color;
  roundRect(-15,-36,30,38,8); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.9)';
  ctx.font='900 15px system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(p.num,0,-18);
  var headY=-50;
  ctx.fillStyle=skin;
  ctx.beginPath(); ctx.arc(0,headY,12.5,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=p.hair;
  ctx.beginPath(); ctx.arc(0,headY-2.5,12.5,Math.PI*1.02,Math.PI*1.98); ctx.fill();
  ctx.fillStyle=p.color;
  ctx.fillRect(-12.5,headY-7,25,5);
  ctx.strokeStyle='#26221f'; ctx.lineWidth=1.8; ctx.lineCap='round';
  [-4.5,4.5].forEach(function(ex){          // X X eyes
    ctx.beginPath();
    ctx.moveTo(ex-2.4,headY-0.4); ctx.lineTo(ex+2.4,headY+4.4);
    ctx.moveTo(ex+2.4,headY-0.4); ctx.lineTo(ex-2.4,headY+4.4);
    ctx.stroke();
  });
  ctx.beginPath(); ctx.arc(0,headY+8.5,2.6,0,Math.PI*2); ctx.stroke();
  ctx.fillStyle='#ffb020';
  ctx.font='900 14px system-ui,sans-serif';
  for(var i=0;i<3;i++){
    var a=performance.now()/240+i*(Math.PI*2/3);
    ctx.fillText('✦',Math.cos(a)*21,headY-13+Math.sin(a)*6);
  }
  ctx.restore();
  ctx.font='800 11px system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillStyle='rgba(10,15,30,0.55)';
  var tw=ctx.measureText(label).width+14;
  roundRect(p.x-tw/2,p.y-92,tw,17,8); ctx.fill();
  ctx.fillStyle='#fff'; ctx.textBaseline='middle';
  ctx.fillText(label,p.x,p.y-83);
}
function drawPlayer(p,label,opts){
  var z=p.z;
  var bob=(p.z===0&&Math.sqrt(p.vx*p.vx+p.vy*p.vy)>24)?Math.abs(Math.sin(p.run))*3:0;
  var lean=clamp(p.vx/900,-0.16,0.16)+(p.pose==='move'?p.face*0.15:0)+(p.lunge>0?p.face*0.22:0)+(p.stumble>0?Math.sin(performance.now()/60)*0.08:0);
  // shadow
  ctx.fillStyle='rgba(0,0,0,0.26)';
  ctx.beginPath(); ctx.ellipse(p.x,p.y+30,21-z*0.08,7.5,0,0,Math.PI*2); ctx.fill();
  // possession ring
  var hasBall = opts ? opts.hasBall
    : (off()===p&&(G.mode==='play'||G.mode==='check'));
  if(hasBall){
    ctx.strokeStyle=(opts&&opts.ring)||(label==='あなた'?'rgba(47,123,255,0.9)':'rgba(255,71,87,0.9)');
    ctx.lineWidth=3;
    ctx.beginPath(); ctx.ellipse(p.x,p.y+30,27,10,0,0,Math.PI*2); ctx.stroke();
  }
  if(p.fallen>0){ drawFallen(p,label); return; }
  ctx.save();
  ctx.translate(p.x,p.y-z-bob);
  ctx.rotate(lean);
  if(p.pose==='move'&&p.moveType==='spin'&&p.moveDur>0){
    var pr=1-clamp(p.moveT/p.moveDur,0,1), sx=Math.cos(pr*Math.PI*2);
    ctx.scale(Math.max(0.28,Math.abs(sx))*(sx<0?-1:1),1);   // body whirls around
  }
  var f=p.face;
  var runPh=p.run;
  var moving=Math.sqrt(p.vx*p.vx+p.vy*p.vy)>24&&p.z===0;
  var legSwing=moving?Math.sin(runPh)*13:0;
  var crouch=(p.pose==='defense')?5:(p.pose==='fake'?7:0);
  var hipY=8+crouch, shoulderY=-24+crouch;
  // legs
  var skin=p.skin;
  if(p.z>6){
    limb(-7,hipY,-13,hipY+16,-9,hipY+30,8,skin);
    limb(7,hipY,14,hipY+13,17,hipY+26,8,skin);
  }else if(p.pose==='defense'){
    limb(-7,hipY,-19,hipY+13,-22,hipY+27,8.5,skin);
    limb(7,hipY,19,hipY+13,22,hipY+27,8.5,skin);
  }else{
    limb(-7,hipY,-8+legSwing*0.5,hipY+14,-8+legSwing,hipY+28-Math.max(0,legSwing)*0.25,8,skin);
    limb(7,hipY,8-legSwing*0.5,hipY+14,8-legSwing,hipY+28-Math.max(0,-legSwing)*0.25,8,skin);
  }
  // shoes
  ctx.fillStyle='#ffffff';
  shoe(-8+(p.z>6?-1:legSwing),hipY+30); shoe(8+(p.z>6?9:-legSwing),hipY+30);
  function shoe(x,y){ roundRect(x-7,y-4,15,7,3); ctx.fill();
    ctx.fillStyle=p.color; ctx.fillRect(x-7,y+1,15,2.5); ctx.fillStyle='#ffffff'; }
  // shorts
  ctx.fillStyle=p.dark;
  roundRect(-14,hipY-6,28,17,5); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.85)';
  ctx.fillRect(-14,hipY+8,28,3);
  // torso / jersey
  ctx.fillStyle=p.color;
  roundRect(-15,shoulderY-4,30,hipY-shoulderY+4,8); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.9)';
  ctx.font='900 15px system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(p.num,0,shoulderY+13);
  // arms by pose
  var wave=Math.sin(performance.now()/180)*4;
  if(p.pose==='defense'){
    // arms spread wide — the signature stance
    limb(-13,shoulderY+2,-30,shoulderY-8+wave,-40,shoulderY-24+wave,7.5,skin);
    limb(13,shoulderY+2,30,shoulderY-8-wave,40,shoulderY-24-wave,7.5,skin);
    hand(-40,shoulderY-24+wave); hand(40,shoulderY-24-wave);
  }else if(p.pose==='block'){
    limb(-13,shoulderY+2,-24,shoulderY-14,-30,shoulderY-30,7.5,skin);
    limb(13,shoulderY+2,17,shoulderY-24,18,shoulderY-46,7.5,skin);
    hand(18,shoulderY-46); hand(-30,shoulderY-30);
  }else if(p.pose==='shoot'||p.pose==='fake'){
    limb(-13,shoulderY+2,-16,shoulderY-16,-8,shoulderY-30,7.5,skin);
    limb(13,shoulderY+2,17,shoulderY-18,11,shoulderY-36,7.5,skin);
    hand(11,shoulderY-36); hand(-8,shoulderY-30);
  }else if(p.pose==='dunk'){
    limb(-13,shoulderY+2,-26,shoulderY+8,-32,shoulderY+22,7.5,skin);
    limb(13,shoulderY+2,20*f,shoulderY-26,24*f,shoulderY-50,7.5,skin);
    hand(24*f,shoulderY-50);
  }else if(p.pose==='steal'){
    limb(-13,shoulderY+2,-24,shoulderY+10,-30,shoulderY+24,7.5,skin);
    limb(13,shoulderY+2,30*f,shoulderY+6,44*f,shoulderY+2,7.5,skin);
    hand(44*f,shoulderY+2);
  }else if(p.pose==='move'){
    limb(-13,shoulderY+2,-27,shoulderY+14,-33,shoulderY+28,7.5,skin);
    limb(13,shoulderY+2,27,shoulderY+14,33,shoulderY+28,7.5,skin);
    hand(-33,shoulderY+28); hand(33,shoulderY+28);
  }else{ // dribble
    var bounce=Math.abs(Math.sin(dribblePhase));
    var handY=hipY+16-bounce*16;
    limb(13*f,shoulderY+2,22*f,shoulderY+16,24*f,handY,7.5,skin);
    hand(24*f,handY);
    limb(-13*f,shoulderY+2,-22*f,shoulderY+12,-26*f,shoulderY+26,7.5,skin);
    hand(-26*f,shoulderY+26);
  }
  function hand(x,y){ ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(x,y,4.6,0,Math.PI*2); ctx.fill(); }
  // head
  var headY=shoulderY-17;
  ctx.fillStyle=skin;
  ctx.beginPath(); ctx.arc(0,headY,12.5,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=p.hair;
  ctx.beginPath(); ctx.arc(0,headY-2.5,12.5,Math.PI*1.02,Math.PI*1.98); ctx.fill();
  ctx.fillStyle=p.color;  // headband
  ctx.fillRect(-12.5,headY-7,25,5);
  // face
  ctx.fillStyle='#26221f';
  ctx.beginPath(); ctx.arc(-4.5+f*1.5,headY+2,1.7,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(4.5+f*1.5,headY+2,1.7,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle='#8a5a3a'; ctx.lineWidth=1.8;
  ctx.beginPath(); ctx.arc(f*1.5,headY+6,3.6,0.15*Math.PI,0.85*Math.PI); ctx.stroke();
  ctx.restore();
  // label
  ctx.font='800 11px system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillStyle='rgba(10,15,30,0.55)';
  var tw=ctx.measureText(label).width+14;
  roundRect(p.x-tw/2,p.y-z-bob-78,tw,17,8); ctx.fill();
  ctx.fillStyle='#fff'; ctx.textBaseline='middle';
  ctx.fillText(label,p.x,p.y-z-bob-69);
  // windup warning
  if(opts&&opts.warn){
    ctx.font='900 30px system-ui,sans-serif';
    ctx.fillStyle='#ffb020';
    ctx.strokeStyle='rgba(0,0,0,0.4)'; ctx.lineWidth=4;
    var wy=p.y-104+Math.sin(performance.now()/70)*3;
    ctx.strokeText('!',p.x,wy); ctx.fillText('!',p.x,wy);
  }
}
/* コート外の余白は暗めの木目床で埋める。コート自体は420x600の
   縦横比のまま描くので、選手やボールが縦長に歪まない（v1.7）。 */
function drawFloorBackdrop(){
  var plankW=47*view.s;
  var startX=view.ox-Math.ceil(view.ox/plankW)*plankW;
  var i0=Math.round((startX-view.ox)/plankW);
  for(var x=startX,i=i0;x<view.w;x+=plankW,i++){
    ctx.fillStyle=((i%2)+2)%2?'#9a6836':'#a3733e';
    ctx.fillRect(x,0,plankW+1,view.h);
    ctx.fillStyle='rgba(90,54,22,0.4)';
    ctx.fillRect(x,0,1.5,view.h);
  }
  ctx.fillStyle='rgba(10,16,34,0.18)';
  ctx.fillRect(0,0,view.w,view.h);
}
function draw(){
  ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
  drawFloorBackdrop();
  ctx.translate(view.ox,view.oy); ctx.scale(view.s,view.s);
  if(G.shake>0) ctx.translate((Math.random()-0.5)*G.shake,(Math.random()-0.5)*G.shake);
  drawCourt();
  drawHoopBack();
  // order by y
  var players=[{p:you,label:'あなた'},{p:cpu,label:'CPU'}].sort(function(a,b){return a.p.y-b.p.y;});
  var ballBehind=(ball.state==='dribble'||ball.state==='held');
  players.forEach(function(it){
    if(ballBehind&&off()===it.p&&ball.state==='dribble') drawBall(ball.x,ball.y,ball.z,1);
    drawPlayer(it.p,it.label,{warn:it.label==='CPU'&&G.cpuWindup>0});
    if(ballBehind&&off()===it.p&&ball.state==='held') drawBall(ball.x,ball.y,ball.z,1);
  });
  if(!ballBehind) drawBall(ball.x,ball.y,ball.z,1);
  drawHoopFront();
  // particles
  particles.forEach(function(pt){
    ctx.globalAlpha=1-pt.t/pt.life;
    ctx.fillStyle=pt.c;
    ctx.beginPath(); ctx.arc(pt.x,pt.y,pt.r,0,Math.PI*2); ctx.fill();
  });
  ctx.globalAlpha=1;
  // joystick
  if(joy){
    ctx.strokeStyle='rgba(255,255,255,0.55)'; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.arc(joy.ox,joy.oy,42,0,Math.PI*2); ctx.stroke();
    var dx=joy.x-joy.ox, dy=joy.y-joy.oy, d=Math.sqrt(dx*dx+dy*dy);
    var cx=joy.ox+(d>42?dx/d*42:dx), cy=joy.oy+(d>42?dy/d*42:dy);
    ctx.fillStyle='rgba(255,176,32,0.85)';
    ctx.beginPath(); ctx.arc(cx,cy,19,0,Math.PI*2); ctx.fill();
  }
  // (possession is announced by the banner)
  // big event text
  if(G.bigT>0){
    var a=clamp(G.bigT/0.5,0,1);
    var sc=1+(1-clamp(G.bigT,0,1))*0.06;
    ctx.save();
    ctx.translate(210,252); ctx.scale(sc,sc);
    ctx.globalAlpha=a;
    ctx.font='900 '+(G.big.length>10?38:46)+'px system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.lineWidth=9; ctx.strokeStyle='rgba(10,15,30,0.75)';
    ctx.strokeText(G.big,0,0);
    ctx.fillStyle='#ffb020'; ctx.fillText(G.big,0,0);
    ctx.restore();
    ctx.globalAlpha=1;
  }
  if(G.paused&&G.started){
    ctx.fillStyle='rgba(8,12,24,0.55)'; ctx.fillRect(0,0,W,H);
    ctx.font='900 34px system-ui,sans-serif'; ctx.textAlign='center';
    ctx.fillStyle='#fff'; ctx.fillText('一時停止中',210,300);
  }
}


/* ---------- バナー広告の表示判定 ----------
   開始画面（overlay）と試合終了画面（over）の下部にだけ出す。
   ゲーム画面には出さない。表示可否は Android 側の AndroidAd ブリッジへ
   通知し、変わったときだけ送る。ブリッジが無い環境（ブラウザ等）では
   何もしない。 */
var adVisible=null;
var adOverlayEl=document.getElementById('overlay');
var adOverEl=document.getElementById('over');
function adRefresh(){
  var show=!adOverlayEl.hidden || !adOverEl.hidden;
  if(show===adVisible) return;
  adVisible=show;
  if(window.AndroidAd && AndroidAd.setBannerVisible)
    AndroidAd.setBannerVisible(show);
}
window.__ad={ refresh:adRefresh, visible:function(){ return adVisible; } };

/* ---------- HUD ---------- */
var el={};
el={scoreYou:document.getElementById('scoreYou'),scoreCpu:document.getElementById('scoreCpu'),roleYou:document.getElementById('roleYou'),roleCpu:document.getElementById('roleCpu'),teamYou:document.getElementById('cardYou'),teamCpu:document.getElementById('cardCpu'),clock:document.getElementById('clock'),mainLabel:document.getElementById('mainLabel'),mainNote:document.getElementById('mainNote'),subLabel:document.getElementById('subLabel'),subNote:document.getElementById('subNote'),btnMain:document.getElementById('btnShoot'),btnSub:document.getElementById('btnFake')};
var hudCache='';
var moveBtns=document.querySelectorAll('#moves button');
function syncClock(){
  var c=Math.ceil(Math.max(0,G.clock));
  if(el.clock.textContent!=String(c)) el.clock.textContent=c;
  el.clock.classList.toggle('low',c<=4&&G.mode==='play');
  refreshButtons();
}
function syncHUD(){
  el.scoreYou.textContent=G.score.you;
  el.scoreCpu.textContent=G.score.cpu;
  el.roleYou.textContent=G.poss==='you'?'● オフェンス':'ディフェンス';
  el.roleCpu.textContent=G.poss==='cpu'?'● オフェンス':'ディフェンス';
  el.teamYou.classList.toggle('hasball',G.poss==='you'); el.teamYou.classList.toggle('offense',G.poss==='you');
  el.teamCpu.classList.toggle('hasball',G.poss==='cpu'); el.teamCpu.classList.toggle('offense',G.poss==='cpu');
  syncClock();
  refreshButtons(true);
  bgmRefresh();
  adRefresh();
}
function refreshButtons(force){
  var main,note,cls,sub,subNote;
  if(G.poss==='you'){
    var dunk=isDunkRange(you)&&dist(you,cpu)>34;
    main=dunk?'ダンク！':'シュート';
    note=dunk?'飛び込んで'+dunkPoints()+'ポイント':shotNote(you);
    cls=dunk?'primary dunk':'primary';
    sub='フェイク'; subNote='相手を跳ばせる';
  }else{
    main='ブロック'; note='跳んで止める'; cls='primary block';
    sub='スティール'; subNote='ボールを奪う';
  }
  var moveReady=G.started&&G.mode==='play'&&G.poss==='you'&&you.moveCool<=0&&you.fallen<=0;
  var key=main+note+sub+(G.mode==='play')+moveReady;
  if(!force&&key===hudCache) return;
  hudCache=key;
  el.mainLabel.textContent=main; el.mainNote.textContent=note;
  el.btnMain.className=cls;
  el.subLabel.textContent=sub; el.subNote.textContent=subNote;
  var dis=!G.started||G.mode==='menu'||G.mode==='over';
  el.btnMain.disabled=dis; el.btnSub.disabled=dis||G.mode!=='play';
  moveBtns.forEach(function(b){ b.disabled=!moveReady; });
}

/* ---------- controls / menu ---------- */
function bindChoiceGroup(selector,onPick){
  document.querySelectorAll(selector+' button').forEach(function(b){
    b.addEventListener('click',function(){
      onPick(b);
      document.querySelectorAll(selector+' button').forEach(function(x){
        x.setAttribute('aria-pressed',x===b?'true':'false');
        x.classList.toggle('sel',x===b);
      });
    });
  });
}
bindChoiceGroup('.diff',function(b){ diffKey=b.getAttribute('data-diff'); });
bindChoiceGroup('.goal',function(b){ setGoalSetting(b.getAttribute('data-goal')); });
function startMatch(){
  audio();
  if(MP.active){ mpRestartRequest(); return; }
  GOAL=goalSetting; syncGoalUI();
  G=newGame(); G.started=true;
  particles=[];
  document.getElementById('overlay').hidden=true;
  document.getElementById('over').hidden=true;
  adRefresh();
  document.getElementById('btnPause').textContent='一時停止';
  startPossession('you','試合開始！ あなたのオフェンス');
  SFX.whistle();
}
document.getElementById('btnStart').addEventListener('click',startMatch);
document.getElementById('btnAgain').addEventListener('click',startMatch);
document.getElementById('btnReset').addEventListener('click',function(){
  if(MP.active){ mpRestartRequest(); return; }
  if(G.started) startMatch();
});
document.getElementById('btnPause').addEventListener('click',function(){
  if(MP.active){ mpPauseRequest(this); return; }
  if(!G.started) return;
  G.paused=!G.paused;
  this.textContent=G.paused?'再開':'一時停止';
  bgmRefresh();
});
document.getElementById('btnSound').addEventListener('click',function(){
  soundOn=!soundOn;
  this.textContent=soundOn?'音 ON':'音 OFF';
  this.setAttribute('aria-pressed',soundOn?'true':'false');
  if(soundOn) audio();
  bgmRefresh();
});

/* ---------- main loop ---------- */
resetPositions();
resize();
syncGoalUI();
syncHUD();
var last=performance.now();
function frame(now){
  var dt=Math.min((now-last)/1000,0.05); last=now;
  if(MP.active){ mpUpdate(dt); mpDraw(); }
  else { update(dt); draw(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// keep canvas fitted when layout settles
setTimeout(resize,60); setTimeout(resize,350);

/* ---------- Android版の追加: 遊び方・設定 / フィードバック ---------- */
document.getElementById('btnHelp').addEventListener('click',function(){
  document.getElementById('help').hidden=false;
});
document.getElementById('btnHelpClose').addEventListener('click',function(){
  document.getElementById('help').hidden=true;
});
function openExternal(url){
  if(window.AndroidLink && AndroidLink.open) AndroidLink.open(url);
  else window.open(url,'_blank');
}
const FEEDBACK_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdjpb5M2tBvlSvaW4_9JNNCQXbIRAhSEvvzs9u5tfqqeKmGqQ/viewform';
document.getElementById('btnFeedback').addEventListener('click',function(){
  openExternal(FEEDBACK_URL);
});
const PRIVACY_URL = 'https://k3286.github.io/the-basketball/privacy-policy.html';
document.getElementById('btnPrivacy').addEventListener('click',function(){
  openExternal(PRIVACY_URL);
});
document.getElementById('verText').textContent='バージョン '+APP_VERSION;
document.getElementById('verText2').textContent='ザ・バスケ バージョン '+APP_VERSION;

/* ---------- 更新のお知らせ ----------
   公開中のバージョン情報ファイル（GitHub Pages の docs/version.json）を取得し、
   自分より新しい版があればバナーを出す。取得できないときは静かに何もしない。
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

/* レンダーテスト用フック（座標はコート百分率で受け渡し） */
window.__theBasketball = {
  state: () => ({
    mode: G.paused ? 'pause' : G.mode, possession: G.poss, score: { ...G.score },
    clock: Math.round(G.clock), diff: diffKey, goal: GOAL, goalSetting: goalSetting,
    you: { x: Math.round(you.x / W * 100), y: Math.round(you.y / H * 100),
           arms: you.pose === 'defense' ? 1 : 0.3 },
    cpu: { x: Math.round(cpu.x / W * 100), y: Math.round(cpu.y / H * 100),
           arms: cpu.pose === 'defense' ? 1 : 0.3 },
    ballState: ball.state === 'dribble' ? 'held' : ball.state,
    version: APP_VERSION, versionCode: APP_VERSION_CODE,
    lastMove: lastMove === 'cross' ? 'crossover' : lastMove,
    cpuFallen: cpu.fallen > 0, youFallen: you.fallen > 0,
    ankleBreaks: G.stats.ankle, moving: you.moveT > 0,
    court: { x: Math.round(view.ox), y: Math.round(view.oy),
             w: Math.round(W * view.s), h: Math.round(H * view.s),
             stageW: Math.round(view.w), stageH: Math.round(view.h),
             dpr: view.dpr, canvasW: cv.width, canvasH: cv.height,
             cssW: cv.clientWidth, cssH: cv.clientHeight },
  }),
  setPlayer: (x, y) => { you.x = x / 100 * W; you.y = y / 100 * H; },
  setCpu: (x, y) => { cpu.x = x / 100 * W; cpu.y = y / 100 * H; },
  setScore: (y, c) => { G.score = { you: y, cpu: c }; syncHUD(); },
  setGoal: v => setGoalSetting(v),
  scoring: () => ({ rule: scoreRule(),
    near: shotPoints({x:RIM.x,y:RIM.y+100}),
    far: shotPoints({x:RIM.x,y:RIM.y+300}),
    dunk: dunkPoints(),
    noteNear: shotNote({x:RIM.x,y:RIM.y+100}),
    noteFar: shotNote({x:RIM.x,y:RIM.y+300}) }),
  checkWin: () => checkWin(),
  dribble: type => doDribbleMove(true, moveKey(type)),
  resetCooldowns: () => { you.moveCool = 0; you.chain = 0; you.chainT = 0;
                          cpu.fallen = 0; cpu.pose = 'defense'; },
};

/* ---------- Bluetooth対戦（v1.8） ----------
   近くの端末2〜3台で、オフェンス1人対ディフェンス最大2人。
   ホスト（部屋を作った端末）が試合を管理し、ゲストは操作を送って
   試合の状態を受け取る。通信は Android 側の AndroidBt ブリッジ
   （Bluetooth RFCOMM）経由で、1行1JSONのメッセージをやり取りする。
   交代ルール: ブロック・スティールで止めた人が次のオフェンス。
   それ以外（得点・ミス・時間切れ）は次の順番の人がオフェンス。
   ただし2人対戦だけは従来どおり、得点した人が次もオフェンス。 */
var MP_COLORS=[
  {color:'#2f7bff',dark:'#1750b8',num:'7',ring:'rgba(47,123,255,0.9)'},
  {color:'#ff4757',dark:'#b81f30',num:'4',ring:'rgba(255,71,87,0.9)'},
  {color:'#22b573',dark:'#147a4c',num:'9',ring:'rgba(34,181,115,0.9)'}
];
MP={
  active:false, role:null, transport:'bt', // 'bt' | 'online'
          // 'host' | 'guest'
  myId:0, count:0, names:[],        // 参加人数と表示名
  players:[], inputs:[], targets:[],// 選手・各人の操作・ゲスト側の補間先
  mode:'lobby', poss:0, scores:[0,0,0], clock:CLOCK, timer:0,
  nextPoss:0, nextReason:'', paused:false, winner:-1,
  big:'', bigT:0, shotPhase:0, pendingBlock:0, dunkFrom:null,
  sendT:0, inputT:0, lastInput:'', started:false
};
function mpOff(){ return MP.players[MP.poss]; }
function mpDefs(){ return MP.players.filter(function(_,i){ return i!==MP.poss; }); }
function mpShortName(i){ return i===0?'ホスト':'相手'+i; }
function mpName(i){
  if(i===MP.myId) return 'あなた';
  var n=MP.names[i]||mpShortName(i);
  return n.length>7?n.slice(0,7)+'…':n;
}
function mpBig(t){ MP.big=t; MP.bigT=1.05; }
function mpMakePlayers(count){
  MP.players=[]; MP.inputs=[]; MP.targets=[];
  for(var i=0;i<count;i++){
    var c=MP_COLORS[i], p=mkPlayer(c.color,c.dark,c.num);
    if(i===1) p.hair='#101010';
    MP.players.push(p);
    MP.inputs.push({x:0,y:0,mag:0});
    MP.targets.push(null);
  }
}
function mpResetPositions(){
  var defs=mpDefs();
  MP.players.forEach(function(p,i){
    p.vx=p.vy=0; p.z=0; p.vz=0; p.stumble=0; p.lunge=0;
    p.fallen=0; p.moveT=0; p.moveType=null; p.moveCool=0; p.chain=0; p.chainT=0;
    p.cool=0; p.face=i===MP.poss?1:-1;
    if(i===MP.poss){ p.x=210; p.y=438; p.pose='dribble'; }
    else{
      var k=defs.indexOf(p);
      p.x=defs.length===1?210:(k===0?162:258); p.y=352; p.pose='defense';
    }
  });
  ball.state='dribble'; ball.shooter=null; ball.blocked=false;
  MP.clock=CLOCK;
  mpBallDribble(0);
}
function mpStartPossession(poss,reason){
  MP.poss=poss; mpResetPositions();
  MP.mode='check'; MP.timer=0.95;
  if(reason){ banner(reason,1150); mpSendEvent({t:'banner',poss:poss}); }
  mpSyncHUD();
}
function mpEndPossession(nextPoss,reason,delay){
  MP.mode='dead'; MP.timer=delay||1.05;
  MP.nextPoss=nextPoss; MP.nextReason=reason;
}
function mpNextInOrder(){ return (MP.poss+1)%MP.count; }
/* 次のオフェンスを決める唯一の場所（ホスト判定）。
   スティール／ブロック成功は止めた本人、それ以外は順番。
   2人対戦の得点だけは従来どおり得点者が続ける。 */
function mpNextPossession(kind,actor){
  if(kind==='steal'||kind==='block') return actor;
  if(kind==='score'&&MP.count<3) return MP.poss;
  return mpNextInOrder();
}
function mpEndPossessionFor(kind,actor,delay){
  var next=mpNextPossession(kind,actor), reason;
  if(kind==='score'){
    reason=next===MP.poss
      ? mpName(MP.poss)+'が得点！次もオフェンス'
      : mpName(MP.poss)+'が得点！次は'+mpName(next)+'のオフェンス';
  }else reason=mpName(next)+'のオフェンス';
  mpEndPossession(next,reason,delay);
}
function mpCheckWin(){
  for(var i=0;i<MP.count;i++){
    if(MP.scores[i]>=GOAL){
      MP.mode='over'; MP.winner=i; bgmRefresh(); SFX.buzzer();
      mpShowOver(); mpSendState(true);
      return true;
    }
  }
  return false;
}
function mpShowOver(){
  var lines=MP.players.map(function(_,i){
    return mpName(i)+' <b>'+MP.scores[i]+'</b>';
  }).join(' − ');
  document.getElementById('overTitle').textContent =
    MP.winner===MP.myId?'勝利！':(mpName(MP.winner)+'の勝利');
  document.getElementById('overText').innerHTML=lines+
    (MP.role==='host'?'<br>もう一試合はホストが始めます':'<br>ホストがもう一試合を始めるのを待っています');
  document.getElementById('over').hidden=false;
  if(MP.winner===MP.myId) burst(210,240,90,['#ffb020','#2f7bff','#ffffff','#ff4757'],260);
  mpSyncHUD();
}
function mpBallDribble(dt){
  var o=mpOff(); if(!o) return;
  if(o.pose==='fake'){ ball.x=o.x+o.face*6; ball.y=o.y-36; ball.z=40; return; }
  if(o.moveT>0&&o.moveType){
    var pr=1-clamp(o.moveT/Math.max(o.moveDur,0.01),0,1);
    if(o.moveType==='cross'){ ball.x=o.x+o.face*(-24+48*pr); ball.y=o.y+18; ball.z=5+Math.sin(pr*Math.PI)*9; }
    else if(o.moveType==='legs'){ ball.x=o.x+Math.sin(pr*Math.PI*2)*8; ball.y=o.y+14; ball.z=Math.abs(Math.sin(pr*Math.PI*2))*15; }
    else if(o.moveType==='behind'){ ball.x=o.x-o.face*20; ball.y=o.y+10; ball.z=16+Math.sin(pr*Math.PI)*14; }
    else{ var ang=pr*Math.PI*2; ball.x=o.x+Math.cos(ang)*26; ball.y=o.y+8+Math.sin(ang)*10; ball.z=22; }
    return;
  }
  dribblePhase+=dt*7.2;
  var bounce=Math.abs(Math.sin(dribblePhase));
  ball.x=o.x+o.face*24; ball.y=o.y+16; ball.z=bounce*30;
  if(bounce<0.12&&performance.now()-lastBounce>260&&MP.mode==='play'){
    lastBounce=performance.now(); SFX.bounce();
  }
}
/* --- 対戦中の操作（ホスト側で判定する） --- */
function mpAction(id,action){
  if(MP.role!=='host'||MP.paused) return;
  if(action.indexOf('move:')===0){ mpDribble(id,action.slice(5)); return; }
  if(action==='main'){
    if(MP.mode==='play'&&id===MP.poss){
      if(mpOff().stumble<=0) mpStartShot();
    }else if(id!==MP.poss&&(MP.mode==='play'||MP.mode==='shot'||MP.mode==='dunk')){
      var p=MP.players[id];
      if(p.z<=0&&p.stumble<=0&&p.fallen<=0){ jump(p,460); p.pose='block'; p.poseT=0.55; }
    }
  }else if(action==='sub'&&MP.mode==='play'){
    if(id===MP.poss) mpFake();
    else mpSteal(id);
  }
}
function mpLocalAction(action){
  audio();
  if(MP.role==='host') mpAction(MP.myId,action);
  else mpSend({t:'action',a:action});
}
function mpFake(){
  var o=mpOff();
  if(o.cool>0) return;
  o.cool=0.8; o.pose='fake'; o.poseT=0.42;
  mpDefs().forEach(function(d){
    if(d.fallen<=0&&dist(o,d)<105&&Math.random()<0.72){
      jump(d,430); d.pose='block'; d.poseT=0.55;
    }
  });
}
function mpSteal(id){
  var d=MP.players[id], o=mpOff();
  if(d.cool>0||d.stumble>0||d.fallen>0) return;
  d.cool=0.95; d.pose='steal'; d.poseT=0.38; d.lunge=0.28;
  var dd=dist(d,o), chance=0;
  if(dd<80) chance=clamp(1.05-dd/82,0.08,0.82)*0.95;
  if(o.moveT>0) chance*=(o.moveType==='legs'||o.moveType==='behind')?0.30:0.55;
  if(Math.random()<chance){
    SFX.steal(); mpBig('STEAL!');
    burst(o.x,o.y-20,14,['#ffffff','#ffb020'],130);
    mpEndPossessionFor('steal',id,1.0);
  }else d.stumble=0.55;
}
function mpDribble(id,type){
  if(MP.mode!=='play'||id!==MP.poss) return false;
  var o=mpOff(), M=MOVES[type];
  if(!M||o.fallen>0||o.moveCool>0||o.z>0) return false;
  var iv=MP.inputs[id]||{x:0,y:0,mag:0};
  var rx=RIM.x-o.x, ry=RIM.y-o.y, rm=Math.sqrt(rx*rx+ry*ry)||1, dx,dy;
  if(iv.mag>0.1){ dx=iv.x; dy=iv.y; }
  else if(type==='cross'){ dx=-o.face; dy=-0.30; }
  else if(type==='behind'){ dx=o.face*0.85; dy=0.55; }
  else { dx=rx/rm; dy=ry/rm; }
  if(type==='cross'&&Math.abs(dx)<0.55) dx=(dx<0?-1:1)*0.85;
  var dm=Math.sqrt(dx*dx+dy*dy)||1; dx/=dm; dy/=dm;
  o.dashVx=dx*M.speed; o.dashVy=dy*M.speed;
  o.dashCurve=(type==='spin')?((o.x<210?-1:1)*2.4):0;
  o.moveT=o.moveDur=M.dur; o.moveType=type; o.moveCool=M.cool;
  o.pose='move'; o.poseT=M.dur;
  if(type==='cross'||type==='behind') o.face=dx>=0?1:-1;
  SFX.squeak();
  burst(o.x,o.y+24,8,['rgba(255,255,255,0.9)'],90);
  if(o.chainT>0) o.chain++; else o.chain=0;
  o.chainT=2.4;
  // 近いディフェンスがアンクルブレイクするか
  var broke=false;
  mpDefs().forEach(function(d){
    if(broke) return;
    var dd=dist(o,d);
    if(dd<104&&d.fallen<=0&&d.z<=0){
      var chance=M.ankle+(104-dd)/104*0.18;
      if(d.lunge>0) chance+=0.34;
      chance*=Math.pow(0.6,Math.min(o.chain,3));
      if(Math.random()<clamp(chance,0,0.88)){
        d.fallen=1.5; d.pose='fallen'; d.poseT=1.5; d.vx=0; d.vy=0; d.lunge=0; d.stumble=0;
        G.shake=Math.max(G.shake,7); SFX.fall(); SFX.cheer();
        burst(d.x,d.y+10,24,['#ffffff','#ffb020','#ffd76a'],180);
        mpBig('ANKLE BREAK!'); broke=true;
      }else if(dd<80&&Math.random()<0.45) d.stumble=Math.max(d.stumble,0.38);
    }
  });
  if(!broke) banner(M.label+'！',650);
  return true;
}
function mpStartShot(){
  var o=mpOff();
  var nearest=Math.min.apply(null,mpDefs().map(function(d){ return dist(o,d); }));
  o.moveT=0; o.moveType=null;
  ball.shooter=MP.poss; ball.pts=shotPoints(o); ball.three=isThreeRange(o); ball.blocked=false;
  if(isDunkRange(o)&&nearest>34){
    MP.mode='dunk'; MP.timer=0.62;
    o.pose='dunk'; o.poseT=0.62; ball.state='held';
    MP.dunkFrom={x:o.x,y:o.y};
    mpBig('DUNK!');
  }else{
    MP.mode='shot'; MP.timer=0;
    o.pose='shoot'; o.poseT=0.55; jump(o,400);
    ball.state='held'; ball.x=o.x+o.face*8; ball.y=o.y-52; ball.z=58;
    var dd=distXY(o.x,o.y,RIM);
    var p=dd<120?0.80:dd<190?0.66:dd<=238?0.56:0.44;
    var contestDef=null, contest=1e9;
    mpDefs().forEach(function(d){ var c=dist(o,d); if(c<contest){ contest=c; contestDef=d; } });
    if(contestDef&&contestDef.fallen>0) p+=0.20;
    else if(contest<95) p-=(95-contest)/95*0.30;
    if(o.stumble>0) p-=0.15;
    ball.make=Math.random()<clamp(p,0.06,0.93);
    ball.fx=o.x+o.face*10; ball.fy=o.y-58;
    if(ball.make){ ball.tx=RIM.x; ball.ty=RIM.y; }
    else{ var a=Math.random()*Math.PI*2;
      ball.tx=RIM.x+Math.cos(a)*17; ball.ty=RIM.y+Math.sin(a)*10-4; }
    ball.dur=clamp(0.55+dd/520,0.62,1.05);
    MP.pendingBlock=0.34;
    SFX.shoot();
  }
  mpSyncHUD();
}
function mpBlockCheck(){
  var o=mpOff();
  if(ball.blocked||ball.state!=='flight') return;
  for(var i=0;i<MP.count;i++){
    if(i===MP.poss) continue;
    var d=MP.players[i];
    if(d.fallen<=0&&d.z>16&&dist(d,o)<78){
      var chance=clamp(1.0-dist(d,o)/78,0.08,0.9)*1.6;
      if(Math.random()<chance){
        ball.blocked=true; ball.state='loose'; ball.t=0;
        ball.fx=ball.x; ball.fy=ball.y;
        var dir=(ball.x<210?-1:1);
        ball.tx=clamp(ball.x+dir*(90+Math.random()*70),40,380);
        ball.ty=clamp(ball.y+70+Math.random()*60,60,540);
        d.pose='block'; d.poseT=0.5; G.shake=Math.max(G.shake,5);
        SFX.block(); mpBig('BLOCK!');
        burst(ball.x,ball.y-30,16,['#ffffff','#9fd0ff'],150);
        mpEndPossessionFor('block',i,1.15);
        return;
      }
    }
  }
}
function mpScore(pts,isDunk){
  MP.scores[MP.poss]+=pts;
  G.net=1; G.rimShake=1;
  burst(RIM.x,RIM.y,isDunk?46:30,['#ffb020','#ffffff','#ff8a3d'],isDunk?230:170);
  mpSyncHUD();
}
function mpFinishShot(){
  if(ball.make){
    mpScore(ball.pts,false); SFX.swish();
    mpBig(ball.three?ball.pts+'ポイント！':'ナイスシュート！');
    ball.state='loose'; ball.t=0; ball.fx=RIM.x; ball.fy=RIM.y+6;
    ball.tx=RIM.x+(Math.random()*40-20); ball.ty=RIM.y+66;
    if(mpCheckWin()) return;
    mpEndPossessionFor('score',MP.poss,1.15);
  }else{
    SFX.rim(); G.rimShake=1; mpBig('はずれた！');
    ball.state='loose'; ball.t=0; ball.fx=ball.tx; ball.fy=ball.ty;
    ball.tx=clamp(ball.tx+(Math.random()*170-85),45,375);
    ball.ty=clamp(ball.ty+90+Math.random()*90,80,545);
    mpEndPossessionFor('miss',MP.poss,1.15);
  }
}
function mpFinishDunk(){
  var o=mpOff();
  for(var i=0;i<MP.count;i++){
    if(i===MP.poss) continue;
    var d=MP.players[i];
    if(d.fallen<=0&&d.z>20&&dist(d,o)<72){
      var chance=clamp(0.85-dist(d,o)/90,0.1,0.7);
      if(Math.random()<chance){
        ball.blocked=true; ball.state='loose'; ball.t=0;
        ball.fx=RIM.x; ball.fy=RIM.y;
        ball.tx=clamp(RIM.x+(Math.random()<0.5?-130:130),45,375); ball.ty=RIM.y+150;
        d.pose='block'; d.poseT=0.5; SFX.block(); G.shake=6; mpBig('BLOCK!');
        mpEndPossessionFor('block',i,1.2);
        return;
      }
    }
  }
  o.x=RIM.x+(o.x<RIM.x?-16:16); o.y=RIM.y+34;
  mpScore(dunkPoints(),true); SFX.dunk(); G.shake=8;
  ball.state='loose'; ball.t=0; ball.fx=RIM.x; ball.fy=RIM.y+8;
  ball.tx=RIM.x+(Math.random()*50-25); ball.ty=RIM.y+78;
  if(mpCheckWin()) return;
  mpEndPossessionFor('score',MP.poss,1.25);
}
/* --- 対戦の進行（ホスト）／表示の追従（ゲスト） --- */
function mpUpdate(dt){
  if(G.shake>0)G.shake=Math.max(0,G.shake-dt*26);
  if(G.net>0)G.net=Math.max(0,G.net-dt*2.2);
  if(G.rimShake>0)G.rimShake=Math.max(0,G.rimShake-dt*3);
  if(MP.bigT>0)MP.bigT-=dt;
  for(var i=particles.length-1;i>=0;i--){
    var pt=particles[i]; pt.t+=dt;
    pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.vy+=340*dt;
    if(pt.t>pt.life)particles.splice(i,1);
  }
  if(MP.role==='guest'){ mpGuestUpdate(dt); return; }
  if(MP.role!=='host'||MP.paused||MP.mode==='lobby'||MP.mode==='over') return;
  MP.inputs[MP.myId]=inputVector();
  MP.players.forEach(function(p){ physics(p,dt,mpOff()); });
  if(MP.mode==='check'){
    MP.timer-=dt; mpBallDribble(dt);
    if(MP.timer<=0){ MP.mode='play'; SFX.whistle(); mpSyncHUD(); }
  }else if(MP.mode==='dead'){
    MP.timer-=dt;
    if(ball.state==='loose') updateLoose(dt);
    if(MP.timer<=0) mpStartPossession(MP.nextPoss,MP.nextReason);
  }else if(MP.mode==='dunk'){
    var o=mpOff(); MP.timer-=dt;
    var t=1-clamp(MP.timer/0.62,0,1), ease=t*t*(3-2*t);
    o.x=MP.dunkFrom.x+(RIM.x+(MP.dunkFrom.x<RIM.x?-16:16)-MP.dunkFrom.x)*ease;
    o.y=MP.dunkFrom.y+(RIM.y+34-MP.dunkFrom.y)*ease;
    o.z=Math.sin(t*Math.PI)*74;
    o.face=RIM.x>=MP.dunkFrom.x?1:-1;
    ball.x=o.x+o.face*16; ball.y=o.y-66-o.z*0.4; ball.z=o.z+70;
    mpMoveDefenders(dt);
    if(MP.timer<=0){ o.z=0; mpFinishDunk(); }
  }else if(MP.mode==='shot'){
    var oo=mpOff(); MP.timer+=dt;
    if(ball.state==='held'){
      ball.x=oo.x+oo.face*8; ball.y=oo.y-52; ball.z=58+oo.z;
      if(MP.timer>=0.20){ ball.state='flight'; ball.t=0; ball.x=ball.fx; ball.y=ball.fy; ball.z=64; }
    }
    if(ball.state==='flight'){
      ball.t+=dt/ball.dur;
      var tt=clamp(ball.t,0,1);
      ball.x=ball.fx+(ball.tx-ball.fx)*tt;
      ball.y=ball.fy+(ball.ty-ball.fy)*tt;
      ball.z=64+Math.sin(tt*Math.PI)*(120+distXY(ball.fx,ball.fy,RIM)*0.22)-tt*64;
      ball.spin+=dt*9;
      if(MP.pendingBlock>0){ MP.pendingBlock-=dt; if(MP.pendingBlock<=0) mpBlockCheck(); }
      if(ball.t>=1&&MP.mode==='shot') mpFinishShot();
    }
    mpMoveDefenders(dt);
  }else if(MP.mode==='play'){
    MP.clock-=dt;
    if(MP.clock<=0){
      MP.clock=0; SFX.buzzer(); mpBig('時間切れ！');
      mpEndPossessionFor('clock',MP.poss,1.1);
      mpSyncHUD();
    }else{
      MP.players.forEach(function(p,id){ mpMovePlayer(p,MP.inputs[id],dt); });
      for(var a=0;a<MP.count;a++)for(var b=a+1;b<MP.count;b++) mpSeparate(a,b);
      mpBallDribble(dt);
      mpSyncClock();
    }
  }
  MP.sendT-=dt;
  if(MP.sendT<=0){ MP.sendT=MP.transport==='online'?0.1:0.05; mpSendState(false); }
}
function mpMovePlayer(p,iv,dt){
  if(!iv) iv={x:0,y:0,mag:0};
  if(p.fallen>0){ p.vx=0; p.vy=0; }
  else if(p.moveT>0){ applyDash(p,dt); }
  else{
    var sp=p.stumble>0?80:(p.z>0?60:224);
    p.vx=iv.x*iv.mag*sp; p.vy=iv.y*iv.mag*sp;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(Math.abs(p.vx)>14) p.face=p.vx>0?1:-1;
  }
  if(p.poseT<=0&&p.fallen<=0) p.pose=(p===mpOff()?'dribble':'defense');
  clampCourt(p);
}
function mpMoveDefenders(dt){
  MP.players.forEach(function(p,id){
    if(id!==MP.poss) mpMovePlayer(p,MP.inputs[id],dt);
  });
  for(var a=0;a<MP.count;a++)for(var b=a+1;b<MP.count;b++) mpSeparate(a,b);
}
function mpSeparate(a,b){
  var p=MP.players[a], q=MP.players[b];
  if(p.fallen>0||q.fallen>0) return;
  var d=dist(p,q);
  if(d<46&&d>0.01){
    var push=(46-d)/2, dx=(q.x-p.x)/d, dy=(q.y-p.y)/d;
    p.x-=dx*push; p.y-=dy*push; q.x+=dx*push; q.y+=dy*push;
    clampCourt(p); clampCourt(q);
  }
}
function mpGuestUpdate(dt){
  // 自分の操作をホストへ送る（変化時＋定期）
  MP.inputT-=dt;
  var iv=inputVector();
  var key=iv.x.toFixed(2)+','+iv.y.toFixed(2)+','+iv.mag.toFixed(2);
  if(key!==MP.lastInput||MP.inputT<=0){
    MP.lastInput=key; MP.inputT=0.2;
    mpSend({t:'input',x:iv.x,y:iv.y,mag:iv.mag});
  }
  // 自分の選手は先に動かして遅れを感じにくくし、他は状態へ寄せる
  var me=MP.players[MP.myId];
  if(me&&MP.mode==='play'&&!MP.paused){
    var sp=me.stumble>0?80:(me.z>0?60:224);
    if(me.fallen<=0&&me.moveT<=0){
      me.x+=iv.x*iv.mag*sp*dt; me.y+=iv.y*iv.mag*sp*dt;
      me.vx=iv.x*iv.mag*sp; me.vy=iv.y*iv.mag*sp;
      if(Math.abs(me.vx)>14) me.face=me.vx>0?1:-1;
      clampCourt(me);
    }
  }
  MP.players.forEach(function(p,i){
    var tg=MP.targets[i]; if(!tg) return;
    var k=i===MP.myId?0.25:0.45;
    p.x+=(tg.x-p.x)*k; p.y+=(tg.y-p.y)*k;
    p.z=tg.z; p.face=tg.face; p.pose=tg.pose;
    p.fallen=tg.fallen; p.stumble=tg.stumble; p.run=tg.run;
    p.vx=tg.vx; p.vy=tg.vy;
  });
  if(ball.state==='dribble') mpBallDribble(dt);
}
function mpDraw(){
  ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
  drawFloorBackdrop();
  ctx.translate(view.ox,view.oy); ctx.scale(view.s,view.s);
  if(G.shake>0) ctx.translate((Math.random()-0.5)*G.shake,(Math.random()-0.5)*G.shake);
  drawCourt(); drawHoopBack();
  var order=MP.players.map(function(p,i){ return {p:p,i:i}; })
    .sort(function(a,b){ return a.p.y-b.p.y; });
  var ballBehind=(ball.state==='dribble'||ball.state==='held');
  order.forEach(function(it){
    if(ballBehind&&MP.poss===it.i&&ball.state==='dribble') drawBall(ball.x,ball.y,ball.z,1);
    drawPlayer(it.p,mpName(it.i),
      {hasBall:MP.poss===it.i&&(MP.mode==='play'||MP.mode==='check'),
       ring:MP_COLORS[it.i].ring});
    if(ballBehind&&MP.poss===it.i&&ball.state==='held') drawBall(ball.x,ball.y,ball.z,1);
  });
  if(!ballBehind) drawBall(ball.x,ball.y,ball.z,1);
  drawHoopFront();
  particles.forEach(function(pt){
    ctx.globalAlpha=1-pt.t/pt.life; ctx.fillStyle=pt.c;
    ctx.beginPath(); ctx.arc(pt.x,pt.y,pt.r,0,Math.PI*2); ctx.fill();
  });
  ctx.globalAlpha=1;
  if(joy){
    ctx.strokeStyle='rgba(255,255,255,0.55)'; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.arc(joy.ox,joy.oy,42,0,Math.PI*2); ctx.stroke();
    var dx=joy.x-joy.ox, dy=joy.y-joy.oy, d=Math.sqrt(dx*dx+dy*dy);
    var cx=joy.ox+(d>42?dx/d*42:dx), cy=joy.oy+(d>42?dy/d*42:dy);
    ctx.fillStyle='rgba(255,176,32,0.85)';
    ctx.beginPath(); ctx.arc(cx,cy,19,0,Math.PI*2); ctx.fill();
  }
  if(MP.bigT>0){
    var a=clamp(MP.bigT/0.5,0,1);
    ctx.save(); ctx.translate(210,252);
    ctx.globalAlpha=a;
    ctx.font='900 '+(MP.big.length>10?38:46)+'px system-ui,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.lineWidth=9; ctx.strokeStyle='rgba(10,15,30,0.75)';
    ctx.strokeText(MP.big,0,0);
    ctx.fillStyle='#ffb020'; ctx.fillText(MP.big,0,0);
    ctx.restore(); ctx.globalAlpha=1;
  }
  if(MP.paused&&MP.started){
    ctx.fillStyle='rgba(8,12,24,0.55)'; ctx.fillRect(0,0,W,H);
    ctx.font='900 34px system-ui,sans-serif'; ctx.textAlign='center';
    ctx.fillStyle='#fff'; ctx.fillText('一時停止中',210,300);
  }
}
/* --- 対戦用HUD --- */
function mpSyncClock(){
  var c=Math.ceil(Math.max(0,MP.clock));
  if(el.clock.textContent!=String(c)) el.clock.textContent=c;
  el.clock.classList.toggle('low',c<=4&&MP.mode==='play');
  mpRefreshButtons();
}
function mpSyncHUD(){
  el.scoreYou.textContent=MP.scores[MP.myId]||0;
  var others=[];
  for(var i=0;i<MP.count;i++) if(i!==MP.myId) others.push(mpShortName(i)+' '+MP.scores[i]);
  el.scoreCpu.textContent=others.length?others.join(' / '):'0';
  el.scoreCpu.style.fontSize=others.length>1?'15px':'';
  document.querySelector('#cardYou .tname').textContent='あなた';
  document.querySelector('#cardCpu .tname').textContent=MP.count>2?'相手2人':'相手';
  el.roleYou.textContent=MP.poss===MP.myId?'● オフェンス':'ディフェンス';
  el.roleCpu.textContent=MP.poss===MP.myId?'ディフェンス':'● オフェンス';
  el.teamYou.classList.toggle('offense',MP.poss===MP.myId);
  el.teamCpu.classList.toggle('offense',MP.poss!==MP.myId);
  document.getElementById('btnPause').textContent=
    MP.role==='host'?(MP.paused?'再開':'一時停止'):'やめる';
  mpSyncClock(); mpRefreshButtons(true);
  bgmRefresh();
  adRefresh();
}
function mpRefreshButtons(force){
  var meOff=MP.poss===MP.myId, main,note,cls,sub,subNote;
  var me=MP.players[MP.myId];
  if(meOff&&me){
    var nearest=1e9;
    mpDefs().forEach(function(d){ nearest=Math.min(nearest,dist(me,d)); });
    var dunk=isDunkRange(me)&&nearest>34;
    main=dunk?'ダンク！':'シュート';
    note=dunk?'飛び込んで'+dunkPoints()+'ポイント':shotNote(me);
    cls=dunk?'primary dunk':'primary';
    sub='フェイク'; subNote='相手を跳ばせる';
  }else{
    main='ブロック'; note='跳んで止める'; cls='primary block';
    sub='スティール'; subNote='ボールを奪う';
  }
  var moveReady=MP.started&&MP.mode==='play'&&meOff&&me&&me.moveCool<=0&&me.fallen<=0;
  var key='mp'+main+note+sub+MP.mode+moveReady;
  if(!force&&key===hudCache) return;
  hudCache=key;
  el.mainLabel.textContent=main; el.mainNote.textContent=note;
  el.btnMain.className=cls;
  el.subLabel.textContent=sub; el.subNote.textContent=subNote;
  var dis=!MP.started||MP.mode==='lobby'||MP.mode==='over';
  el.btnMain.disabled=dis; el.btnSub.disabled=dis||MP.mode!=='play';
  moveBtns.forEach(function(b){ b.disabled=!moveReady; });
}
/* --- 通信（AndroidBtブリッジ） --- */
function mpSend(obj){
  if(MP.transport==='online'){ OnlineLink.send(obj); return; }
  if(window.AndroidBt&&AndroidBt.send) AndroidBt.send(JSON.stringify(obj));
}
function mpSendEvent(obj){ if(MP.role==='host') mpSend(obj); }
function mpSendTo(peer,obj){
  if(MP.transport==='online'){ OnlineLink.send(obj,peer); return; }
  if(window.AndroidBt&&AndroidBt.sendTo) AndroidBt.sendTo(peer||0,JSON.stringify(obj));
  else mpSend(obj);
}
function mpCloseTransport(){
  if(MP.transport==='online') OnlineLink.close();
  else if(window.AndroidBt&&AndroidBt.close) AndroidBt.close();
}
function mpSendState(force){
  if(MP.role!=='host') return;
  mpSend({t:'state',mode:MP.mode,poss:MP.poss,scores:MP.scores,
    clock:Math.round(MP.clock*10)/10,paused:MP.paused,winner:MP.winner,
    big:MP.bigT>0?MP.big:'',names:MP.names,count:MP.count,goal:GOAL,
    players:MP.players.map(function(p){
      return {x:Math.round(p.x),y:Math.round(p.y),z:Math.round(p.z),
        vx:Math.round(p.vx),vy:Math.round(p.vy),face:p.face,pose:p.pose,
        fallen:Math.round(p.fallen*10)/10,stumble:Math.round(p.stumble*10)/10,
        run:Math.round(p.run*10)/10};
    }),
    ball:{x:Math.round(ball.x),y:Math.round(ball.y),z:Math.round(ball.z),
      state:ball.state,spin:Math.round(ball.spin*10)/10}});
}
function mpApplyState(s){
  if(MP.count!==s.count){ MP.count=s.count; mpMakePlayers(s.count); }
  applyHostGoal(s.goal);
  MP.names=s.names||MP.names;
  MP.mode=s.mode; MP.poss=s.poss; MP.scores=s.scores;
  MP.clock=s.clock; MP.paused=!!s.paused; MP.winner=s.winner;
  if(s.big&&s.big!==MP.big){ MP.big=s.big; MP.bigT=1.05; }
  s.players.forEach(function(sp,i){
    MP.targets[i]=sp;
    var p=MP.players[i];
    if(Math.abs(p.x-sp.x)>90||Math.abs(p.y-sp.y)>90){ p.x=sp.x; p.y=sp.y; }
  });
  ball.x=s.ball.x; ball.y=s.ball.y; ball.z=s.ball.z;
  ball.state=s.ball.state; ball.spin=s.ball.spin;
  if(MP.mode==='over'&&document.getElementById('over').hidden) mpShowOver();
  if(MP.mode!=='over') document.getElementById('over').hidden=true;
  mpSyncHUD();
}
function mpStartMatch(count,names){
  MP.count=count; MP.names=names.slice();
  mpMakePlayers(count);
  MP.scores=[0,0,0]; MP.winner=-1; MP.paused=false; MP.started=true;
  particles=[];
  document.getElementById('overlay').hidden=true;
  document.getElementById('over').hidden=true;
  document.getElementById('btLobby').hidden=true;
  adRefresh();
  document.getElementById('btnPause').textContent='一時停止';
  if(MP.role==='host'){
    GOAL=goalSetting; syncGoalUI();
    mpSend({t:'start',count:count,names:MP.names,goal:GOAL});
    mpStartPossession(0,'対戦開始！ あなたのオフェンス');
    mpSendState(true);
  }else{
    MP.mode='check'; mpResetPositions(); mpSyncHUD();
    banner('対戦開始！',1150);
  }
  SFX.whistle();
}
function mpRestartRequest(){
  if(MP.role==='host'&&MP.count>=2) mpStartMatch(MP.count,MP.names);
  else banner('もう一試合はホストが始めます',1200);
}
function mpPauseRequest(btn){
  if(MP.role!=='host'){ mpLeave('対戦をやめました'); return; }
  MP.paused=!MP.paused;
  btn.textContent=MP.paused?'再開':'一時停止';
  bgmRefresh();
  mpSendState(true);
}
function mpLeave(message){
  MP.active=false; MP.role=null; MP.started=false; MP.mode='lobby';
  mpCloseTransport();
  document.getElementById('btLobby').hidden=true;
  document.getElementById('over').hidden=true;
  document.getElementById('overlay').hidden=false;
  adRefresh();
  el.scoreCpu.style.fontSize='';
  document.querySelector('#cardCpu .tname').textContent='CPU';
  GOAL=goalSetting; syncGoalUI();
  G=newGame(); resetPositions(); syncHUD(); bgmRefresh();
  if(message) banner(message,1800);
}
/* --- 部屋画面 --- */
var btDevices={};
function btSetStatus(text){ document.getElementById('btStatus').textContent=text; }
function btRenderPlayers(){
  var ul=document.getElementById('btPlayers');
  ul.innerHTML='';
  MP.names.forEach(function(n,i){
    var li=document.createElement('li');
    li.textContent=(i===MP.myId?'あなた':n)+(i===0?'（ホスト）':'');
    ul.appendChild(li);
  });
  document.getElementById('btPlayersHead').hidden=MP.names.length===0;
  var start=document.getElementById('btnBtStart');
  start.hidden=MP.role!=='host';
  var ready=MP.count>=2;
  for(var i=0;i<MP.count;i++) if(!MP.names[i]) ready=false; // 枠の空きがある間は始めない
  start.disabled=!ready;
  start.textContent=!ready?'参加者を待っています':'対戦を始める（'+MP.count+'人）';
}
function btRenderDevices(){
  var box=document.getElementById('btDevices');
  box.innerHTML='';
  Object.keys(btDevices).forEach(function(addr){
    var d=btDevices[addr];
    var b=document.createElement('button');
    b.type='button';
    b.textContent=(d.name||'名前のないスマホ')+' につなぐ';
    b.addEventListener('click',function(){
      btSetStatus('つないでいます… 相手の画面で許可が出たら押してください。');
      if(window.AndroidBt&&AndroidBt.connect) AndroidBt.connect(addr);
    });
    box.appendChild(b);
  });
}
function openLobby(online){
  document.getElementById('btLobby').hidden=false;
  document.getElementById('onlineBox').hidden=!online;
  document.getElementById('btBox').hidden=online;
  document.getElementById('lobbyTitle').textContent=online?'オンライン対戦':'Bluetooth対戦';
}
document.getElementById('btnBt').addEventListener('click',function(){
  audio();
  openLobby(false);
  btSetStatus('近くのスマホと対戦します。どちらか選んでください。');
  btDevices={}; btRenderDevices(); btRenderPlayers();
});
document.getElementById('btnBtHost').addEventListener('click',function(){
  if(!window.AndroidBt){ btSetStatus('この端末ではBluetooth対戦を使えません。1人プレイはそのまま遊べます。'); return; }
  MP.active=true; MP.role='host'; MP.transport='bt'; MP.myId=0; MP.count=1;
  GOAL=goalSetting; syncGoalUI();
  MP.names=['プレイヤー1']; btRenderPlayers();
  btSetStatus('部屋を作っています… 参加する人に、このスマホを選んでもらってください。');
  AndroidBt.host();
});
document.getElementById('btnBtJoin').addEventListener('click',function(){
  if(!window.AndroidBt){ btSetStatus('この端末ではBluetooth対戦を使えません。1人プレイはそのまま遊べます。'); return; }
  MP.active=true; MP.role='guest'; MP.transport='bt'; MP.count=0; MP.names=[]; btRenderPlayers();
  btDevices={}; btRenderDevices();
  btSetStatus('近くのスマホを探しています… 部屋を作った人のスマホを選んでください。');
  AndroidBt.scan();
});
document.getElementById('btnBtStart').addEventListener('click',function(){
  if(MP.role!=='host'||MP.count<2) return;
  for(var i=0;i<MP.count;i++) if(!MP.names[i]) return;
  mpStartMatch(MP.count,MP.names);
});
document.getElementById('btnBtClose').addEventListener('click',function(){
  if(MP.started) mpLeave('対戦をやめました');
  else{
    MP.active=false; MP.role=null;
    mpCloseTransport();
    document.getElementById('btLobby').hidden=true;
  }
});
/* Android側からの通知と、相手からのメッセージ */
window.__btEvent=function(type,json){
  var d={};
  try{ d=JSON.parse(json||'{}'); }catch(e){ /* ignore */ }
  if(type==='device'){
    if(d.address){ btDevices[d.address]=d; btRenderDevices(); }
  }else if(type==='status'){
    btSetStatus(d.message||'');
  }else if(type==='error'){
    btSetStatus(d.message||'つなげませんでした。もう一度試してください。');
  }else if(type==='peerJoined'){
    // ホスト側: ゲストが来た。番号（オンラインは枠番号＝選手番号）と参加者一覧を渡す
    var id=(typeof d.id==='number')?d.id:MP.count;
    if(id<1||id>2||MP.names[id]) return;
    MP.names[id]=d.name||('相手'+id);
    MP.count=Math.min(3,Math.max(MP.count,id+1));
    btRenderPlayers();
    btSetStatus(MP.count+'人集まりました。'+(MP.count<3?'もう1人待つか、':'')+'「対戦を始める」を押してください。');
    mpSendTo(d.peer,{t:'welcome',id:id,count:MP.count,names:MP.names,goal:goalSetting});
  }else if(type==='connected'){
    btSetStatus('つながりました。ホストが始めるのを待っています…');
  }else if(type==='peerLeft'||type==='disconnected'){
    if(MP.started) mpLeave('相手との接続が切れました');
    else if(typeof d.id==='number'&&MP.names[d.id]){
      delete MP.names[d.id];
      MP.count=1;
      for(var i=1;i<3;i++) if(MP.names[i]) MP.count=i+1;
      btRenderPlayers();
      btSetStatus('参加者が退出しました。参加を待っています…');
    }else btSetStatus('接続が切れました。もう一度試してください。');
  }else if(type==='message'){
    var m={};
    try{ m=JSON.parse(d.data||'{}'); }catch(e){ return; }
    mpOnMessage(m,d.from);
  }
};
function mpOnMessage(m,from){
  if(MP.role==='host'){
    var id=(typeof from==='number')?from:1;
    if(m.t==='input'&&MP.inputs[id]){
      MP.inputs[id]={x:m.x||0,y:m.y||0,mag:clamp(m.mag||0,0,1)};
    }else if(m.t==='action'){
      mpAction(id,m.a||'');
    }
  }else if(MP.role==='guest'){
    if(m.t==='welcome'){
      MP.myId=m.id; MP.count=m.count; MP.names=m.names||[];
      applyHostGoal(m.goal);
      btRenderPlayers();
      btSetStatus('部屋に入りました。ホストが始めるのを待っています…');
    }else if(m.t==='start'){
      MP.started=true;
      applyHostGoal(m.goal);
      mpStartMatch(m.count,m.names||[]);
    }else if(m.t==='state'){
      if(!MP.started){ MP.started=true; document.getElementById('btLobby').hidden=true;
        document.getElementById('overlay').hidden=true; }
      mpApplyState(m);
    }else if(m.t==='banner'){
      banner(mpName(m.poss||0)+'のオフェンス',1150);
    }
  }
}

/* --- オンライン対戦（Firebase Realtime Database REST/SSE） ---
   Play Gamesのリアルタイム対戦APIは2020-03-31に終了し新規利用不可のため、
   Googleが代替として案内するFirebase Realtime Databaseを使う設計。
   ONLINE_CONFIG が空ならボタン自体を表示しない（未設定で誤動作させない）。
   部屋コード6桁、ホスト判定、2〜3人（攻撃1人・守備最大2人）。
   交代ルールはBluetoothと同じ（スティール／ブロックは止めた本人、
   それ以外は順番。2人の得点だけ得点者が続ける）。
   データ配置: /rooms/{code}/meta, guests/{1|2}（枠＝選手番号）,
   down（全員宛て）, down{1|2}（個別宛て＝welcome等）,
   up{1|2}（各ゲスト→ホスト）。Bluetooth対戦は従来どおり。 */
var ONLINE_CONFIG={databaseURL:'https://the-basketball-k3286-default-rtdb.asia-southeast1.firebasedatabase.app',apiKey:'AIzaSyBvctcEaUht807qZ2-g4jZCSfqZN8XT7rw'};
var OnlineLink={
  code:'',token:'',uid:'',seq:0,lastSeq:{},sources:[],closed:true,
  slot:0,joinedSlots:{}, // guest: 自分の枠 / host: 参加済みの枠
  configured:function(){ return !!(ONLINE_CONFIG.databaseURL&&ONLINE_CONFIG.apiKey); },
  base:function(){ return ONLINE_CONFIG.databaseURL.replace(/\/$/,''); },
  auth:function(){
    if(this.token) return Promise.resolve(this.token);
    var self=this;
    return fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+
      encodeURIComponent(ONLINE_CONFIG.apiKey),{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})})
      .then(function(r){ if(!r.ok) throw new Error('auth'); return r.json(); })
      .then(function(d){ self.token=d.idToken; self.uid=d.localId; return self.token; });
  },
  req:function(method,path,body){
    var self=this;
    return this.auth().then(function(t){
      return fetch(self.base()+path+'.json?auth='+encodeURIComponent(t),{
        method:method,headers:{'Content-Type':'application/json'},
        body:body===undefined?undefined:JSON.stringify(body)});
    }).then(function(r){ if(!r.ok) throw new Error('db '+r.status); return r.json(); });
  },
  listen:function(path,onValue){
    var self=this;
    this.auth().then(function(t){
      if(self.closed) return;
      var es=new EventSource(self.base()+path+'.json?auth='+encodeURIComponent(t));
      self.sources.push(es);
      ['put','patch'].forEach(function(ev){
        es.addEventListener(ev,function(e){
          try{ var d=JSON.parse(e.data); onValue(d.data,d.path); }catch(_){ }
        });
      });
      es.onerror=function(){ if(!self.closed) btSetStatus('オンライン接続が不安定です。通信環境を確認してください。'); };
    }).catch(function(){ btSetStatus('オンライン対戦に接続できませんでした。'); });
  },
  makeCode:function(){
    var c=''; for(var i=0;i<6;i++) c+=Math.floor(Math.random()*10); return c;
  },
  host:function(){
    var self=this; this.closed=false; this.code=this.makeCode();
    this.seq=0; this.lastSeq={}; this.slot=0; this.joinedSlots={};
    btSetStatus('部屋コードを作成しています…');
    this.req('PUT','/rooms/'+this.code,
      {meta:{host:this.uid,goal:goalSetting,created:Date.now()},guests:null})
    .then(function(){
      btSetStatus('部屋コードは '+self.code+' です。相手（最大2人）に伝えて、入力してもらってください。');
      [1,2].forEach(function(slot){
        self.listen('/rooms/'+self.code+'/guests/'+slot,function(v){
          if(v&&v.uid&&!self.joinedSlots[slot]){
            self.joinedSlots[slot]=v.uid;
            window.__btEvent('peerJoined',JSON.stringify(
              {name:'オンラインの相手'+slot,peer:slot,id:slot}));
          }else if(!v&&self.joinedSlots[slot]){
            delete self.joinedSlots[slot];
            window.__btEvent('peerLeft',JSON.stringify({id:slot}));
          }
        });
        self.listen('/rooms/'+self.code+'/up'+slot,function(v){ self.onMessage(v,slot); });
      });
    }).catch(function(){ btSetStatus('部屋を作れませんでした。通信環境を確認して、もう一度試してください。'); });
  },
  join:function(code){
    var self=this; this.closed=false; this.code=code;
    this.seq=0; this.lastSeq={}; this.slot=0;
    btSetStatus('部屋 '+code+' につないでいます…');
    this.req('GET','/rooms/'+code+'/meta').then(function(meta){
      if(!meta) throw new Error('no room');
      return self.claimSlot(code);
    }).then(function(slot){
      self.slot=slot;
      btSetStatus('つながりました。ホストが始めるのを待っています…');
      self.listen('/rooms/'+code+'/down',function(v){ self.onMessage(v,0); });
      self.listen('/rooms/'+code+'/down'+slot,function(v){ self.onMessage(v,0); });
    }).catch(function(e){
      btSetStatus(e&&e.message==='full'
        ? 'その部屋は満員です（3人まで）。別の部屋コードを入力してください。'
        : 'その部屋コードが見つかりません。コードを確認して、もう一度試してください。');
    });
  },
  // 空き枠（1→2の順）を取る。書き込み後に読み戻して自分のuidか確かめる
  // （同時参加で上書きされたら、もう一方の枠を試す）。
  claimSlot:function(code){
    var self=this;
    return this.req('GET','/rooms/'+code+'/guests').then(function(guests){
      guests=guests||{};
      var free=[1,2].filter(function(s){ return !(guests[s]&&guests[s].uid); });
      if(!free.length) throw new Error('full');
      var trySlot=function(i){
        if(i>=free.length) throw new Error('full');
        var slot=free[i];
        return self.req('PUT','/rooms/'+code+'/guests/'+slot,
          {uid:self.uid,joined:Date.now()})
        .then(function(){ return self.req('GET','/rooms/'+code+'/guests/'+slot); })
        .then(function(v){
          if(v&&v.uid===self.uid) return slot;
          return trySlot(i+1);
        });
      };
      return trySlot(0);
    });
  },
  onMessage:function(v,from){
    if(!v||typeof v!=='object'||!v.msg) return;
    var ch=v.ch||'';
    if(v.seq!==undefined){ if(this.lastSeq[ch]>=v.seq) return; this.lastSeq[ch]=v.seq; }
    mpOnMessage(v.msg,from);
  },
  // peer指定あり＝その選手だけに届く個別宛て（welcome等）。なし＝全員宛て
  send:function(obj,peer){
    if(this.closed||!this.code) return;
    var ch=MP.role==='host'
      ? (peer?'down'+peer:'down')
      : 'up'+(this.slot||MP.myId||1);
    this.seq++;
    // 送信失敗は次の状態送信で回復する（stateは定期送信）ため画面は止めない
    this.req('PUT','/rooms/'+this.code+'/'+ch,
      {seq:this.seq,from:MP.role,ch:ch,msg:obj}).catch(function(){});
  },
  close:function(){
    this.closed=true;
    this.sources.forEach(function(es){ try{es.close();}catch(_){} });
    this.sources=[];
    if(this.code&&MP.role==='guest'&&this.slot)
      this.req('DELETE','/rooms/'+this.code+'/guests/'+this.slot).catch(function(){});
    if(this.code&&MP.role==='host')
      this.req('DELETE','/rooms/'+this.code).catch(function(){});
    this.code=''; this.slot=0; this.joinedSlots={};
  }
};
(function(){
  var btn=document.getElementById('btnOnline');
  if(!btn) return;
  if(!OnlineLink.configured()){ btn.hidden=true; return; }
  btn.hidden=false;
  btn.addEventListener('click',function(){
    audio();
    openLobby(true);
    btSetStatus('オンライン対戦（2〜3人）です。部屋を作るか、部屋コードを入力してください。');
    btDevices={}; btRenderDevices(); MP.names=[]; btRenderPlayers();
  });
  document.getElementById('btnOnlineHost').addEventListener('click',function(){
    MP.active=true; MP.role='host'; MP.transport='online'; MP.myId=0; MP.count=1;
    GOAL=goalSetting; syncGoalUI(); MP.names=['プレイヤー1']; btRenderPlayers();
    OnlineLink.host();
  });
  document.getElementById('btnOnlineJoin').addEventListener('click',function(){
    var code=(document.getElementById('onlineCode').value||'').replace(/\D/g,'');
    if(code.length!==6){ btSetStatus('部屋コードは6桁の数字です。'); return; }
    MP.active=true; MP.role='guest'; MP.transport='online'; MP.count=0; MP.names=[]; btRenderPlayers();
    OnlineLink.join(code);
  });
})();

/* レンダーテスト用フック */
window.__online={link:OnlineLink,config:ONLINE_CONFIG};
window.__mp={
  state:function(){ return {active:MP.active,role:MP.role,myId:MP.myId,
    count:MP.count,transport:MP.transport,mode:MP.mode,poss:MP.poss,scores:MP.scores.slice(),goal:GOAL,goalSetting:goalSetting,
    clock:Math.round(MP.clock),names:MP.names.slice(),
    players:MP.players.map(function(p){ return {x:Math.round(p.x),y:Math.round(p.y),
      pose:p.pose,fallen:p.fallen>0}; })}; },
  hostStart:function(count){ MP.active=true; MP.role='host'; MP.myId=0;
    MP.names=['あなた','相手1','相手2'].slice(0,count); mpStartMatch(count,MP.names); },
  setupOnline:function(role,count){ MP.active=true; MP.role=role; MP.transport='online';
    MP.myId=role==='host'?0:MP.myId; MP.count=count; MP.started=false;
    MP.names=['プレイヤー1','オンラインの相手1','オンラインの相手2'].slice(0,count);
    btRenderPlayers(); },
  action:mpAction,
  checkWin:mpCheckWin,
  setInput:function(id,x,y,mag){ MP.inputs[id]={x:x,y:y,mag:mag}; },
  setPlayer:function(id,x,y){ var p=MP.players[id]; if(p){ p.x=x; p.y=y; } },
  forceScore:function(id,pts){ MP.poss=id; MP.mode='play'; mpScore(pts,false);
    mpEndPossessionFor('score',id,0.01); },
  endFor:function(kind,actor){ MP.mode='play'; mpEndPossessionFor(kind,actor,0.01); },
  nextPossession:mpNextPossession,
  applyState:mpApplyState,
  snapshot:function(){ var keep=MP.role; MP.role='host';
    var out=null; var old=window.AndroidBt;
    window.AndroidBt={send:function(s){ out=JSON.parse(s); }};
    mpSendState(true); window.AndroidBt=old; MP.role=keep; return out; }
};
