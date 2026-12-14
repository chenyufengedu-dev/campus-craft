const ICON_NAME_SET = new Set(window.ICON_NAMES || []);
function resolveElementIcon(el, allowSticker = true) {
  const mapped = allowSticker ? (window.PRESET_ICON_MAP || {})[el.name] : null;
  const icon = allowSticker && typeof el.icon === 'string' && ICON_NAME_SET.has(el.icon) ? el.icon : mapped;
  if (icon && ICON_NAME_SET.has(icon)) {
    const file = encodeURIComponent(icon) + '.webp';
    return { kind: 'sticker', icon, src: 'assets/icons/256/' + file, srcset: 'assets/icons/128/' + file + ' 128w, assets/icons/256/' + file + ' 256w' };
  }
  return { kind: 'emoji', icon: el.emoji || '✨', emoji: el.emoji || '✨' };
}
function loadIconImage(visual) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = visual.src;
  });
}
// 按卡片实际会用的尺寸预加载（srcset 与卡片一致，命中同一缓存）
function preloadIcon(el, size = 64) {
  const v = resolveElementIcon(el);
  if (v.kind === 'emoji') return Promise.resolve();
  return new Promise(resolve => {
    const img = new Image(); img.decoding = 'async';
    img.onload = img.onerror = () => resolve();
    if (v.srcset) { img.sizes = size + 'px'; img.srcset = v.srcset; }
    img.src = v.src;
  });
}
// 空闲时把全部预设图标先拉下来，合成预设组合时图标立刻出现
window.addEventListener('load', () => setTimeout(() => {
  const names = Object.keys(window.PRESET_ICON_MAP || {});
  let i = 0; const next = () => { for (let k = 0; k < 4 && i < names.length; k++) preloadIcon({ name: names[i++] }); if (i < names.length) setTimeout(next, 400); };
  next();
}, 3000));
function renderElementIcon(container, el, allowSticker = true, size = 64) {
  const visual = resolveElementIcon(el, allowSticker);
  container.replaceChildren();
  if (visual.kind === 'emoji') {
    const span = document.createElement('span');
    span.className = 'e-icon e-emoji';
    span.textContent = visual.emoji;
    container.appendChild(span);
    return visual;
  }
  const img = document.createElement('img');
  img.className = 'e-icon';
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  img.draggable = false;
  img.decoding = 'async';
  img.dataset.name = el.name;
  img.dataset.icon = visual.icon;
  img.src = visual.src;
  img.srcset = visual.srcset;
  img.sizes = size + 'px';
  img.addEventListener('error', () => {
    renderElementIcon(container, el, false, size);
  }, { once: true });
  container.appendChild(img);
  return visual;
}
async function loadElementIconImage(el) {
  const visual = resolveElementIcon(el);
  if (visual.kind === 'emoji') return { visual, image: null };
  try { return { visual, image: await loadIconImage(visual) }; }
  catch { return { visual: resolveElementIcon(el, false), image: null }; }
}
const canvas = document.getElementById('canvas');
const bar = document.getElementById('bar');
const drawerGrid = document.getElementById('drawerGrid');
const drawerSearch = document.getElementById('drawerSearch');
const ownedCount = document.getElementById('ownedCount');
const hint = document.getElementById('hint');
const goalLabel = document.getElementById('goalLabel');
const goalText = document.getElementById('goalText');
const goalHelp = document.getElementById('goalHelp');
let goalTimer = null;
const toastEl = document.getElementById('toast');
const clearBtn = document.getElementById('clear');
const routesEl = document.getElementById('routes');
const routesBody = document.getElementById('routesBody');
const routesToggle = document.getElementById('routesToggle');
const endingOverlay = document.getElementById('endingOverlay');
const certEmoji = document.getElementById('certEmoji');
const certTitle = document.getElementById('certTitle');
const certName = document.getElementById('certName');
const certSteps = document.getElementById('certSteps');
const certNick = document.getElementById('certNick');
const certKeywords = document.getElementById('certKeywords');
const certComment = document.getElementById('certComment');
const certSign = document.getElementById('certSign');
const certMascot = document.getElementById('certMascot');
const certSeal = document.getElementById('certSeal');
const certBg = document.getElementById('certBg');
const certTag = document.getElementById('certTag');
const certStatus = document.getElementById('certStatus');
let endingFocus = null;
const certSave = document.getElementById('certSave');
const certContinue = document.getElementById('certContinue');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = document.getElementById('stage');
const sceneSky = document.getElementById('sceneSky');
const sceneStars = document.getElementById('sceneStars');
const sceneSun = document.getElementById('sceneSun');
const sceneMoon = document.getElementById('sceneMoon');
const sceneBird = document.getElementById('sceneBird');
const sceneCity = document.getElementById('sceneCity');
const sceneRain = document.getElementById('sceneRain');
const sceneBeam = document.getElementById('sceneBeam');
const sceneCalM = document.getElementById('sceneCalM');
const sceneCalD = document.getElementById('sceneCalD');
const sceneClock = document.getElementById('sceneClock');
const scenePhone = document.getElementById('scenePhone');
const sceneMsg = document.getElementById('sceneMsg');
const DESKTOP_MESSAGES = [
  '室友：帮我带份饭🙏', '班群：明天交实验报告', '妈：钱够花吗', '辅导员：今晚查寝',
  '外卖：您的订单已送达', '室友：快回来开黑', '学习通：您有一项作业即将截止',
];
const SCENE_FEEDBACK = window.SCENE_FEEDBACK;
const SCENE_GRAFFITI = window.SCENE_GRAFFITI;
const SCENE_REPORT = window.SCENE_REPORT;
const SCENE_ACADEMIC = window.SCENE_ACADEMIC;
const academicSemesterEl = document.getElementById('academicSemester');
const academicCreditsEl = document.getElementById('academicCredits');
const academicTasksEl = document.getElementById('academicTasks');
const sceneMascot = document.getElementById('sceneMascot');
const sceneSeniorBubble = document.getElementById('sceneSeniorBubble');
const sceneSeniorSay = document.getElementById('sceneSeniorSay');
const sceneRankNote = document.getElementById('sceneRankNote');
let seniorSayTimer = null, seniorRankTimer = null, seniorRankIndex = -1;
const seniorMascotImg = document.createElement('img');
seniorMascotImg.alt = '';
seniorMascotImg.draggable = false;
seniorMascotImg.decoding = 'async';
sceneMascot.replaceChildren(seniorMascotImg);
function setSeniorMascot(emotion = 'proud') {
  const file = SCENE_FEEDBACK.mascots[emotion] || SCENE_FEEDBACK.mascots.proud;
  const src = SCENE_FEEDBACK.mascotBase + file;
  if (seniorMascotImg.getAttribute('src') !== src) {
    seniorMascotImg.dataset.emotion = emotion;
    seniorMascotImg.src = src;
  }
}
setSeniorMascot();
sceneSeniorBubble.querySelector('.name').textContent = SCENE_FEEDBACK.name;
function seniorTalk(text, keep = false, emotion = 'proud') {
  if (typeof text !== 'string' || !text) return;
  setSeniorMascot(emotion);
  clearTimeout(seniorRankTimer);
  seniorRankTimer = null;
  sceneSeniorSay.textContent = text;
  sceneSeniorBubble.classList.remove('hide');
  sceneMascot.classList.remove('talk');
  if (!reduceMotion) { void sceneMascot.offsetWidth; sceneMascot.classList.add('talk'); }
  clearTimeout(seniorSayTimer);
  if (!keep) seniorSayTimer = setTimeout(() => sceneSeniorBubble.classList.add('hide'), SCENE_FEEDBACK.bubbleMs);
}
function seniorGreeting(hour, minute) {
  if (hour >= 23 || hour < 5) return SCENE_FEEDBACK.greetings.late;
  if (hour === 7 && minute >= 30) return SCENE_FEEDBACK.greetings.beforeClass;
  if (hour >= 5 && hour < 9) return SCENE_FEEDBACK.greetings.early;
  if (hour >= 11 && hour < 13) return SCENE_FEEDBACK.greetings.meal;
  if (hour >= 17 && hour < 19) return SCENE_FEEDBACK.greetings.evening;
  return SCENE_FEEDBACK.greetings.default;
}
function seniorDiscoveryLine(name, isFirst) {
  if (isFirst) return SCENE_FEEDBACK.first;
  if (SCENE_FEEDBACK.sad.includes(name) && SCENE_FEEDBACK.comfort[name]) return SCENE_FEEDBACK.comfort[name];
  return SCENE_FEEDBACK.roast[Math.floor(Math.random() * SCENE_FEEDBACK.roast.length)];
}
function seniorHourLine(hour) {
  return SCENE_FEEDBACK.hours[hour] || SCENE_FEEDBACK.hours.default;
}
function deskTalk(kind) {
  const lines = SCENE_FEEDBACK.desk?.[kind];
  if (!lines?.length) return;
  const line = lines[Math.floor(Math.random() * lines.length)];
  const emotion = kind === 'paper' ? 'comfort' : (kind === 'clock' && (sceneHour >= 23 || sceneHour < 5)) ? 'sleepy' : 'proud';
  seniorTalk(line, false, emotion);
}
document.querySelectorAll('.obj[data-desk]').forEach(el => {
  el.addEventListener('click', () => {
    if (el.dataset.desk !== 'phone') { deskTalk(el.dataset.desk); return; }
    advancePhoneMessage();
    if (!scenePhone.classList.contains('ring') && !phoneQueue.length && lastPhoneMessage) {
      phoneQueue.push(lastPhoneMessage);
      showNextPhoneMessage();
    }
  });
});
function updateSeniorRank(silent = false) {
  const index = academicSemester;
  if (index === seniorRankIndex) return null;
  const upgraded = seniorRankIndex >= 0 && index > seniorRankIndex;
  seniorRankIndex = index;
  const rank = SCENE_ACADEMIC.semesters[index];
  sceneRankNote.textContent = rank ? rank.label : '🎓 优秀毕业生';
  if (upgraded && !silent) {
    sceneRankNote.classList.remove('up'); void sceneRankNote.offsetWidth; sceneRankNote.classList.add('up');
    playTone(660, 'triangle');
    setTimeout(() => playTone(990, 'triangle'), 120);
    return rank ? rank.line : SCENE_ACADEMIC.graduation.line;
  }
  return null;
}
const SCENE_SKY = [[0,"#0d1433","#1b2350"],[4.5,"#1b2350","#3a3566"],[5.8,"#f0a07a","#7d6ca8"],[7,"#ffd9a8","#9fd0f0"],[9,"#bfe6ff","#7cc3f2"],[15,"#c6e8ff","#86c7f0"],[17,"#ffd08a","#f3a66b"],[18.3,"#f08a5d","#7a5a9a"],[19.3,"#3a3f74","#262a55"],[21,"#141a3d","#1b2350"],[24,"#0d1433","#1b2350"]];
function sceneHex(h) { return [1,3,5].map(i => parseInt(h.slice(i,i+2),16)); }
function sceneMix(a,b,t) {
  const x = sceneHex(a), y = sceneHex(b);
  return 'rgb(' + x.map((v,i) => Math.round(v + (y[i]-v)*t)).join(',') + ')';
}
function sceneSkyAt(h) {
  for (let i=0; i<SCENE_SKY.length-1; i++) {
    const a=SCENE_SKY[i], b=SCENE_SKY[i+1];
    if (h>=a[0] && h<=b[0]) {
      const t=(h-a[0])/(b[0]-a[0]);
      return [sceneMix(a[1],b[1],t),sceneMix(a[2],b[2],t)];
    }
  }
  return ["#0d1433","#1b2350"];
}
const sceneLights = [];
[[16,46,2],[22,58,3],[12,36,2],[20,52,3],[14,40,2]].forEach((b,i) => {
  const d=document.createElement('div'); d.className='bld';
  d.style.width=b[0]+'%'; d.style.height=b[1]+'px'; d.style.setProperty('--c',b[2]);
  const rows=Math.floor((b[1]-8)/9);
  for (let k=0; k<rows*b[2]; k++) {
    const w=document.createElement('i'); w.dataset.r=Math.random(); d.appendChild(w); sceneLights.push(w);
  }
  sceneCity.appendChild(d);
  if (i===1 || i===3) {
    const t=document.createElement('div'); t.className='tree'; sceneCity.appendChild(t);
  }
});
const sceneRaining = Math.random() < .15;
sceneRain.classList.toggle('on', sceneRaining);
let sceneHour = 0, lastSceneHour = null;
function sceneFmt(h) {
  const hh=Math.floor(h), mm=Math.floor((h-hh)*60);
  return String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
}
function updateSceneTime() {
  const now=new Date(), h=now.getHours()+now.getMinutes()/60;
  sceneHour=h;
  const [top,bot]=sceneSkyAt(h);
  sceneSky.style.background=`linear-gradient(${top},${bot})`;
  const night=h<6 || h>=19;
  stage.classList.toggle('night',night);
  BGM.switchTo(night ? 'night' : 'day');
  const dayP=(h-5.8)/(18.8-5.8);
  if (dayP>=0 && dayP<=1) {
    sceneSun.style.opacity=1;
    sceneSun.style.left=(8+dayP*84)+'%';
    sceneSun.style.top=(78-Math.sin(dayP*Math.PI)*62)+'%';
  } else sceneSun.style.opacity=0;
  const nP=h>=19 ? (h-19)/10.5 : (h<5.5 ? (h+5)/10.5 : -1);
  if (nP>=0 && nP<=1) {
    sceneMoon.style.opacity=1;
    sceneMoon.style.left=(10+nP*80)+'%';
    sceneMoon.style.top=(72-Math.sin(nP*Math.PI)*58)+'%';
  } else sceneMoon.style.opacity=0;
  sceneStars.style.opacity=night ? Math.min(1,h>=19 ? (h-19)/1.2 : (5.8-h)/1) : 0;
  const bc=night ? '#2c2a45' : (h<7 || h>17.5 ? '#7b6a8f' : '#9a8fb0');
  sceneCity.querySelectorAll('.bld').forEach(b => b.style.setProperty('--bldc',bc));
  let rate=0;
  if (h>=18.5 && h<23) rate=.65;
  else if (h>=23 || h<1) rate=.3;
  else if (h>=1 && h<5) rate=.06;
  else if (h>=5 && h<6.5) rate=.15;
  sceneLights.forEach(w => w.classList.toggle('lit',+w.dataset.r<rate));
  if (dayP>.03 && dayP<.97) {
    sceneBeam.style.opacity=(Math.sin(dayP*Math.PI)*.9+.1).toFixed(2);
    sceneBeam.style.left=(78-dayP*80)+'%';
    sceneBeam.style.filter=dayP>.75 ? 'sepia(.6) saturate(2) hue-rotate(-20deg)' : 'none';
  } else sceneBeam.style.opacity=0;
  const hour = Math.floor(h);
  if (lastSceneHour !== null && hour !== lastSceneHour) seniorBell(hour);
  lastSceneHour = hour;
  sceneClock.textContent=sceneFmt(h);
  sceneCalM.textContent=(now.getMonth()+1)+'月';
  sceneCalD.textContent=now.getDate();
}
function playTone(f,type='sine',v=.18,dur) {
  if (muted || !audioUnlocked) return;
  try {
    const actx=window._sceneAudio || (window._sceneAudio=new (window.AudioContext||window.webkitAudioContext)());
    const o=actx.createOscillator(), g=actx.createGain();
    o.type=type; o.frequency.setValueAtTime(f,actx.currentTime);
    if (!dur) o.frequency.exponentialRampToValueAtTime(f*1.8,actx.currentTime+.1);
    const d=dur||.3;
    g.gain.setValueAtTime(v,actx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+d);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime+d+.01);
  } catch {}
}
function seniorBell(hour) {
  [784,659,523].forEach((f,i) => setTimeout(() => playTone(f,'sine',.12,.5),i*260));
  seniorTalk(seniorHourLine(hour), false, hour === 0 || hour >= 23 || hour < 5 ? 'sleepy' : 'proud');
}
const phoneQueue = [];
let phoneCurrent = null, phoneActive = false, lastPhoneMessage = '';
function phoneBlocked() {
  return !!document.querySelector('dialog[open]')
    || document.getElementById('discoveryOverlay').classList.contains('show')
    || document.getElementById('endingOverlay').classList.contains('show')
    || document.getElementById('catalogOverlay').classList.contains('show');
}
function hidePhoneMessage() {
  clearTimeout(scenePhone._t);
  clearTimeout(scenePhone._next);
  scenePhone.classList.remove('ring');
}
function showNextPhoneMessage() {
  if (phoneBlocked() || phoneActive) return;
  phoneCurrent = phoneQueue.shift() || null;
  if (!phoneCurrent) { hidePhoneMessage(); return; }
  phoneActive = true;
  lastPhoneMessage = phoneCurrent;
  sceneMsg.textContent = phoneCurrent;
  scenePhone.classList.remove('ring'); void scenePhone.offsetWidth; scenePhone.classList.add('ring');
  playTone(1320,'square',.05,.08);
  setTimeout(() => playTone(1320,'square',.05,.08),140);
  scenePhone._t = setTimeout(() => {
    phoneActive = false;
    phoneCurrent = null;
    scenePhone.classList.remove('ring');
    scenePhone._next = setTimeout(showNextPhoneMessage, 450);
  }, 3600);
}
function pausePhoneQueue() {
  if (phoneCurrent) phoneQueue.unshift(phoneCurrent);
  phoneCurrent = null;
  phoneActive = false;
  hidePhoneMessage();
}
function advancePhoneMessage() {
  if (phoneBlocked()) return;
  phoneActive = false;
  phoneCurrent = null;
  hidePhoneMessage();
  if (phoneQueue.length) showNextPhoneMessage();
}
function phoneRing(message) {
  phoneQueue.push(typeof message === 'string' && message ? message : DESKTOP_MESSAGES[Math.floor(Math.random()*DESKTOP_MESSAGES.length)]);
  showNextPhoneMessage();
}
function flyBird() {
  if (reduceMotion) return;
  const y=10+Math.random()*30;
  sceneBird.animate([
    {left:'-10%',top:y+'%',opacity:1},
    {left:'50%',top:(y-8)+'%',opacity:1,offset:.5},
    {left:'110%',top:y+'%',opacity:1},
  ],{duration:4200,easing:'linear'}).onfinish=() => sceneBird.style.opacity=0;
}
setInterval(updateSceneTime,20000);
setInterval(() => { if (!(sceneHour<6 || sceneHour>=18.5) && Math.random()<.5) flyBird(); },7000);

// ---- 手感参数与分层音效 ----
const JUICE = {
  suckMs: 120, squash: [1.3, 0.7], hitstopMs: 60,
  ringSize: 220, ringMs: 320, bits: 16, bitDist: [70, 150], bitMs: 620,
  shakePx: 6, shakeMs: 150, bigShakePx: 10, vibrateMs: 30,
  popKeys: [0, 1.35, 0.92, 1.05, 1], popMs: 520, burstMs: 1000,
  stampFrom: 2.2, stampMs: 260, typeMs: 28, bubbleMs: 2200, flyMs: 520,
  comboWindowMs: 10000, comboMaxSemitone: 12, comboShout: 5,
  waitShowAfterMs: 350, momentMs: 1800,
  magnetPx: 90, magnetScale: 1.15, magnetLean: 8,
  pickScale: 1.12, tiltMax: 15, jelly: 0.6,
};
const SOUND_KEY = 'dxwxhc_muted';
let muted = false;
try { muted = localStorage.getItem(SOUND_KEY) === '1'; } catch {}
const muteBtn = document.getElementById('muteBtn');
const SFX = (() => {
  let ctx = null, master = null, verb = null;
  const buf = {};
  const files = { pop: 'assets/sound/pop.mp3', discover: 'assets/sound/discover.mp3', ending: 'assets/sound/ending.mp3' };
  ['pick','magnet','drop','whoosh','punch','soft','chips','confirm','pluck','error','stamp','coin','coinlay','gong','pep'].forEach(k => files[k] = 'assets/sound/k_' + k + '.mp3');
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  const note = (base, step) => base * Math.pow(2, PENTA[Math.max(0, Math.min(step, PENTA.length - 1))] / 12);
  function ac() {
    if (ctx) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      window._sceneAudio = ctx;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .15;
      master = ctx.createGain(); master.gain.value = .9; master.connect(comp).connect(ctx.destination);
      verb = ctx.createConvolver(); const len = ctx.sampleRate * 1.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = .35; verb.connect(vg).connect(master);
    } catch { ctx = null; }
    return ctx;
  }
  async function load() {
    const c = ac(); if (!c) return;
    await Promise.all(Object.entries(files).map(async ([k, url]) => {
      if (buf[k]) return;
      try { const r = await fetch(url); if (r.ok) buf[k] = await c.decodeAudioData(await r.arrayBuffer()); } catch {}
    }));
  }
  function bus(vol, wet = 0) { const g = ctx.createGain(); g.gain.value = vol; g.connect(master); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); } return g; }
  const ok = () => ac() && !muted;
  function file(k, rate = 1, vol = .7, wet = 0) { if (!ok() || !buf[k]) return; const s = ctx.createBufferSource(); s.buffer = buf[k]; s.playbackRate.value = rate; s.connect(bus(vol, wet)); s.start(); }
  function osc(type, f, dur, vol, { f2, at = .004, delay = 0, wet = 0, detune = 0 } = {}) {
    if (!ok()) return; const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * .8);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(bus(1, wet)); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol, type, f1, f2, { delay = 0, q = .9, wet = 0 } = {}) {
    if (!ok()) return; const t = ctx.currentTime + delay, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = b; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(f).connect(g).connect(bus(1, wet)); s.start(t);
  }
  function bell(f, dur, vol, delay = 0, wet = .5) {
    if (!ok()) return; const t = ctx.currentTime + delay, c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    c.frequency.value = f; m.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(1, t + dur);
    m.connect(mg).connect(c.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    c.connect(g).connect(bus(1, wet)); c.start(t); m.start(t); c.stop(t + dur + .05); m.stop(t + dur + .05);
  }
  const bloop = (f, vol = .35, delay = 0, wet = .15) => osc('sine', f * 2.4, .11, vol, { f2: f, delay, wet });
  const thump = (vol = .6, delay = 0) => { osc('sine', 150, .22, vol, { f2: 42, delay }); osc('triangle', 90, .12, vol * .4, { f2: 40, delay }); };
  const r = n => Math.pow(2, PENTA[Math.max(0, Math.min(n - 1, PENTA.length - 1))] / 12);
  return {
    unlock() { const c = ac(); if (c && c.state === 'suspended') c.resume(); load(); },
    pick() { file('pick', 1.25, .55); bloop(520, .12); },
    magnet() { file('magnet', 1.1, .35, .25); },
    drop() { file('drop', 1, .7); thump(.2); },
    whoosh() { file('whoosh', 1.3, .45); },
    impact(n = 1) { file('punch', 1, .8); file('soft', 1.1, .45); file('chips', 1, .5); file('pop', r(n), .6, .2); bloop(note(392, n - 1), .22, .02); },
    newFind(n = 1) { file('confirm', r(n), .6, .3); [0, 1, 2].forEach(i => bell(note(523, n - 1 + i * 2), .5, .1, .12 + i * .07)); },
    arrive() { file('coinlay', 1.2, .5); },
    repeat(n = 1) { file('pluck', r(n), .6); file('pop', 1.2, .4); },
    fail() { file('error', 1, .6); osc('sawtooth', 262, .35, .06, { f2: 180, delay: .08, wet: .3 }); },
    stamp() { file('stamp', 1, .85); file('coin', 1, .5); },
    fanfare() { file('gong', 1, .55, .4); file('discover', 1, .6, .3); [0, .08, .16, .24].forEach(d => setTimeout(() => file('coin', 1 + d, .45), d * 1000)); [[523, 659, 784], [659, 831, 988, 1319]].forEach((ch, k) => ch.forEach(f => { osc('sawtooth', f, .45, .035, { delay: .5 + k * .18, detune: 7, wet: .4 }); osc('sawtooth', f, .45, .035, { delay: .5 + k * .18, detune: -7, wet: .4 }); })); },
    ending() { file('ending', 1, .8, .3); file('gong', .8, .4, .5); },
    level() { file('pep', 1, .6, .2); },
  };
})();
let audioUnlocked = false;
function playSound(k) { if (k === 'pop') SFX.repeat(); else if (k === 'discover') SFX.fanfare(); else if (k === 'ending') SFX.ending(); }
function unlockAudio() { if (audioUnlocked) return; audioUnlocked = true; SFX.unlock(); }
function renderMute() {
  muteBtn.textContent = muted ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-pressed', String(muted));
  muteBtn.title = muted ? '开启音效' : '关闭音效';
}
muteBtn.addEventListener('click', () => {
  muted = !muted;
  try { localStorage.setItem(SOUND_KEY, muted ? '1' : '0'); } catch {}
  renderMute();
  if (!muted) { unlockAudio(); SFX.pick(); }
});
renderMute();

// ---- 昼夜背景音乐（首次交互后才懒加载）----
const MUSIC_KEY = 'dxwxhc_music_muted';
let musicMuted = false;
try { musicMuted = localStorage.getItem(MUSIC_KEY) === '1'; } catch {}
const musicBtn = document.getElementById('musicBtn');
const BGM = (() => {
  const VOL = .32, tracks = { day: new Audio('assets/sound/bgm_day.mp3'), night: new Audio('assets/sound/bgm_night.mp3') };
  for (const key in tracks) { tracks[key].loop = true; tracks[key].volume = 0; tracks[key].preload = 'none'; }
  const fadeTokens = new Map();
  let cur = 'day', on = !musicMuted, started = false;
  function fade(a, to, ms = 2000) {
    const token = (fadeTokens.get(a) || 0) + 1;
    fadeTokens.set(a, token);
    const from = a.volume, t0 = performance.now();
    if (to > 0 && a.paused) a.play().catch(() => {});
    (function step(t) {
      if (fadeTokens.get(a) !== token) return;
      const k = Math.min(1, (t - t0) / ms);
      a.volume = Math.min(1, Math.max(0, from + (to - from) * Math.min(1, Math.max(0, k))));
      if (k < 1) requestAnimationFrame(step);
      else if (to === 0) a.pause();
    })(t0);
  }
  return {
    start() { if (started) return; started = true; if (on) fade(tracks[cur], VOL); },
    toggle() {
      on = !on;
      musicMuted = !on;
      try { localStorage.setItem(MUSIC_KEY, musicMuted ? '1' : '0'); } catch {}
      renderMusic();
      if (started) fade(tracks[cur], on ? VOL : 0, 600);
      return on;
    },
    switchTo(key) {
      if (key === cur || !tracks[key]) return;
      const old = cur; cur = key;
      if (!started || !on) return;
      fade(tracks[old], 0); fade(tracks[cur], VOL);
    },
    get cur() { return cur; },
  };
})();
function renderMusic() {
  musicBtn.textContent = musicMuted ? '🎵 关' : '🎵 开';
  musicBtn.setAttribute('aria-pressed', String(!musicMuted));
  musicBtn.title = musicMuted ? '开启背景音乐' : '关闭背景音乐';
}
musicBtn.addEventListener('click', () => BGM.toggle());
const startBGM = () => BGM.start();
document.addEventListener('pointerdown', startBGM, { once: true });
document.addEventListener('keydown', startBGM, { once: true });
renderMusic();

// 「关于」面板：隐私、反馈、素材授权
const ABOUT_EMAIL = ''; // 填上愿意公开的邮箱，「关于」里就会显示反馈入口
const aboutDialog = document.getElementById('aboutDialog');
document.getElementById('aboutBtn').addEventListener('click', () => { pausePhoneQueue(); aboutDialog.showModal(); });
document.getElementById('aboutClose').addEventListener('click', () => aboutDialog.close());
document.getElementById('aboutReplay').addEventListener('click', () => { aboutDialog.close(); setTimeout(() => showIntro(true), 200); });
// ---- 退学重读：弹窗确认 + 按住 2 秒；清空本机全部进度，等同第一次打开 ----
(() => {
  const dlg = document.getElementById('resetDialog'), R = SCENE_ACADEMIC.reset || {};
  const hold = document.getElementById('resetHold'), fill = hold.querySelector('.fill');
  document.getElementById('resetTitle').textContent = R.title || '真的要退学吗？';
  document.getElementById('resetLine').textContent = R.line || '';
  document.getElementById('resetList').textContent = R.list || '';
  document.getElementById('resetHoldTxt').textContent = R.hold || '按住 2 秒，办理退学';
  document.getElementById('resetCancel').textContent = R.cancel || '算了';
  let anim = null, timer = 0;
  const stop = () => { clearTimeout(timer); if (anim) { anim.cancel(); anim = null; } };
  document.getElementById('dropoutBtn').addEventListener('click', () => { unlockAudio(); stop(); dlg.showModal(); SFX.magnet(); });
  document.getElementById('resetCancel').addEventListener('click', () => { stop(); dlg.close(); });
  dlg.addEventListener('close', stop);
  hold.addEventListener('pointerdown', ev => {
    ev.preventDefault(); stop();
    anim = fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 2000, easing: 'linear', fill: 'forwards' });
    timer = setTimeout(() => {
      try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('dxwxhc_intro'); localStorage.removeItem('dxwxhc_tip_first'); sessionStorage.setItem('dxwxhc_reborn', '1'); } catch {}
      location.reload();
    }, 2000);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) hold.addEventListener(type, stop);
})();
aboutDialog.addEventListener('close', showNextPhoneMessage);
// ---- 存档导出 / 导入 ----
document.getElementById('saveExport').addEventListener('click', () => {
  persist();
  let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch {}
  const status = document.getElementById('saveStatus');
  if (!raw) { status.textContent = '这个浏览器存不了进度，没有可以导出的存档。'; return; }
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' })), a = document.createElement('a');
  a.href = url; a.download = '大学无限合成-存档.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  status.textContent = '存档已导出。换设备后，在这里导入就能接着玩。';
});
const saveFile = document.getElementById('saveFile');
document.getElementById('saveImport').addEventListener('click', () => saveFile.click());
saveFile.addEventListener('change', async () => {
  const file = saveFile.files[0], status = document.getElementById('saveStatus'); saveFile.value = '';
  if (!file) return;
  const raw = await file.text().catch(() => ''), s = parseSave(raw);
  if (!s) { status.textContent = '这个文件不是游戏存档，现在的进度没有变。'; return; }
  if (!confirm('存档里有 ' + s.owned.length + ' 种元素。导入后会替换现在的进度，要继续吗？')) return;
  try { localStorage.setItem(SAVE_KEY, raw); localStorage.setItem('dxwxhc_intro', '1'); } catch { status.textContent = '这个浏览器存不了进度，导入没有成功。'; return; }
  saveStale = true; location.reload();
});
if (ABOUT_EMAIL) {
  const a = document.getElementById('aboutEmail');
  a.textContent = ABOUT_EMAIL; a.href = 'mailto:' + ABOUT_EMAIL;
} else {
  document.getElementById('aboutFeedback').closest('section').hidden = true;
}
document.addEventListener('pointerdown', unlockAudio, { once: true });

// 首次发现撒彩纸（可做项）：DOM 小纸片，reduced-motion 下跳过
// 样本同款彩纸雨：从场景顶部落下
function confettiRain(n) {
  if (reduceMotion) return;
  const cols = ['#ef6f53', '#f2b632', '#8ec5ff', '#a8c96a', '#fffaf0', '#ff8fab'];
  const h = stageEl.clientHeight + 40;
  for (let k = 0; k < n; k++) {
    const c = document.createElement('div'); c.className = 'rain-confetti'; fxLayer.appendChild(c);
    c.style.left = Math.random() * 100 + '%'; c.style.background = cols[k % cols.length];
    c.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${Math.random() * 160 - 80}px,${h}px) rotate(${Math.random() * 900 - 450}deg)` }], { duration: 1400 + Math.random() * 1000, delay: Math.random() * 300, easing: 'cubic-bezier(.3,.1,.6,1)' }).onfinish = () => c.remove();
  }
}
function confetti() {
  if (reduceMotion) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#fff3b0', '#ffd6e0', '#cfe8ff', '#d6f5d6'];
  for (let i = 0; i < 26; i++) {
    const p = document.createElement('i');
    p.style.left = (Math.random() * 100) + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', (Math.random() * 160 - 80).toFixed(0) + 'px');
    p.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
    p.style.animationDelay = (Math.random() * 0.25).toFixed(2) + 's';
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1600);
}

const owned = new Map();      // name -> {emoji, desc, route, icon?}
const cards = new Map();      // id -> {el, name, x, y, busy}
const achieved = new Set();   // 已达成的结局名（存档恢复，避免重复弹奖状/重复记录）
const comboKey = (a, b) => JSON.stringify([a, b].sort());
const ALL_RECIPES = [...PRESET_RECIPES, ...MORE_RECIPES];
const recipeMap = new Map(ALL_RECIPES.map(p => [comboKey(p.a, p.b), p]));
let endingQueue = [];         // 同时达成多个结局时排队展示
let certData = null;          // 当前大学人格报告的展示数据（保存图片用）
let cardSeq = 0, colorSeq = 0, zTop = 10, selected = null, toastTimer = null, graffitiCount = 0;

// ---- 本地进度存档（带版本 v；刷新不丢；无痕/禁存储只提示不报错）----
const SAVE_KEY = 'dxwxhc_save';
const SAVE_V = 2;
let steps = 0, playerId = null, storageOk = true, incognitoHinted = false, firstDone = false;
let academic = null, academicSemester = 0;
let nickname = '', nicknameChosen = false;
const nicknameSuggestions = ['晚睡冠军', 'DDL战神', '脑洞同学', '早八幸存者', '食堂钉子户', '图书馆幽灵', '干饭第一名', '睡神本神', '宿舍夜谈主持人', '抢课手速王', '宇宙无敌超级大学霸'];
const discoveryOverlay = document.getElementById('discoveryOverlay');
const discoveryCard = discoveryOverlay.querySelector('.discovery-card');
const discoveryRibbon = document.getElementById('discoveryRibbon');
const discoveryIcon = document.getElementById('discoveryIcon');
const discoveryName = document.getElementById('discoveryName');
const discoveryDesc = document.getElementById('discoveryDesc');
const discoveryShare = document.getElementById('discoveryShare');
const discoveryStars = document.getElementById('discoveryStars');
const discoveryStamp = document.getElementById('discoveryStamp');
const pendingDiscoveries = [];
let discoveryActive = false, discoveryCurrent = null, discoveryAutoTimer = null;
function updateDiscoveryRibbon(item) {
  const ending = item.ending === true;
  discoveryRibbon.textContent = ending ? '结局达成！' : item.secret ? '隐藏梗！' : item.kind === 'route' ? '路线进度！' : '新发现！';
  discoveryRibbon.classList.toggle('gold', ending || item.secret === true);
  discoveryShare.hidden = ending || item.secret !== true;
}
function burstDiscoveryStars(reduce) {
  discoveryStars.replaceChildren();
  if (reduce) return;
  const glyphs = ['★', '✦', '★', '✧', '★', '✦', '★', '✧', '★', '✦'];
  glyphs.forEach((glyph, i) => {
    const star = document.createElement('span');
    star.className = 'star';
    star.textContent = glyph;
    const angle = -Math.PI / 2 + i * Math.PI * 2 / glyphs.length;
    const distance = 128 + (i % 3) * 14;
    const x = Math.cos(angle) * distance, y = Math.sin(angle) * distance;
    discoveryStars.append(star);
    star.animate([
      { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
      { offset: .18, opacity: 1 },
      { transform: `translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(1) rotate(${i * 24}deg)`, opacity: 0 },
    ], { duration: 720, easing: 'ease-out', fill: 'forwards' });
  });
}
function showNextDiscoveryCard() {
  if (discoveryActive || endingOverlay.classList.contains('show')) return false;
  const item = pendingDiscoveries.shift();
  if (!item) return false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  discoveryActive = true;
  discoveryCurrent = item;
  discoveryName.textContent = item.res.name;
  discoveryDesc.textContent = item.res.desc || '一个值得收进图鉴的新梗';
  updateDiscoveryRibbon(item);
  discoveryIcon.replaceChildren();
  renderElementIcon(discoveryIcon, canonicalEl(item.res), true, 104);
  burstDiscoveryStars(reduce);
  const gold = item.secret === true;
  discoveryOverlay.classList.toggle('gold', gold);
  discoveryStamp.style.opacity = 0;
  if (gold) {
    confettiRain(60);
    setTimeout(() => {
      discoveryStamp.style.opacity = 1; SFX.stamp();
      if (!reduce) { discoveryStamp.animate([{ transform: 'rotate(14deg) scale(3)', opacity: 0 }, { transform: 'rotate(14deg) scale(.9)', opacity: 1, offset: .75 }, { transform: 'rotate(14deg) scale(1)' }], { duration: 240, easing: 'ease-in' }); shake(JUICE.bigShakePx); }
    }, 420);
  }
  discoveryOverlay.hidden = false;
  discoveryOverlay.classList.add('show');
  discoveryCard.getAnimations().forEach(animation => animation.cancel());
  discoveryCard.animate(reduce
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [
      { transform: 'translate(-50%,-50%) scale(0) rotate(-6deg)' },
      { transform: 'translate(-50%,-50%) scale(1.2) rotate(3deg)', offset: .65 },
      { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)' },
    ], { duration: reduce ? 180 : 480, easing: 'ease-out', fill: 'forwards' });
  clearTimeout(discoveryAutoTimer);
  discoveryAutoTimer = setTimeout(closeDiscoveryCard, gold ? 4000 : JUICE.momentMs); // 隐藏梗多停一会儿，来得及点“晒一下”
  discoveryOverlay.querySelector('.discovery-next').textContent = (gold ? 4 : JUICE.momentMs / 1000) + ' 秒自动收起，点一下也可关闭';
  return true;
}
function showDiscoveryCard(res, secret, kind = '') {
  const existing = discoveryCurrent?.res.name === res.name ? discoveryCurrent : pendingDiscoveries.find(item => item.res.name === res.name);
  if (existing) {
    existing.secret ||= secret === true;
    existing.kind ||= kind;
    if (existing === discoveryCurrent) updateDiscoveryRibbon(existing);
    return;
  }
  // 快速连合时，只保留最新的一张“路线进度”卡，旧的不再排队弹出
  if (kind === 'route' && secret !== true) for (let i = pendingDiscoveries.length - 1; i >= 0; i--) { const it = pendingDiscoveries[i]; if (it.kind === 'route' && !it.secret && !it.ending) pendingDiscoveries.splice(i, 1); }
  pendingDiscoveries.push({ res, secret: secret === true, kind });
  showNextDiscoveryCard();
}
function closeDiscoveryCard() {
  if (!discoveryActive) return;
  clearTimeout(discoveryAutoTimer);
  discoveryActive = false;
  discoveryCurrent = null;
  discoveryOverlay.getAnimations().forEach(animation => animation.cancel());
  discoveryCard.getAnimations().forEach(animation => animation.cancel());
  discoveryStars.replaceChildren();
  discoveryOverlay.classList.remove('show');
  discoveryOverlay.hidden = true;
  if (pendingDiscoveries.length) { showNextDiscoveryCard(); return; }
  if (endingQueue.length) { showNextEnding(); return; }
  showNextPhoneMessage();
}
function noteQueuedEnding() {
  const name = endingQueue[0]?.ending;
  if (!name) return;
  const queued = pendingDiscoveries.find(item => item.res.name === name);
  if (queued) queued.ending = true;
  if (discoveryCurrent?.res.name === name) {
    discoveryCurrent.ending = true;
    updateDiscoveryRibbon(discoveryCurrent);
  }
}
discoveryOverlay.addEventListener('click', closeDiscoveryCard);
discoveryShare.addEventListener('click', ev => {
  ev.stopPropagation();
  saveDiscoveryShare(discoveryCurrent);
});
document.addEventListener('keydown', ev => {
  if (!discoveryActive) return;
  if (ev.key === 'Enter' && ev.target === discoveryShare) return;
  if (ev.key === 'Escape' || ev.key === 'Enter') {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    closeDiscoveryCard();
  }
});
// 合出隐藏梗：加学分、撒纸片
function celebrateSecret(name) {
  academicAwardFirst(name);
  playSound('discover');
  confetti();
}
const ACADEMIC_TASK_MAP = new Map(SCENE_ACADEMIC.tasks.flat().map(task => [task.id, task]));
const ACADEMIC_STAT_KEYS = ['synth', 'discover', 'copy', 'drag', 'tap', 'self', 'food', 'comboMax', 'preset', 'hint', 'burst', 'grad', 'retake', 'semMax', 'feed', 'pet', 'egg'];
function freshAcademic(credits = 0, endingNames = []) {
  return {
    credits, firstNames: [], endingNames: [...new Set(endingNames)], tasks: {}, taskDone: [], bonusSemesters: [], graduated: false,
    mainline: { semester: 0, round: 1, base: [], restored: false }, ach: [], eggs: [], carve: [],
    stats: { first: 0, ...Object.fromEntries(ACADEMIC_STAT_KEYS.map(key => [key, 0])) },
  };
}
function academicCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}
function normalizeAcademic(raw) {
  const base = freshAcademic();
  if (!raw) return base;
  base.credits = academicCount(raw.credits);
  base.firstNames = [...new Set(Array.isArray(raw.firstNames) ? raw.firstNames.filter(name => typeof name === 'string') : [])];
  base.endingNames = [...new Set(Array.isArray(raw.endingNames) ? raw.endingNames.filter(name => typeof name === 'string') : [])];
  base.taskDone = [...new Set(Array.isArray(raw.taskDone) ? raw.taskDone.filter(id => ACADEMIC_TASK_MAP.has(id)) : [])];
  base.bonusSemesters = [...new Set(Array.isArray(raw.bonusSemesters) ? raw.bonusSemesters.filter(i => Number.isInteger(i) && i >= 0 && i < 8) : [])];
  base.graduated = raw.graduated === true;
  base.ach = [...new Set(Array.isArray(raw.ach) ? raw.ach.filter(id => typeof id === 'string') : [])];
  base.eggs = [...new Set(Array.isArray(raw.eggs) ? raw.eggs.filter(id => typeof id === 'string') : [])];
  base.carve = Array.isArray(raw.carve) ? raw.carve.filter(c => c && typeof c.text === 'string').slice(0, 3) : [];
  base.future = typeof raw.future === 'string' ? raw.future.slice(0, 30) : '';
  base.guideDone = raw.guideDone === true; base.tutTold = raw.tutTold === true;
  base.tipD3 = raw.tipD3 === true; base.tipD4 = raw.tipD4 === true;
  base.tipFree = raw.tipFree === true; base.tipSpent = raw.tipSpent === true; base.tipBoard = raw.tipBoard === true; base.tipFuture = raw.tipFuture === true;
  const ml = raw.mainline;
  if (ml && Number.isInteger(ml.semester) && ml.semester >= 0 && ml.semester <= 8) {
    base.mainline = { semester: ml.semester, round: Number.isInteger(ml.round) && ml.round > 0 ? ml.round : 1,
      base: Array.isArray(ml.base) ? ml.base.filter(n => typeof n === 'string') : [], restored: true };
  }
  for (const key of ACADEMIC_STAT_KEYS) base.stats[key] = academicCount(raw.stats?.[key]);
  base.stats.first = base.firstNames.length;
  for (let i = 0; i < 8; i++) {
    const allowed = new Set(SCENE_ACADEMIC.tasks[i].map(task => task.id));
    const ids = [...new Set(Array.isArray(raw.tasks?.[i]) ? raw.tasks[i].filter(id => allowed.has(id)) : [])].slice(0, 3);
    if (ids.length) base.tasks[i] = ids;
  }
  return base;
}
function migratedAcademicCredits(save) {
  const starting = new Set(STARTING.map(el => el.name));
  const discovered = new Set((save.owned || []).map(el => el?.name).filter(name => typeof name === 'string' && !starting.has(name)));
  const endings = new Set((save.achieved || []).filter(name => typeof name === 'string'));
  return discovered.size + endings.size * 5;
}
function academicHash(text) {
  let hash = 2166136261;
  for (const char of String(text)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}
function selectAcademicTasks(index) {
  return SCENE_ACADEMIC.tasks[index]
    .map(task => ({ id: task.id, key: academicHash(playerId + ':' + index + ':' + task.id) }))
    .sort((a, b) => a.key - b.key)
    .slice(0, 3).map(item => item.id);
}
function currentAcademicSemester() {
  return academic.mainline.semester;
  let total = 0;
  for (let i = 0; i < SCENE_ACADEMIC.semesters.length; i++) {
    total += SCENE_ACADEMIC.semesters[i].cost;
    if (academic.credits < total) return i;
  }
  return SCENE_ACADEMIC.semesters.length;
}
function ensureAcademicTasks() {
  for (let i = 0; i <= Math.min(academicSemester, 7); i++) {
    if (academic.tasks[i]?.length !== 3) academic.tasks[i] = selectAcademicTasks(i);
  }
}
function academicTaskProgress(task) {
  if (task.type === 'route') return Math.max(0, ...ROUTES.map(route => routeProgress(route.route, route.ending)));
  if (task.type === 'ending') return ROUTES.filter(route => academic.endingNames.includes(route.ending)).length;
  if (task.type === 'first') return academic.firstNames.length;
  return academic.stats[task.type] || 0;
}
function renderAcademic() {
  const semester = SCENE_ACADEMIC.semesters[academicSemester];
  const shownIndex = Math.min(academicSemester, 7);
  let total = 0;
  for (let i = 0; i <= shownIndex; i++) total += SCENE_ACADEMIC.semesters[i].cost;
  academicSemesterEl.textContent = semester ? semester.name : '毕业';
  academicCreditsEl.textContent = `学分 ${academic.credits}`;
  academicTasksEl.replaceChildren();
  const g = MAINLINE[academicSemester];
  const addRow = (text, done) => {
    const row = document.createElement('div'); row.className = 'academic-task' + (done ? ' done' : '');
    const label = document.createElement('span'); label.className = 'academic-task-label'; label.textContent = text;
    row.append(label); academicTasksEl.append(row);
  };
  if (g) { addRow('本学期：' + g.title); addRow(g.goal); }
  else addRow('已毕业，随便浪');
  for (const id of []) {
    const task = ACADEMIC_TASK_MAP.get(id);
    const progress = Math.min(academicTaskProgress(task), task.target);
    const done = academic.taskDone.includes(id);
    const row = document.createElement('div');
    row.className = 'academic-task' + (done ? ' done' : '');
    row.title = task.label + ' ' + progress + '/' + task.target;
    const label = document.createElement('span');
    label.className = 'academic-task-label';
    label.textContent = task.label;
    const count = document.createElement('small');
    count.textContent = progress + '/' + task.target;
    const stamp = document.createElement('span');
    stamp.className = 'stamp';
    stamp.textContent = '✓';
    stamp.setAttribute('aria-label', done ? '已完成' : '未完成');
    row.append(label, count, stamp);
    academicTasksEl.append(row);
  }
}
// ---- 稀有度：深度 = 两个输入中较大的深度 + 1；深度≥4 稀有，隐藏梗/隐藏结局为传说 ----
let PRESET_DEPTH_CACHE = null;
const presetDepthMap = () => PRESET_DEPTH_CACHE || (PRESET_DEPTH_CACHE = (() => {
  const map = new Map(STARTING.map(el => [el.name, 0]));
  for (let changed = true; changed;) {
    changed = false;
    for (const p of ALL_RECIPES) {
      if (!map.has(p.a) || !map.has(p.b)) continue;
      const d = Math.max(map.get(p.a), map.get(p.b)) + 1;
      if (!(map.get(p.name) <= d)) { map.set(p.name, d); changed = true; }
    }
  }
  return map;
})());
function depthOf(name) {
  if (presetDepthMap().has(name)) return presetDepthMap().get(name);
  const d = owned.get(name)?.d;
  return Number.isInteger(d) ? d : 1;
}
function rarityOf(name) {
  if (academic?.firstNames.includes(name) || owned.get(name)?.hidden) return 'legend';
  return depthOf(name) >= ((SCENE_ACADEMIC.rare || {}).depth || 4) ? 'rare' : '';
}
function markRarity(name) {
  const item = [...drawerGrid.children].find(el => el.dataset.name === name);
  if (!item) return;
  const r = rarityOf(name);
  item.classList.toggle('rare', r === 'rare'); item.classList.toggle('legend', r === 'legend');
}
function rareFlash(rec) {
  const lines = (SCENE_ACADEMIC.rare || {}).line || ['哟，有点东西！'];
  setTimeout(() => seniorTalk(lines[Math.floor(Math.random() * lines.length)], false, 'shocked'), 40);
  SFX.newFind(8);
  if (reduceMotion) return;
  const p = fxPoint({ x: rec.x + rec.w / 2, y: rec.y + rec.h / 2 });
  const ring = document.createElement('div'); ring.className = 'rare-ring'; ring.style.left = p.x + 'px'; ring.style.top = p.y + 'px'; fxLayer.append(ring);
  ring.animate([{ transform: 'translate(-50%,-50%) scale(.3) rotate(0)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.6) rotate(120deg)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
  setTimeout(() => ring.remove(), 950);
}
// ---- 奖状墙 ----
const ACHIEVEMENTS = SCENE_ACADEMIC.achievements || [];
const FOOD_RE = /饭|面|吃|奶茶|外卖|鸡|包子|餐|食|零食|夜宵|薯|饮|咖啡|烧烤|火锅|可乐|饿|饱|干饭|泡面|盒饭/;
function achValue(type) {
  const st = academic.stats;
  switch (type) {
    case 'semester': return st.semMax;
    case 'food': return [...owned.values()].filter(el => !STARTING.some(s => s.name === el.name) && FOOD_RE.test(el.name)).length;
    case 'first': return academic.firstNames.length;
    case 'owned': return Math.max(0, owned.size - STARTING.length);
    case 'rare': return [...owned.keys()].filter(n => rarityOf(n)).length;
    case 'endings': return ROUTES.filter(r => achieved.has(r.ending)).length;
    case 'hidden': return [...achieved].filter(n => !ROUTES.some(r => r.ending === n) && n !== TUT_ENDING).length;
    default: return st[type] || 0;
  }
}
const achQueue = [];
let achShowing = false;
function checkAchievements(quiet = false) {
  if (!academic) return;
  for (const a of ACHIEVEMENTS) {
    if (academic.ach.includes(a.id) || achValue(a.type) < a.n) continue;
    academic.ach.push(a.id);
    if (!quiet) achQueue.push(a);
  }
  if (!achShowing) showNextAch();
  updateAchButton();
}
function showNextAch() {
  const a = achQueue.shift();
  if (!a) { achShowing = false; return; }
  achShowing = true;
  const t = document.createElement('div'); t.className = 'ach-toast';
  const ic = document.createElement('span'); ic.className = 'ach-ic'; renderElementIcon(ic, { name: a.name, icon: a.icon, emoji: '🏅' }, true, 48);
  const tx = document.createElement('div'); tx.className = 'ach-tx';
  const h = document.createElement('b'); h.textContent = '获得奖状「' + a.name + '」';
  const l = document.createElement('span'); l.textContent = a.line;
  tx.append(h, l); t.append(ic, tx); document.body.append(t);
  SFX.stamp(); setTimeout(() => SFX.level(), 180);
  t.animate([{ transform: 'translate(-50%,-140%) rotate(-4deg)' }, { transform: 'translate(-50%,0) rotate(2deg)', offset: .12 }, { transform: 'translate(-50%,0) rotate(-1deg)', offset: .2 }, { transform: 'translate(-50%,0) rotate(-1deg)', offset: .88 }, { transform: 'translate(-50%,-140%) rotate(-4deg)' }], { duration: reduceMotion ? 2600 : 3200, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => { t.remove(); showNextAch(); }, reduceMotion ? 2650 : 3250);
}
function updateAchButton() {
  const b = document.getElementById('achBtn');
  if (b && academic) b.textContent = '🏅 奖状墙 ' + academic.ach.length + '/' + ACHIEVEMENTS.length;
}
function renderAchWall() {
  const wall = document.getElementById('achWall');
  wall.replaceChildren();
  for (const a of ACHIEVEMENTS) {
    const got = academic.ach.includes(a.id);
    const c = document.createElement('div'); c.className = 'ach-card' + (got ? ' got' : '');
    const ic = document.createElement('span'); ic.className = 'ach-ic'; renderElementIcon(ic, { name: a.name, icon: a.icon, emoji: '🏅' }, true, 56);
    const n = document.createElement('b'); n.textContent = a.name;
    const cd = document.createElement('span'); cd.className = 'ach-cond'; cd.textContent = got ? a.line : a.cond + '（' + Math.min(achValue(a.type), a.n) + '/' + a.n + '）';
    c.append(ic, n, cd);
    if (got) { const st = document.createElement('span'); st.className = 'ach-stamp'; st.textContent = '已获得'; c.append(st); }
    wall.append(c);
  }
}

// ==================== 新增互动 ====================
const PLAY = SCENE_ACADEMIC.play || {};
const EGG_MAP = new Map((SCENE_ACADEMIC.eggs || []).map(e => [comboKey(e.a, e.b), { ...e, route: '无' }]));
// 新手三步：续命 → 学习搭子 → 学习搭子×2 = 顺利毕业
const TUT_ENDING = '顺利毕业';
const GUIDE_STEPS = [
  { a: '早八', b: '咖啡', r: '续命' },
  { a: '室友', b: '图书馆', r: '学习搭子' },
  { a: '学习搭子', b: '学习搭子', r: TUT_ENDING },
];
EGG_MAP.set(comboKey('学习搭子', '学习搭子'), { a: '学习搭子', b: '学习搭子', name: TUT_ENDING, emoji: '🎓', icon: '学士帽', desc: '一起学，一起熬，一起毕业。', route: '无', hiddenEnding: true, tut: true });
const pick = list => list[Math.floor(Math.random() * list.length)];
function eggFx(egg, born) {
  if (!academic.eggs.includes(egg.name)) { academic.eggs.push(egg.name); academic.stats.egg = academic.eggs.length; checkAchievements(); persist(); }
  setTimeout(() => {
    toast('🥚 发现彩蛋：' + egg.name);
    SFX.fanfare();
    if (egg.fx === 'mascot') mascotJump(true);
    else rainbowSweep();
    confettiRain(30);
  }, 300);
}
function rainbowSweep() {
  if (reduceMotion) return;
  const r = document.createElement('div'); r.className = 'rainbow-sweep'; document.body.append(r);
  r.animate([{ transform: 'translateX(-110%) skewX(-20deg)', opacity: .9 }, { transform: 'translateX(110%) skewX(-20deg)', opacity: .9 }], { duration: 1100, easing: 'ease-in-out' });
  setTimeout(() => r.remove(), 1150);
}
// ---- 1. 撸老猫学长 ----
let pokeTimes = [], petDist = 0, petLast = null, petHeartAt = 0;
function mascotJump(big) {
  if (reduceMotion) return;
  sceneMascot.animate(big
    ? [{ transform: 'none' }, { transform: 'translateY(-60px) rotate(-20deg) scale(1.3)' }, { transform: 'translateY(-60px) rotate(340deg) scale(1.3)' }, { transform: 'none' }]
    : [{ transform: 'none' }, { transform: 'translateY(-12px) rotate(-6deg)' }, { transform: 'none' }], { duration: big ? 900 : 300, easing: 'ease-out' });
}
function heartAt(x, y) {
  if (reduceMotion) return;
  const h = document.createElement('div'); h.className = 'pet-heart'; h.textContent = '❤'; h.style.left = x + 'px'; h.style.top = y + 'px'; document.body.append(h);
  h.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 1 }, { transform: `translate(${-50 + (Math.random() * 60 - 30)}%,-260%) scale(1.2)`, opacity: 0 }], { duration: 800, easing: 'ease-out' });
  setTimeout(() => h.remove(), 820);
}
sceneMascot.addEventListener('click', ev => {
  ev.stopPropagation(); unlockAudio();
  const now = Date.now(); pokeTimes = pokeTimes.filter(t => now - t < 3000); pokeTimes.push(now);
  if (pokeTimes.length >= 10) {
    pokeTimes = [];
    seniorTalk(pick(PLAY.angry || ['别摸了！']), false, 'shocked'); SFX.fail();
    if (!reduceMotion) sceneMascot.animate([{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-8deg)' }, { transform: 'translateX(6px) rotate(8deg)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 400 });
    return;
  }
  const emo = ['proud', 'shocked', 'comfort', 'proud'][pokeTimes.length % 4];
  seniorTalk(pick(PLAY.poke || ['干嘛？']), false, emo); SFX.pick(); mascotJump(false);
});
sceneMascot.addEventListener('pointermove', ev => {
  if (ev.pointerType === 'mouse' && ev.buttons) return;
  if (petLast) petDist += Math.hypot(ev.clientX - petLast.x, ev.clientY - petLast.y);
  petLast = { x: ev.clientX, y: ev.clientY };
  if (petDist > 140 && Date.now() - petHeartAt > 250) {
    petDist = 0; petHeartAt = Date.now();
    heartAt(ev.clientX, ev.clientY - 10); playTone(140 + Math.random() * 30, 'triangle', .08, .18);
    academic.stats.pet++;
    if (academic.stats.pet % 8 === 0) seniorTalk(pick(PLAY.petLine || ['咕噜咕噜……']), false, 'proud');
    checkAchievements(); persist();
  }
});
sceneMascot.addEventListener('pointerleave', () => { petLast = null; petDist = 0; });
// ---- 2. 投喂学长：卡片拖到学长身上会被吃掉 ----
function overMascot(ev) {
  const r = sceneMascot.getBoundingClientRect();
  return ev.clientX >= r.left - 10 && ev.clientX <= r.right + 10 && ev.clientY >= r.top - 10 && ev.clientY <= r.bottom + 10;
}
function feedMascot(rec) {
  rec.busy = true;
  const m = sceneMascot.getBoundingClientRect(), c = rec.el.getBoundingClientRect();
  rec.el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${m.left + m.width / 2 - c.left - c.width / 2}px,${m.top + m.height / 2 - c.top - c.height / 2}px) scale(.1) rotate(180deg)`, opacity: 0 }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
  setTimeout(() => removeCard(rec), 400);
  const special = (PLAY.feed || {})[rec.name];
  const line = special ? special[0] : pick(FOOD_RE.test(rec.name) ? (PLAY.feedFood || ['好吃！']) : (PLAY.feedOther || ['能吃吗？']));
  setTimeout(() => { seniorTalk(line, false, special ? special[1] : 'proud'); SFX.repeat(3); mascotJump(false); heartAt(m.left + m.width / 2, m.top); }, 380);
  academic.stats.feed++; checkAchievements(); persist();
}
// ---- 3. 戳窗户：切换天气；半夜点月亮学长催睡 ----
const sceneWin = document.querySelector('.win');
const WEATHERS = ['sun', 'rain', 'snow'];
let weatherIdx = sceneRain.classList.contains('on') ? 1 : 0;
let sceneSnow = null;
if (sceneWin) {
  sceneWin.removeAttribute('aria-hidden'); sceneWin.setAttribute('role', 'button'); sceneWin.setAttribute('aria-label', '戳一下窗户换天气'); sceneWin.title = '戳一下换天气';
  sceneSnow = document.createElement('div'); sceneSnow.className = 'snow'; sceneWin.append(sceneSnow);
  sceneWin.addEventListener('click', ev => {
    unlockAudio();
    const moon = document.getElementById('sceneMoon');
    if (moon && parseFloat(getComputedStyle(moon).opacity) > .5 && Math.random() < .35) { seniorTalk((PLAY.weather || {}).night || '还不睡？', false, 'comfort'); return; }
    weatherIdx = (weatherIdx + 1) % WEATHERS.length;
    const w = WEATHERS[weatherIdx];
    sceneRain.classList.toggle('on', w === 'rain'); sceneSnow.classList.toggle('on', w === 'snow');
    seniorTalk((PLAY.weather || {})[w] || '', false, 'proud'); SFX.magnet();
    if (!reduceMotion) sceneWin.animate([{ transform: 'none' }, { transform: 'scale(1.04) rotate(-1deg)' }, { transform: 'none' }], { duration: 300 });
  });
}
// ---- 4. 拍桌子：双击课桌空白处，所有卡片蹦一下 ----
canvas.addEventListener('dblclick', ev => {
  if (ev.target.closest('.card, .obj, button, .mascot, #hint, .senior-bubble')) return;
  unlockAudio(); SFX.drop(); SFX.impact(1); shake(JUICE.shakePx);
  let i = 0;
  for (const rec of cards.values()) {
    if (rec.busy || reduceMotion) continue;
    rec.el.animate([{ translate: '0 0' }, { translate: `0 ${-24 - Math.random() * 18}px`, rotate: `${Math.random() * 20 - 10}deg` }, { translate: '0 0', rotate: '0deg' }], { duration: 420, delay: i++ * 18, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  }
  if (Math.random() < .5) seniorTalk(PLAY.slap || '吓学长一跳！', false, 'shocked');
});
// ---- 5. 刻自己的字（只存在本机，出现在毕业/结局报告的背景里） ----
function renderCarves() {
  canvas.querySelectorAll('.g.mine').forEach(el => el.remove());
  for (const c of academic.carve) {
    const el = document.createElement('div'); el.className = 'g mine on'; el.textContent = c.text;
    el.style.left = c.left + '%'; el.style.top = c.top + '%'; el.style.transform = `rotate(${c.angle}deg)`;
    canvas.insertBefore(el, hint); graffitiClear(el);
  }
}
const carveDlg = document.getElementById('carveDialog');
document.getElementById('carveBtn').addEventListener('click', ev => {
  ev.stopPropagation(); unlockAudio();
  document.getElementById('carveInput').value = '';
  document.getElementById('carveTip').textContent = PLAY.carvePrompt || '刻一句话';
  carveDlg.showModal(); document.getElementById('carveInput').focus();
});
document.getElementById('carveCancel').addEventListener('click', () => carveDlg.close());
document.getElementById('carveForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const text = document.getElementById('carveInput').value.trim().slice(0, 12);
  if (!text) { carveDlg.close(); return; }
  academic.carve.push({ text, left: 8 + Math.random() * 60, top: 12 + Math.random() * 60, angle: Math.round(Math.random() * 16 - 8) });
  if (academic.carve.length > 3) academic.carve.shift();
  renderCarves(); persist(); carveDlg.close();
  const el = [...canvas.querySelectorAll('.g.mine')].pop();
  if (el && !reduceMotion) el.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 900 });
  SFX.stamp(); seniorTalk(PLAY.carveDone || '刻好了！', false, 'proud');
});
// ---- 大学四年主线 ----
const MAINLINE = SCENE_ACADEMIC.mainline || [];
const MAINLINE_ON = MAINLINE.length === 8; // 配置缺失（旧缓存）时不启用主线，避免一打开就“毕业”
function mainlineRoutes() {
  // 重读时只算还没走过的路
  return ROUTES.filter(r => academic.mainline.round === 1 || !academic.mainline.base.includes(r.ending));
}
function mainlineGoalMet(i) {
  const need = MAINLINE[i]?.need;
  if (!need) return false;
  if (need.type === 'own') return owned.has(need.name);
  if (need.type === 'route') return mainlineRoutes().some(r => achieved.has(r.ending) || routeProgress(r.route, r.ending) >= need.min);
  if (need.type === 'ending') return academic.endingNames.some(n => !academic.mainline.base.includes(n) && n !== TUT_ENDING);
  if (need.type === 'count') return owned.size >= need.n;
  if (need.type === 'depth') return [...owned.keys()].some(n => depthOf(n) >= need.n);
  if (need.type === 'first') return academic.firstNames.length >= (need.n || 1);
  return false;
}
function mainlineRouteProgress() {
  return Math.max(0, ...mainlineRoutes().map(r => achieved.has(r.ending) ? 4 : routeProgress(r.route, r.ending)));
}
// ---- 新手演示：第一次进入时，一只小手把“早八”“咖啡”拖到桌上叠在一起，玩家一动手就消失 ----
let tutorTimer = 0, tutorOn = false;
// 老猫学长的猫爪（和贴纸同款粗棕描边）
const TUTOR_PAW = '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><g stroke="#7a4a2e" stroke-width="3.5" stroke-linejoin="round"><ellipse cx="32" cy="42" rx="17" ry="14" fill="#f6c58f"/><ellipse cx="14" cy="24" rx="7" ry="8.5" fill="#f6c58f"/><ellipse cx="26" cy="15" rx="7" ry="8.5" fill="#f6c58f"/><ellipse cx="39" cy="15" rx="7" ry="8.5" fill="#f6c58f"/><ellipse cx="51" cy="24" rx="7" ry="8.5" fill="#f6c58f"/></g><g fill="#ff9fb0"><ellipse cx="32" cy="44" rx="9" ry="7"/><ellipse cx="14.5" cy="25" rx="3.5" ry="4"/><ellipse cx="26" cy="16" rx="3.5" ry="4"/><ellipse cx="39" cy="16" rx="3.5" ry="4"/><ellipse cx="50.5" cy="25" rx="3.5" ry="4"/></g><path d="M22 34 q4 -3 8 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/></svg>';
function startTutor() {
  if (tutorOn || reduceMotion || (firstDone && !guideOn)) return;
  tutorOn = true;
  const loop = () => {
    if (!tutorOn) return;
    const gp = guidePair() || GUIDE_STEPS[0];
    const a = [...drawerGrid.children].find(el => el.dataset.name === gp.a), b = [...drawerGrid.children].find(el => el.dataset.name === gp.b);
    if (!a || !b) { tutorTimer = setTimeout(loop, 1000); return; }
    const desk = canvasRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const target = { x: desk.left + desk.width * .42, y: desk.top + desk.height * .5 };
    const ghost = (src, from, delay, to) => {
      const g = document.createElement('div'); g.className = 'tutor-ghost';
      const ic = document.createElement('span'); renderElementIcon(ic, owned.get(src), true, 56); g.append(ic);
      const hand = document.createElement('span'); hand.className = 'tutor-hand'; hand.innerHTML = TUTOR_PAW; g.append(hand);
      document.body.append(g);
      const kf = [
        { transform: `translate(${from.left + from.width / 2 - 28}px,${from.top + from.height / 2 - 28}px) scale(1)`, opacity: 0 },
        { transform: `translate(${from.left + from.width / 2 - 28}px,${from.top + from.height / 2 - 28}px) scale(1.1)`, opacity: .9, offset: .15 },
        { transform: `translate(${to.x - 28}px,${to.y - 28}px) scale(1.1)`, opacity: .9, offset: .7 },
        { transform: `translate(${to.x - 28}px,${to.y - 28}px) scale(1)`, opacity: 0 },
      ];
      g.animate(kf, { duration: 1700, delay, easing: 'ease-in-out', fill: 'both' });
      setTimeout(() => g.remove(), 1700 + delay + 50);
    };
    ghost(gp.a, ra, 0, target);
    ghost(gp.b, rb, 1300, { x: target.x + 14, y: target.y + 4 });
    tutorTimer = setTimeout(loop, 4600);
  };
  tutorTimer = setTimeout(loop, 1200);
}
function stopTutor() { tutorOn = false; clearTimeout(tutorTimer); document.querySelectorAll('.tutor-ghost').forEach(g => g.remove()); }
document.addEventListener('pointerdown', ev => { if (tutorOn && ev.target.closest('.bar-item, .card')) stopTutor(); }, true);
// ---- 第一次进入：老猫学长一句一句开场 → 飞到左下角 → 手把手带完第一次合成 ----
const INTRO_LINES = [
  { t: '哟，新同学！我是老猫学长，延毕三年，本校活化石。', e: '全身-得意' },
  { t: '你的大学会怎么结束？<br>考研上岸、去当歌手、和 DDL 同归于尽……<b>全看你怎么合。</b>', e: '全身-震惊' },
  { t: '第一课：<b>早八 + 咖啡 = ？</b><br>合对了直接保研。（骗你的）', e: '全身-得意', demo: true },
];
function introSeen() { try { return !!localStorage.getItem('dxwxhc_intro'); } catch { return false; } }
const FREE_LINES = [
  { t: '新手教程到此结束！<br>刚才那个「顺利毕业」，是标准答案。', e: '全身-得意' },
  { t: '接下来，没人带你了：<b>拿到新卡就继续合</b>，<br>有些梗，藏得比学长的学分还深。', e: '全身-震惊' },
  { t: '合得越深（★越多），越可能合出<br><b>只属于你的大学结局</b>。去吧！', e: '全身-得意' },
];
let seniorNameLater = '';
function showIntro(replay = false, LINES = INTRO_LINES, free = false) {
  const touch = !matchMedia('(min-width:761px)').matches;
  const ov = document.createElement('div'); ov.className = 'intro-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '开场');
  ov.innerHTML = `<button type="button" class="intro-skip">跳过 ›</button>
    <div class="intro-stage">
      <div class="intro-bubble"><span class="intro-name">老猫学长</span><p class="intro-text"></p><div class="intro-demo" hidden></div><span class="intro-next">点一下继续 ▸</span></div>
      <img class="intro-cat" src="assets/mascot/256/全身-得意.webp" alt="老猫学长">
    </div>`;
  document.body.append(ov); sceneMascot.style.visibility = 'hidden';
  const text = ov.querySelector('.intro-text'), next = ov.querySelector('.intro-next'), cat = ov.querySelector('.intro-cat'), demo = ov.querySelector('.intro-demo');
  let k = -1, typing = 0, full = '', done = false, askedName = false, naming = false;
  // 开场最后一步：起个名字（只起一次，报告和分享图上用）
  const askName = () => {
    askedName = true; naming = true; clearInterval(typing); typing = 0;
    cat.src = 'assets/mascot/256/全身-得意.webp'; demo.hidden = true; next.style.display = 'none';
    text.innerHTML = '对了，新同学怎么称呼？<br><small class="intro-sub">你的大学报告上，会写上这个名字。</small>';
    let idx = Math.floor(Math.random() * nicknameSuggestions.length);
    const f = document.createElement('form'); f.className = 'intro-name-form';
    f.innerHTML = '<input class="intro-name-in" maxlength="12" aria-label="你的名字"><button type="button" class="intro-name-alt">换一个</button><button type="submit" class="intro-go">就叫这个</button><button type="button" class="intro-name-skip">先匿名玩</button><p class="intro-name-err" aria-live="polite"></p>';
    ov.querySelector('.intro-bubble').append(f);
    const inp = f.querySelector('.intro-name-in'); inp.value = nicknameSuggestions[idx];
    setTimeout(() => { inp.focus(); inp.select(); }, 60);
    f.querySelector('.intro-name-alt').addEventListener('click', ev => { ev.stopPropagation(); idx = (idx + 1) % nicknameSuggestions.length; inp.value = nicknameSuggestions[idx]; inp.focus(); inp.select(); });
    f.querySelector('.intro-name-skip').addEventListener('click', ev => { ev.stopPropagation(); naming = false; close(); });
    f.addEventListener('click', ev => ev.stopPropagation());
    f.addEventListener('keydown', ev => ev.stopPropagation());
    f.addEventListener('submit', ev => {
      ev.preventDefault();
      const v = inp.value.trim();
      if (!v || [...v].length > 12) { f.querySelector('.intro-name-err').textContent = v ? '最多 12 个字' : '起个名字吧'; return; }
      nickname = v; nicknameChosen = true; persist(); naming = false;
      seniorNameLater = v; close();
    });
  };
  const show = () => {
    k++;
    if (k >= LINES.length) { if (!free && !replay && !nicknameChosen && !askedName) return askName(); return close(); }
    const L = LINES[k];
    cat.src = 'assets/mascot/256/' + L.e + '.webp';
    if (!reduceMotion) cat.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-14px) scale(1.06,.94)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
    full = L.t; next.textContent = k === LINES.length - 1 ? (free ? '开启我的大学人生' : '冲！点这里开始') : '点一下继续';
    demo.hidden = !L.demo;
    if (L.demo && !demo.childElementCount) {
      const mk = n => { const w = document.createElement('span'); w.className = 'intro-chip'; const ic = document.createElement('span'); renderElementIcon(ic, owned.get(n), true, 46); const t = document.createElement('i'); t.textContent = n; w.append(ic, t); return w; };
      const q = document.createElement('b'); q.className = 'intro-q'; q.textContent = '?';
      demo.append(mk('早八'), q, mk('咖啡'));
    }
    clearInterval(typing);
    if (reduceMotion) { text.innerHTML = full; return; }
    const plain = full.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '');
    let n = 0; text.textContent = '';
    typing = setInterval(() => {
      n += 1; text.textContent = plain.slice(0, n);
      if (n % 2) SFX.tick?.();
      if (n >= plain.length) { clearInterval(typing); typing = 0; text.innerHTML = full; }
    }, 38);
  };
  const advance = () => {
    if (done) return;
    if (typing) { clearInterval(typing); typing = 0; text.innerHTML = full; return; }
    show();
  };
  const close = () => {
    if (done) return; done = true; clearInterval(typing);
    if (!free) try { localStorage.setItem('dxwxhc_intro', '1'); } catch {}
    const from = cat.getBoundingClientRect(); sceneMascot.style.visibility = ''; const to = sceneMascot.getBoundingClientRect(); sceneMascot.style.visibility = 'hidden';
    const fly = cat.cloneNode(); fly.className = 'intro-fly';
    Object.assign(fly.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
    document.body.append(fly); cat.style.visibility = 'hidden';
    ov.classList.add('out');
    if (!reduceMotion && to.width) {
      fly.animate([{ transform: 'none' }, { transform: `translate(${(to.left - from.left) * .5}px,${(to.top - from.top) * .5 - 160}px) scale(.6) rotate(-200deg)`, offset: .55 },
        { transform: `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${to.width / from.width},${to.height / from.height}) rotate(-360deg)` }],
        { duration: 800, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
    }
    setTimeout(() => {
      fly.remove(); ov.remove(); sceneMascot.style.visibility = '';
      if (!reduceMotion) { shake(4); sceneMascot.animate([{ transform: 'translateY(-14px) scale(1.15,.85)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); }
      if (free) {
        seniorTalk('开合！不知道合啥？点左下角「问问学长」。', false, 'proud');
        if (!reduceMotion) drawerGrid.animate([{ transform: 'none' }, { transform: 'translateY(-6px)' }, { transform: 'none' }], { duration: 500, iterations: 2 });
      } else if (!academic.guideDone && guideStep() < GUIDE_STEPS.length) {
        seniorTalk((seniorNameLater ? seniorNameLater + '，' : '') + (touch ? '先点发光的「早八」，再点「咖啡」！快快快！' : '看我的爪子！把发光的「早八」和「咖啡」拖到桌上叠起来！'), false, 'proud');
        startGuide();
      } else if (replay) seniorTalk('开场重播完毕。学长的台词，你都背下来了吧？', false, 'proud');
    }, reduceMotion ? 50 : 830);
  };
  ov.addEventListener('click', ev => { if (ev.target.closest('.intro-skip')) { if (!free && !replay && !nicknameChosen && !askedName) { askName(); return; } close(); } else if (!naming) advance(); });
  ov.addEventListener('keydown', ev => { if (naming) return; if (ev.key === 'Escape') { ev.preventDefault(); close(); } else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); advance(); } });
  ov.tabIndex = -1; setTimeout(() => ov.focus(), 30);
  setTimeout(show, reduceMotion ? 0 : 280);
}
// 手把手三步：当前这一步要用的两张卡发光，其余压暗；爪子反复演示，直到合出顺利毕业
let guideOn = false;
function guideStep() { const k = GUIDE_STEPS.findIndex(g => !owned.has(g.r)); return k < 0 ? GUIDE_STEPS.length : k; }
function guidePair() { return GUIDE_STEPS[guideStep()] || null; }
function paintGuide() {
  const g = guideOn ? guidePair() : null;
  document.body.classList.toggle('guide-first', !!g);
  for (const item of drawerGrid.children) item.classList.toggle('guide-on', !!g && (item.dataset.name === g.a || item.dataset.name === g.b));
  if (g) [...drawerGrid.children].find(x => x.dataset.name === g.a)?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function startGuide() {
  if (guideStep() >= GUIDE_STEPS.length || academic.guideDone) return;
  guideOn = true; paintGuide(); startTutor();
}
function endGuide() { guideOn = false; stopTutor(); academic.guideDone = true; persist(); paintGuide(); }
function guideAfter(name) {
  if (!guideOn) return;
  const touch = !matchMedia('(min-width:761px)').matches;
  if (name === '续命') {
    if (!reduceMotion) { bigShout('天 才 ！'); confettiRain(50); }
    setTimeout(() => seniorTalk('天选之子！第二课：' + (touch ? '点「室友」，再点「图书馆」' : '把「室友」和「图书馆」叠在一起') + '，看看会合出啥？', false, 'shocked'), 1500);
  } else if (name === '学习搭子') {
    setTimeout(() => seniorTalk('有搭子了！最后一课：' + (touch ? '点两次「学习搭子」' : '把「学习搭子」从抽屉拖两次，叠在一起') + '——同一张卡也能自己合！', false, 'proud'), 1500);
  } else if (name === TUT_ENDING) { guideOn = false; academic.guideDone = true; persist(); stopTutor(); paintGuide(); return; }
  else return;
  stopTutor(); paintGuide();
  setTimeout(() => { if (guideOn) startTutor(); }, 2600);
}
document.addEventListener('pointerup', () => { if (guideOn) { clearTimeout(tutorTimer); tutorTimer = setTimeout(() => { if (guideOn && !tutorOn) startTutor(); }, 3500); } }, true);
function renderMainGoal() {
  clearTimeout(goalTimer);
  const i = academic.mainline.semester, g = MAINLINE[i];
  if (!g) { hint.classList.add('hide'); return; }
  hint.classList.remove('complete', 'hide');
  goalLabel.textContent = SCENE_ACADEMIC.semesters[i].name + ' · ' + g.title;
  goalText.textContent = g.goal;
  const maxD = Math.max(1, ...[...owned.keys()].map(depthOf));
  goalHelp.textContent = g.need.type === 'route' ? '当前最远的路线：' + Math.min(mainlineRouteProgress(), 4) + '/4'
    : (g.need.type === 'depth' || g.need.type === 'ending') ? '你目前最深：' + '★'.repeat(Math.min(maxD, 5)) + '　拿新卡继续往下合'
    : (i === 0 && !firstDone ? '从抽屉拖两张卡叠在一起试试' : '卡住了就点左下角「问问学长」');
}
function mainlineAdvance(quiet) {
  let moved = false;
  while (MAINLINE_ON && academic.mainline.semester < MAINLINE.length && mainlineGoalMet(academic.mainline.semester)) {
    const done = MAINLINE[academic.mainline.semester];
    academic.mainline.semester++; academic.credits += SCENE_ACADEMIC.taskBonus; moved = true;
    if (quiet) continue;
    const next = MAINLINE[academic.mainline.semester];
    setTimeout(() => {
      if (done.done) seniorTalk(done.done, false, 'proud');
      SFX.stamp();
      const note = document.getElementById('academicNote');
      if (!reduceMotion && note) note.animate([{ transform: 'rotate(-1deg)' }, { transform: 'rotateX(90deg)', offset: .45 }, { transform: 'rotateX(-20deg) scale(1.08)', offset: .75 }, { transform: 'rotate(-1deg)' }], { duration: 700, easing: 'ease-in-out' });
      if (!reduceMotion) hint.animate([{ scale: '1' }, { scale: '1.15', rotate: '-3deg' }, { scale: '1' }], { duration: 500, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      if (next) setTimeout(() => seniorTalk(next.say, false, 'proud'), done.done ? 2600 : 0);
    }, 30);
  }
  return moved;
}
function refreshAcademic(announce = false, quiet = false) {
  const moved = mainlineAdvance(quiet);
  academicSemester = currentAcademicSemester();
  renderAcademic();
  renderMainGoal();
  academic.stats.semMax = Math.max(academic.stats.semMax, academic.mainline.semester);
  checkAchievements(quiet);
  if (moved && !quiet) updateSeniorRank();
  else if (announce) {
    const line = updateSeniorRank();
    if (line) seniorTalk(line);
  }
  if (MAINLINE_ON && academicSemester >= MAINLINE.length && !academic.graduated) {
    academic.graduated = true; academic.stats.grad++;
    endingQueue.push({ graduation: true });
    setTimeout(() => {
      if (!discoveryActive && !pendingDiscoveries.length && !endingOverlay.classList.contains('show')) showNextEnding();
    }, 0);
  }
}
function academicAwardDiscovery() {
  academic.credits++;
  academic.stats.discover++;
  refreshAcademic(false);
  persist();
}
function academicAwardFirst(name) {
  if (academic.firstNames.includes(name)) return;
  academic.firstNames.push(name);
  markRarity(name);
  academic.stats.first = academic.firstNames.length;
  academic.credits += 2;
  refreshAcademic(true);
  persist();
}
function academicAwardEnding(name) {
  if (academic.endingNames.includes(name)) return;
  academic.endingNames.push(name);
  academic.credits += 5;
  setTimeout(renderEndingWall, 0);
  refreshAcademic(true);
  persist();
}
const synthTimes = [];
function academicRecordSynthesis(run) {
  academic.stats.synth++;
  const now = Date.now(); synthTimes.push(now); while (synthTimes.length && now - synthTimes[0] > 60000) synthTimes.shift();
  academic.stats.burst = Math.max(academic.stats.burst, synthTimes.length);
  academic.stats[run.mode]++;
  if (run.a === run.b) academic.stats.self++;
  if (run.a === '食堂' || run.a === '外卖' || run.b === '食堂' || run.b === '外卖') academic.stats.food++;
  if (run.preset) academic.stats.preset++;
  academic.stats.comboMax = Math.max(academic.stats.comboMax, run.combo);
  refreshAcademic(false);
  persist();
}
function academicRecordCopy() {
  academic.stats.copy++;
  refreshAcademic(false);
  persist();
}
// 存档文本 -> 存档对象；坏的、不认识的一律返回 null（读取和导入共用）
function parseSave(raw) {
  let s; try { s = JSON.parse(raw); } catch { return null; }
  const named = list => Array.isArray(list) && list.every(el => el && typeof el.name === 'string');
  if (!named(s?.owned) || !named(s.canvas ?? []) || !Array.isArray(s.achieved ?? []) || !Number.isSafeInteger(s.steps ?? 0)) return null;
  if (s.v === 2) return s;
  if (s.v === 1) return { ...s, academic: freshAcademic(migratedAcademicCredits(s), s.achieved) };
  return null;
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = parseSave(raw);
    if (!s) { // 读不出来就另存一份再重新开始，不直接盖掉
      localStorage.setItem(SAVE_KEY + '_bad', raw);
      setTimeout(() => toast('上次的存档读不出来，已经另存一份，先从头开始'), 1500);
    }
    return s;
  } catch { storageOk = false; return null; }
}
// 别的标签页存了新进度：这一页不再写入，等玩家切回来时重新读取
let saveStale = false;
const refreshIfStale = () => { if (saveStale && !document.hidden) location.reload(); };
addEventListener('storage', ev => { if (ev.key === SAVE_KEY || ev.key === null) saveStale = true; });
addEventListener('focus', refreshIfStale);
document.addEventListener('visibilitychange', refreshIfStale);
document.addEventListener('pointerdown', refreshIfStale, true);
function persist() {
  if (!storageOk || saveStale) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: SAVE_V, playerId, steps, firstDone, nickname, nicknameChosen,
      achieved: [...achieved], academic,
      owned: [...owned.values()],
      graffiti: graffitiCount,
      canvas: [...cards.values()].map(c => ({ name: c.name, cx: c.x + c.w / 2, cy: c.y + c.h / 2 })),
    }));
  } catch { storageOk = false; }
}

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}
function graffitiTarget() {
  return Math.min(SCENE_GRAFFITI.length, Math.floor(Math.max(0, owned.size - STARTING.length) / 2));
}
// 涂鸦不要被软木板挡住：和软木板重叠时，往下挪到板子下面
function graffitiClear(el) {
  const board = document.querySelector('.wall .board'); if (!board || !el.isConnected) return;
  const b = board.getBoundingClientRect(), c = canvas.getBoundingClientRect();
  if (!c.height) return;
  if (el.dataset.top0) el.style.top = el.dataset.top0; else el.dataset.top0 = el.style.top;
  const r = el.getBoundingClientRect();
  if (r.top < b.bottom && r.bottom > b.top && r.left < b.right && r.right > b.left) {
    el.style.top = Math.min(90, (b.bottom - c.top + 10) / c.height * 100) + '%';
  }
}
addEventListener('resize', () => canvas.querySelectorAll('.g').forEach(graffitiClear));
function appendGraffiti(index, animate) {
  const g = SCENE_GRAFFITI[index];
  const el = document.createElement('div');
  el.className = 'g' + (g[4] ? ' ' + g[4] : '');
  el.textContent = g[0];
  el.style.left = g[1] + '%';
  el.style.top = g[2] + '%';
  el.style.transform = `rotate(${g[3]}deg)`;
  canvas.insertBefore(el, hint); graffitiClear(el);
  if (animate) requestAnimationFrame(() => el.classList.add('on'));
  else el.classList.add('on');
}
function updateGraffiti(animate = true) {
  const target = graffitiTarget();
  while (graffitiCount < target) {
    appendGraffiti(graffitiCount, animate);
    graffitiCount++;
  }
}
function restoreGraffiti(save) {
  canvas.querySelectorAll('.g').forEach(el => el.remove());
  const target = graffitiTarget();
  graffitiCount = Number.isInteger(save?.graffiti) ? Math.max(0, Math.min(save.graffiti, target)) : 0;
  for (let i = 0; i < graffitiCount; i++) appendGraffiti(i, false);
  updateGraffiti(false);
}
function canvasRect() { return canvas.getBoundingClientRect(); }
function clampPos(x, y, w, h) {
  const r = canvasRect();
  return {
    x: Math.max(4, Math.min(x, r.width - w - 4)),
    y: Math.max(4, Math.min(y, r.height - h - 4)),
  };
}
function updateClear() { clearBtn.style.display = 'none'; const t = document.getElementById('tidyDesk'); if (t) t.hidden = cards.size < 2; }

// ---- 路线面板（进度只数预设表里的 4 个普通元素）----
function buildRoutes() {
  routesBody.textContent = '';
  for (const r of ROUTES) {
    const row = document.createElement('div');
    row.className = 'route'; row.dataset.route = r.route;
    const head = document.createElement('div'); head.className = 'route-head';
    const re = document.createElement('span'); re.className = 're'; renderElementIcon(re, r, true, 22);
    const rn = document.createElement('span'); rn.className = 'rn'; rn.textContent = r.short || r.route;
    const rc = document.createElement('span'); rc.className = 'rc'; rc.textContent = '0/4';
    head.append(re, rn, rc);
    const cells = document.createElement('div'); cells.className = 'cells';
    for (let i = 0; i < 4; i++) cells.appendChild(document.createElement('i'));
    row.append(head, cells);
    row.title = r.ending;
    routesBody.appendChild(row);
  }
}
function routeProgress(route, endingName) {
  const required = ROUTE_RULES.get(route)?.names || new Set();
  let n = 0;
  for (const name of required) if (owned.has(name)) n++;
  return n;
}
function updateRoutes(announce = false) {
  drawerGrid.querySelectorAll('.final-hint').forEach(el => el.classList.remove('final-hint'));
  canvas.querySelectorAll('.final-hint').forEach(el => el.classList.remove('final-hint'));
  for (const r of ROUTES) {
    const row = routesBody.querySelector('.route[data-route="' + r.route + '"]');
    if (!row) continue;
    const done = achieved.has(r.ending);
    const shown = Math.min(routeProgress(r.route, r.ending), 4);
    const ready = shown === 4 && !done;
    const becameReady = ready && !row.classList.contains('ready');
    const prevShown = +row.dataset.shown || 0; row.dataset.shown = shown;
    if (shown > prevShown && prevShown >= 0 && row.dataset.init) {
      SFX.stamp(); routeDot(row);
      if (!reduceMotion) row.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3) rotate(-4deg)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    }
    row.dataset.init = '1';
    row.querySelector('.rc').textContent = done ? '达成' : shown + '/4';
    row.querySelectorAll('.cells i').forEach((c, i) => c.classList.toggle('on', i < shown));
    row.classList.toggle('done', done);
    row.classList.toggle('ready', ready);
    if (ready) {
      const [a, b] = ROUTE_RULES.get(r.route).recipe;
      const first = [...drawerGrid.children].find(el => el.dataset.name === a);
      const second = [...drawerGrid.children].find(el => el.dataset.name === b);
      for (const rec of cards.values()) rec.el.classList.toggle('final-hint', rec.name === a || rec.name === b);
      for (const el of [first, second]) {
        if (!el) continue;
        el.classList.add('final-hint');
        el.scrollIntoView({ block: 'nearest', inline: 'center' });
      }
      if (becameReady || announce) seniorTalk('集齐了！把「' + a + '」和「' + b + '」合在一起，亲手合成「' + r.ending + '」吧。', true, 'proud');
    }
  }
}
let lastMid = null;
function routeDot(row) {
  if (reduceMotion || !lastMid) return;
  const from = fxPoint(lastMid), a = row.getBoundingClientRect(), st = stageEl.getBoundingClientRect();
  const to = { x: a.left - st.left + a.width / 2, y: a.top - st.top + a.height / 2 };
  const d = document.createElement('div'); d.className = 'route-dot'; fxLayer.appendChild(d);
  d.animate([{ transform: `translate(${from.x - 9}px,${from.y - 9}px) scale(1)` }, { transform: `translate(${(from.x + to.x) / 2}px,${Math.min(from.y, to.y) - 60}px) scale(1.6)`, offset: .5 }, { transform: `translate(${to.x - 9}px,${to.y - 9}px) scale(.6)` }], { duration: 560, easing: 'ease-in-out' }).onfinish = () => d.remove();
}
function flashRoutes() {
  routesEl.classList.remove('flash');
  void routesEl.offsetWidth; // 重启动画
  routesEl.classList.add('flash');
  setTimeout(() => routesEl.classList.remove('flash'), 650);
}
routesToggle.addEventListener('click', () => {
  const open = routesEl.classList.toggle('open');
  routesToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
});

// ---- 结局判定与奖状----
// 只有亲手合成出结局元素才达成；4/4 路线只负责提示，不自动加入结局。
function checkEndings() {
  const newly = [];
  for (const r of ROUTES) {
    if (!achieved.has(r.ending) && owned.has(r.ending)) {
      achieved.add(r.ending);
      newly.push({ ...r, steps });
    }
  }
  if (!newly.length) return;
  updateRoutes();
  endingQueue.push(...newly);
  for (const item of newly) academicAwardEnding(item.ending);
  if (!endingOverlay.classList.contains('show')) showNextEnding();
}
// 隐藏结局：合成出被标记为隐藏结局的元素即达成，复用报告并标注"隐藏结局"。
function achieveHidden(res) {
  if (achieved.has(res.name)) return;
  achieved.add(res.name);
  updateRoutes();
  endingQueue.push({ ending: res.name, emoji: res.emoji, icon: res.icon, desc: res.desc, steps, hidden: true });
  academicAwardEnding(res.name);
  if (!endingOverlay.classList.contains('show')) showNextEnding();
}
// 全部可合成的元素（含彩蛋），图鉴和墙上计数用
const allElements = () => [...new Map([...STARTING, ...ALL_RECIPES, ...EGG_MAP.values()].map(el => [el.name, el])).values()];
// ---- 我的大学结局收藏：解锁过的结局排成一排，最后一格是“？” ----
function renderEndingWall() {
  const list = document.getElementById('endingWallList'); if (!list) return;
  const names = academic.endingNames;
  document.getElementById('endingWallN').textContent = names.length ? '已解锁 ' + names.length + ' 种' : '还没解锁，合得越深越接近';
  list.replaceChildren(...names.slice(-6).map(n => {
    const el = owned.get(n) || ROUTES.find(r => r.ending === n) || { name: n, emoji: '🎓' };
    const b = document.createElement('span'); b.className = 'ew-i'; b.title = n;
    renderElementIcon(b, el, true, 26); return b;
  }));
  const q = document.createElement('span'); q.className = 'ew-q'; q.textContent = '？'; list.append(q);
}
document.getElementById('endingWall').addEventListener('click', () => {
  const names = academic.endingNames, grid = document.getElementById('endingsGrid');
  grid.replaceChildren(...names.map(n => {
    const el = owned.get(n) || ROUTES.find(r => r.ending === n) || { name: n, emoji: '🎓' };
    const b = document.createElement('div'); b.className = 'fd-item ed-item';
    const ic = document.createElement('span'); renderElementIcon(ic, el, true, 52);
    const t = document.createElement('b'); t.textContent = n;
    const d = document.createElement('small'); d.textContent = el.desc || '';
    b.append(ic, t, d); return b;
  }));
  const q = document.createElement('div'); q.className = 'fd-item ed-item ed-q'; q.innerHTML = '<span class="ed-qm">？</span><b>还有没找到的</b><small>合得越深（★越多），越可能合出新的大学结局</small>'; grid.append(q);
  document.getElementById('endingsCount').textContent = names.length ? '已解锁 ' + names.length + ' 种，还有没找到的。' : '还一个都没有。合到第 5 层，说不定就有了。';
  pausePhoneQueue(); document.getElementById('endingsDialog').showModal();
});
document.getElementById('endingsClose').addEventListener('click', () => document.getElementById('endingsDialog').close());
document.getElementById('endingsDialog').addEventListener('close', showNextPhoneMessage);
function showNextEnding() {
  if (discoveryActive || pendingDiscoveries.length) { noteQueuedEnding(); return; }
  const r = endingQueue.shift();
  if (r) openEnding(r);
}
function reportKeywords() {
  const picked = [];
  const take = item => {
    if (owned.has(item[0]) && !picked.some(k => k[0] === item[0])) picked.push(item);
  };
  SCENE_REPORT.keywords.forEach(take);
  if (picked.length < 3) SCENE_REPORT.fallback.forEach(take);
  return picked.slice(0, 3);
}
function graffitiSnapshot() {
  return [...canvas.querySelectorAll('.g')].map(el => ({
    text: el.textContent,
    left: parseFloat(el.style.left),
    top: parseFloat(el.style.top),
    angle: Number(el.style.transform.match(/rotate\(([-\d.]+)deg\)/)?.[1] || 0),
    stain: el.classList.contains('stain'),
  }));
}
function openEnding(r) {
  pausePhoneQueue();
  const graduation = r.graduation === true;
  seniorTalk(graduation ? SCENE_ACADEMIC.graduation.line : r.ending === TUT_ENDING ? '恭喜毕业！学长读了七年都没毕业，你一下就毕了？！' : r.hidden ? '「' + r.ending + '」？！这种大学结局，学长读了七年都没见过！' : (SCENE_FEEDBACK.endings[r.ending] || SCENE_FEEDBACK.endings.default), true);
  const keywords = reportKeywords();
  certData = graduation ? {
    emoji: SCENE_ACADEMIC.graduation.emoji, icon: SCENE_ACADEMIC.graduation.icon, name: SCENE_ACADEMIC.graduation.name,
    steps, nickname: nicknameChosen ? nickname : '匿名同学', hidden: false, keywords, graffiti: graffitiSnapshot(),
    graduation: true, credits: academic.credits, semester: '毕业', firstCount: academic.firstNames.length, endingCount: academic.endingNames.length,
  } : {
    emoji: r.emoji, icon: r.icon, name: r.ending, steps: r.steps,
    nickname: nicknameChosen ? nickname : '匿名同学',
    hidden: !!r.hidden, keywords, graffiti: graffitiSnapshot(),
  };
  certTag.textContent = graduation ? SCENE_ACADEMIC.graduation.tag : '大 学 结 局 达 成';
  certTag.hidden = false;
  certTitle.textContent = graduation ? SCENE_ACADEMIC.graduation.title : SCENE_REPORT.title;
  renderElementIcon(certEmoji, certData, true, 112);
  certName.textContent = certData.name;
  certSteps.textContent = certData.steps;
  certNick.textContent = certData.nickname;
  const certAcademic = document.getElementById('certAcademic');
  certAcademic.hidden = !graduation;
  document.getElementById('certName').classList.toggle('grad', graduation);
  certRetake.hidden = !(graduation && ROUTES.some(r => !academic.endingNames.includes(r.ending)));
  certRetake.textContent = (SCENE_ACADEMIC.retake || {}).button || '再读一遍大学';
  if (graduation && !certRetake.hidden) setTimeout(() => seniorTalk((SCENE_ACADEMIC.retake || {}).line || '要不要再读一遍？', true, 'proud'), 1800);
  certAcademic.textContent = graduation ? ` · 学分 ${certData.credits} · 隐藏梗 ${certData.firstCount} · 结局 ${certData.endingCount}` : '';
  certKeywords.replaceChildren(...keywords.map(k => {
    const span = document.createElement('span');
    span.className = 'kw';
    span.textContent = k[0];
    return span;
  }));
  certComment.textContent = r.hidden && r.desc ? r.desc : (keywords[0]?.[1] || '');
  certMascot.src = SCENE_REPORT.mascot;
  certSign.textContent = SCENE_REPORT.signature;
  certSeal.textContent = SCENE_REPORT.seal.join('\n');
  certBg.replaceChildren(...certGraffitiLayout([...canvas.querySelectorAll('.g')].map(el => el.textContent)).map(g => {
    const span = document.createElement('span');
    span.className = 'cg ' + g.side; span.textContent = g.text; span.style.top = g.top + '%';
    return span;
  }));
  certStatus.textContent = '图片存不下来时，可以直接截图分享';
  if (!endingOverlay.classList.contains('show')) endingFocus = document.activeElement;
  document.getElementById('app').inert = true;
  endingOverlay.classList.add('show');
  playSound('ending');
  certContinue.focus();
  if (r.hidden && !reduceMotion) confettiRain(80);
}
function closeEnding() {
  if (!endingOverlay.classList.contains('show')) return;
  if (certData?.name === TUT_ENDING && !academic.tutTold) { academic.tutTold = true; persist(); setTimeout(() => showIntro(false, FREE_LINES, true), 600); }
  if (endingQueue.length) { showNextEnding(); return; }
  endingOverlay.classList.remove('show');
  document.getElementById('app').inert = false;
  endingFocus?.focus();
  showNextDiscoveryCard();
  showNextPhoneMessage();
}
certContinue.addEventListener('click', closeEnding);
const certRetake = document.getElementById('certRetake');
certRetake.addEventListener('click', () => {
  // 再读一遍：从大三上开始，只算没走过的路；元素、图鉴、结局全部保留
  academic.mainline = { semester: 4, round: academic.mainline.round + 1, base: [...academic.endingNames], restored: true };
  academic.stats.retake++;
  academic.graduated = false;
  closeEnding();
  refreshAcademic(false, true);
  updateSeniorRank();
  persist();
  seniorTalk((SCENE_ACADEMIC.retake || {}).start || '这次换条没走过的路！', false, 'proud');
  setTimeout(() => seniorTalk(MAINLINE[4].say, false, 'proud'), 2600);
});
certSave.addEventListener('click', () => { if (certData) saveCertImage(certData); });
endingOverlay.addEventListener('click', ev => { if (ev.target === endingOverlay) closeEnding(); });
document.addEventListener('keydown', ev => {
  if (!endingOverlay.classList.contains('show')) return;
  if (ev.key === 'Escape') closeEnding();
  if (ev.key === 'Tab') {
    ev.preventDefault();
    (document.activeElement === certSave ? certContinue : certSave).focus();
  }
});

// 把大学人格报告画成图片，保存时包含玩家关键词与课桌刻字（不依赖外部库）
function fitFont(x, text, maxW, base, weight, font) {
  let size = base;
  x.font = (weight ? weight + ' ' : '') + size + 'px ' + font;
  while (x.measureText(text).width > maxW && size > 16) { size -= 2; x.font = (weight ? weight + ' ' : '') + size + 'px ' + font; }
}
// 报告上的课桌刻字只放在左右两条边上竖排，不压标题和正文
function certGraffitiLayout(texts) {
  const list = texts.map(t => String(t).trim()).filter(Boolean).slice(0, 8);
  const per = Math.ceil(list.length / 2) || 1;
  return list.map((text, i) => {
    const side = i % 2 ? 'r' : 'l', k = Math.floor(i / 2);
    return { text: text.length > 9 ? text.slice(0, 9) + '…' : text, side, top: 6 + (88 / per) * k + (side === 'r' ? 44 / per : 0) };
  });
}
function drawCertImage(d, icon = null, mascot = null) {
  const W = 720, H = 800, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const scale = W / 420;
  const body = '"Noto Sans SC", system-ui, "Microsoft YaHei", sans-serif';
  const hand = '"ZCOOL KuaiLe", "Noto Sans SC", sans-serif';
  const pen = '"Long Cang", "ZCOOL KuaiLe", cursive';
  x.fillStyle = '#fff6e3'; x.fillRect(0, 0, W, H);
  x.save();
  x.beginPath(); x.rect(8, 8, W - 16, H - 16); x.clip();
  x.globalAlpha = .3;
  for (const g of certGraffitiLayout(d.graffiti.map(g => g.text))) {
    x.fillStyle = '#8a6a4a'; x.font = `${15 * scale}px ${pen}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const cx = g.side === 'l' ? 26 * scale : W - 26 * scale;
    let cy = H * g.top / 100 + 10;
    for (const ch of g.text) { x.fillText(ch, cx, cy); cy += 16 * scale; }
  }
  x.restore();
  x.strokeStyle = '#b8322a'; x.lineWidth = 8; x.strokeRect(20, 20, W - 40, H - 40);
  x.lineWidth = 6; x.strokeRect(38, 38, W - 76, H - 76);
  const sealX = W - (18 + 31) * scale, sealY = (18 + 31) * scale;
  x.save(); x.translate(sealX, sealY); x.rotate(-16 * Math.PI / 180);
  x.strokeStyle = '#d23a2e'; x.lineWidth = 3 * scale;
  x.beginPath(); x.arc(0, 0, 31 * scale, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#d23a2e'; x.font = `${12 * scale}px ${hand}`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(SCENE_REPORT.seal[0], 0, -10 * scale);
  x.fillText(SCENE_REPORT.seal[1], 0, 12 * scale); x.restore();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (d.hidden) {
    x.textAlign = 'left'; x.fillStyle = '#b8322a'; x.font = `20px ${body}`; x.fillText('隐 藏 结 局 达 成', 52, 52);
  } else if (d.graduation) {
    x.textAlign = 'left'; x.fillStyle = '#b8322a'; x.font = `20px ${body}`; x.fillText(SCENE_ACADEMIC.graduation.tag, 52, 52);
  }
  x.textAlign = 'center'; x.fillStyle = '#b8322a'; x.font = `48px ${hand}`;
  x.fillText(d.graduation ? SCENE_ACADEMIC.graduation.title : SCENE_REPORT.title, W / 2, 92);
  if (icon?.image) {
    x.drawImage(icon.image, W / 2 - 80, 140, 160, 160);
  } else {
    x.font = `${151}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    x.fillText(icon?.visual?.emoji || d.emoji, W / 2, 220);
  }
  x.fillStyle = '#4a2a1a'; fitFont(x, (d.graduation ? '毕业 · ' : '结局 · ') + d.name, W - 140, 55, '', hand);
  x.fillText((d.graduation ? '毕业 · ' : '结局 · ') + d.name, W / 2, 340);
  x.fillStyle = '#6a4a33'; x.font = `20px ${body}`;
  if (d.graduation) {
    x.fillStyle = '#4a2a1a'; x.font = `26px ${body}`;
    x.fillText(`学分 ${d.credits} · 隐藏梗 ${d.firstCount} · 结局 ${d.endingCount}`, W / 2, 400);
    x.fillStyle = '#6a4a33'; x.font = `20px ${body}`;
    x.fillText(`合成 ${d.steps} 步 · ${d.nickname}`, W / 2, 444);
  } else {
    x.font = `26px ${body}`; x.fillStyle = '#4a2a1a'; x.fillText(`我的大学，结局是「${d.name}」`, W / 2, 400);
    x.fillStyle = '#6a4a33'; x.font = `20px ${body}`;
    x.fillText(`合成 ${d.steps} 步 · ${d.nickname}`, W / 2, 444);
  }
  x.font = `26px ${hand}`;
  const chipWidths = d.keywords.map(k => x.measureText(k[0]).width + 32);
  const chipsW = chipWidths.reduce((a, b) => a + b, 0) + 12 * (d.keywords.length - 1);
  let chipX = (W - chipsW) / 2;
  d.keywords.forEach((k, i) => {
    const w = chipWidths[i];
    x.fillStyle = '#fde3c8'; x.strokeStyle = '#7a4a2e'; x.lineWidth = 4;
    x.beginPath(); x.roundRect(chipX, 474, w, 48, 24); x.fill(); x.stroke();
    x.fillStyle = '#4a2a1a'; x.textAlign = 'center'; x.fillText(k[0], chipX + w / 2, 498);
    chipX += w + 12;
  });
  x.textAlign = 'center'; x.fillStyle = '#6a4a33';
  fitFont(x, d.keywords[0]?.[1] || '', W - 140, 24, '', body); x.fillText(d.keywords[0]?.[1] || '', W / 2, 566);
  x.textAlign = 'right'; x.fillStyle = '#2c4a8c'; x.font = `34px ${pen}`;
  if (mascot) {
    const mascotSize = 104, gap = 12;
    const mascotX = Math.max(50, W - 58 - x.measureText(SCENE_REPORT.signature).width - mascotSize - gap);
    x.drawImage(mascot, mascotX, 626, mascotSize, mascotSize);
  }
  x.fillText(SCENE_REPORT.signature, W - 58, 682);
  return cv;
}
// ---- 分享：手机走系统分享面板（可直接发微信），电脑复制到剪贴板并下载 ----
let qrImagePromise = null;
function loadQr() { if (!SCENE_SHARE.qr) return null; return qrImagePromise || (qrImagePromise = loadIconImage({ src: SCENE_SHARE.qr }).catch(() => null)); }
function drawQr(x, qr, left, top, size, label) {
  if (!qr) return;
  x.save();
  x.fillStyle = '#fff6e3'; x.strokeStyle = '#7a4a2e'; x.lineWidth = 3;
  x.beginPath(); x.roundRect(left - 8, top - 8, size + 16, size + 44, 12); x.fill(); x.stroke();
  x.drawImage(qr, left, top, size, size);
  x.fillStyle = '#4a2a1a'; x.font = '20px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(label || '扫码来合成', left + size / 2, top + size + 18);
  x.restore();
}
async function deliverImage(blob, filename, title) {
  const file = new File([blob], filename, { type: 'image/png' });
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title, text: title + ' —— 大学无限合成' }); return '已打开分享面板，选微信就能发给好友'; }
    catch (e) { if (e?.name === 'AbortError') return '取消分享了，图片还可以再点一次'; }
  }
  let copied = false;
  try { if (navigator.clipboard && window.ClipboardItem) { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); copied = true; } } catch {}
  try {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch {}
  return copied ? '图片已复制，打开微信直接粘贴（Ctrl+V）就能发；也已经下载了一份' : '图片已下载，发给好友或发朋友圈吧';
}
async function saveCertImage(d) {
  const feedback = msg => { if (certData === d) certStatus.textContent = msg; };
  try {
    if (document.fonts && document.fonts.load) {
      try {
        await Promise.all([
          document.fonts.load('170px "Noto Color Emoji"', d.emoji),
          document.fonts.load('28px "ZCOOL KuaiLe"', (d.graduation ? SCENE_ACADEMIC.graduation.title : SCENE_REPORT.title) + d.keywords.map(k => k[0]).join('')),
          document.fonts.load('24px "Long Cang"', SCENE_REPORT.signature + d.graffiti.map(g => g.text).join('')),
        ]);
      } catch {}
    }
    const [icon, mascot] = await Promise.all([
      loadElementIconImage(d),
      loadIconImage({ src: SCENE_REPORT.mascot }).catch(() => null),
    ]);
    const qr = await loadQr();
    const cv = drawCertImage(d, icon, mascot);
    drawQr(cv.getContext('2d'), qr, 58, 600, 120, '扫码来合成');
    const blob = await new Promise(resolve => cv.toBlob(resolve, 'image/png'));
    if (!blob) { feedback('可以直接截图分享'); return; }
    feedback(await deliverImage(blob, '大学无限合成-' + d.name + '.png', (d.graduation ? '我从大学毕业了：' : '我的大学结局：') + d.name));
  } catch { feedback('可以直接截图分享'); }
}

function drawDiscoveryImage(d, icon = null, mascot = null) {
  const W = 720, H = 960, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const body = '"Noto Sans SC", system-ui, "Microsoft YaHei", sans-serif';
  const hand = '"ZCOOL KuaiLe", "Noto Sans SC", sans-serif';
  const pen = '"Long Cang", "ZCOOL KuaiLe", cursive';
  x.fillStyle = '#fff6e3'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#b8322a'; x.lineWidth = 8; x.strokeRect(20, 20, W - 40, H - 40);
  x.lineWidth = 6; x.strokeRect(38, 38, W - 76, H - 76);
  x.save();
  x.translate(W - 88, 88); x.rotate(-16 * Math.PI / 180);
  x.strokeStyle = '#d23a2e'; x.lineWidth = 4;
  x.beginPath(); x.arc(0, 0, 42, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#d23a2e'; x.font = `16px ${hand}`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(SCENE_REPORT.seal[0], 0, -14);
  x.fillText(SCENE_REPORT.seal[1], 0, 16); x.restore();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#b8322a'; x.font = `52px ${hand}`;
  x.fillText(SCENE_SHARE.title, W / 2, 100);
  if (icon?.image) {
    x.drawImage(icon.image, W / 2 - 96, 152, 192, 192);
  } else {
    x.font = '172px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    x.fillText(icon?.visual?.emoji || d.emoji, W / 2, 248);
  }
  x.fillStyle = '#4a2a1a';
  fitFont(x, d.name, W - 140, 58, '', hand); x.fillText(d.name, W / 2, 400);
  x.font = `28px ${body}`; x.fillStyle = '#6a4a33';
  const lines = [];
  let line = '';
  for (const char of Array.from(d.desc || '')) {
    if (x.measureText(line + char).width > W - 150 && line) { lines.push(line); line = char; }
    else line += char;
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((text, i) => x.fillText(text, W / 2, 466 + i * 42));
  const finder = '发现者：' + d.nickname;
  fitFont(x, finder, W - 130, 28, '900', body); x.fillText(finder, W / 2, 612);
  const date = new Date(d.firstTime);
  const time = Number.isNaN(date.getTime()) ? new Date() : date;
  const timeText = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(time);
  x.fillStyle = '#6a4a33'; x.font = `24px ${body}`; x.fillText('发现时间：' + timeText, W / 2, 660);
  x.strokeStyle = '#d8c5aa'; x.lineWidth = 2; x.beginPath(); x.moveTo(82, 712); x.lineTo(W - 82, 712); x.stroke();
  if (mascot) x.drawImage(mascot, 82, 752, 128, 128);
  x.textAlign = 'right'; x.fillStyle = '#2c4a8c'; x.font = `34px ${pen}`;
  x.fillText('—— 老猫学长', W - 82, 824);
  x.textAlign = 'center'; x.fillStyle = '#2c4a8c';
  const url = SCENE_SHARE.url || location.host + location.pathname.replace(/index\.html$/, '');
  fitFont(x, url, W - 120, 25, '', body); x.fillText(url, W / 2, 900);
  return cv;
}
async function saveDiscoveryShare(item) {
  if (!item?.secret || item.ending || discoveryShare.disabled) return;
  clearTimeout(discoveryAutoTimer);
  const d = {
    name: item.res.name, emoji: item.res.emoji, icon: item.res.icon,
    desc: item.res.desc || '一个值得收进图鉴的新梗',
    nickname: nicknameChosen ? nickname : '匿名同学',
    firstTime: new Date().toISOString(),
  };
  discoveryShare.disabled = true;
  discoveryShare.textContent = '生成中…';
  try {
    if (document.fonts && document.fonts.load) {
      try {
        await Promise.all([
          document.fonts.load('170px "Noto Color Emoji"', d.emoji),
          document.fonts.load('52px "ZCOOL KuaiLe"', SCENE_SHARE.title + d.name),
          document.fonts.load('34px "Long Cang"', '—— 老猫学长'),
        ]);
      } catch {}
    }
    const [icon, mascot] = await Promise.all([
      loadElementIconImage(d),
      loadIconImage({ src: SCENE_SHARE.mascot }).catch(() => null),
    ]);
    const cv = drawDiscoveryImage(d, icon, mascot);
    drawQr(cv.getContext('2d'), await loadQr(), 305, 734, 110, '扫码来合成');
    const blob = await new Promise(resolve => cv.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('empty_image');
    toast(await deliverImage(blob, '大学无限合成-隐藏梗-' + d.name.replace(/[\\/:*?"<>|]/g, '-') + '.png', '我合出了隐藏梗「' + d.name + '」'));
  } catch { toast('分享图生成失败，可以直接截图分享'); }
  finally {
    discoveryShare.disabled = false;
    discoveryShare.textContent = '晒一下';
  }
}

function addOwned(el, animate = true) {
  if (owned.has(el.name)) return false;
  // hidden 标记来自配方的 hiddenEnding（新结果）或存档恢复；路线进度不数结局元素
  owned.set(el.name, { name: el.name, emoji: el.emoji, desc: el.desc, route: el.route || '无', ...(el.icon ? { icon: el.icon } : {}), ...(Number.isInteger(el.d) ? { d: el.d } : {}), ...(el.hiddenEnding === true || el.hidden === true ? { hidden: true } : {}) });
  if (isEndingCard(el.name)) { updateRoutes(); updateDrawerCount(); setTimeout(renderEndingWall, 0); if (animate) { updateGraffiti(); academicAwardDiscovery(); } return true; }
  const item = document.createElement('div');
  item.className = 'bar-item drawer-card' + (animate ? ' new' : '');
  item.dataset.name = el.name;
  const e = document.createElement('span'); e.className = 'e'; renderElementIcon(e, el, true, 54);
  const n = document.createElement('span'); n.className = 'n'; n.textContent = el.name;
  item.append(e, n);
  // 起始 8 张固定在最前；之后的元素“最新的排最前”
  const isStart = STARTING.some(st => st.name === el.name);
  if (isStart) drawerGrid.appendChild(item);
  else drawerGrid.insertBefore(item, drawerGrid.children[STARTING.length] || null);
  attachBarPointer(item);
  paintStars(item, el.name);
  if (typeof applyDrawerFilter === 'function') applyDrawerFilter(item);
  markRarity(el.name);
  updateRoutes();
  updateDrawerCount();
  if (animate) updateGraffiti();
  if (animate) academicAwardDiscovery();
  if (animate && owned.size > STARTING.length && Math.random() < .45) phoneRing();
  return true;
}

// 合完 = 用到它的配方全都合出来过，再拿它也合不出新东西了
function isSpent(name) {
  return ![...ALL_RECIPES, ...EGG_MAP.values()].some(p => (p.a === name || p.b === name) && !owned.has(p.name));
}
function updateSpent() {
  let any = false;
  for (const item of drawerGrid.children) { const spent = isSpent(item.dataset.name); item.classList.toggle('spent', spent); any ||= spent; }
  if (any && !guideOn && academic.guideDone && !academic.tipSpent) {
    academic.tipSpent = true; persist();
    seniorTalk('盖了「合完」章的卡，已经榨不出新东西了，学长帮你挪到抽屉最后面。', false, 'proud');
  }
}

function updateDrawerCount() {
  ownedCount.textContent = '已发现 ' + Math.max(0, owned.size - STARTING.length);
}

// 同一个名字永远用第一次得到的图标
function canonicalEl(el) {
  const base = owned.get(el.name);
  if (!base) return el;
  const r = { ...el, emoji: base.emoji || el.emoji };
  if (base.icon) r.icon = base.icon; else delete r.icon;
  return r;
}
function starsOf(name) { const d = depthOf(name); return d >= 2 ? '★'.repeat(Math.min(d, 5)) + (d > 5 ? '+' : '') : ''; }
function paintStars(node, name) {
  let st = node.querySelector(':scope > .dstar');
  const t = STARTING.some(x => x.name === name) ? '' : starsOf(name);
  node.classList.toggle('is-ending', isEndingCard(name));
  if (!t) { st?.remove(); node.classList.remove('deep4'); return; }
  if (!st) { st = document.createElement('span'); st.className = 'dstar'; node.append(st); }
  st.textContent = t; node.classList.toggle('deep4', depthOf(name) === 4);
  node.classList.toggle('is-ending', isEndingCard(name));
}
function spawnCard(el, x, y) {
  el = canonicalEl(el);
  const id = 'card' + (++cardSeq);
  const c = document.createElement('div');
  c.className = 'card dcard';
  c.dataset.id = id;
  const e = document.createElement('span'); e.className = 'e'; renderElementIcon(e, el, true, 72); c.style.setProperty('--fd', (-Math.random() * 3).toFixed(2) + 's');
  const n = document.createElement('span'); n.className = 'n'; n.textContent = el.name;
  const tip = document.createElement('span'); tip.className = 'tip'; tip.textContent = el.desc || '';
  c.append(e, n); if (el.desc) c.append(tip);
  paintStars(c, el.name);
  canvas.appendChild(c);
  const w = c.offsetWidth, h = c.offsetHeight;
  const p = clampPos(x - w / 2, y - h / 2, w, h);
  c.style.left = p.x + 'px'; c.style.top = p.y + 'px'; c.style.zIndex = ++zTop;
  const rec = { el: c, name: el.name, emoji: el.emoji, icon: el.icon, desc: el.desc, x: p.x, y: p.y, w, h, busy: false };
  cards.set(id, rec);
  attachCardPointer(rec);
  updateClear();
  return rec;
}
function defaultSpot() {
  const r = canvasRect();
  const jitter = (cards.size % 6) * 22;
  return { x: r.width / 2 + jitter - 60, y: r.height / 2 + jitter - 40 };
}
function removeCard(rec) { rec.el.remove(); cards.delete(rec.el.dataset.id); if (selected === rec) selected = null; updateClear(); }

function findTarget(rec) {
  const cx = rec.x + rec.w / 2, cy = rec.y + rec.h / 2;
  let best = null, bestD = 70;
  for (const other of cards.values()) {
    if (other === rec || other.busy) continue;
    const ox = other.x + other.w / 2, oy = other.y + other.h / 2;
    const d = Math.hypot(cx - ox, cy - oy);
    if (d < bestD) { bestD = d; best = other; }
  }
  return best;
}
function clearTargets() { for (const o of cards.values()) o.el.classList.remove('drop-target'); }

function setSelected(rec) {
  if (selected) selected.el.classList.remove('selected');
  selected = rec;
  if (rec) rec.el.classList.add('selected');
}

// ---- 合成 ----
const fxLayer = document.getElementById('fx');
const stageEl = document.getElementById('stage');
let comboCount = 0, lastCombineAt = 0, comboEndTimer = null;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function fxPoint(mid) {
  const c = canvasRect(), s = stageEl.getBoundingClientRect();
  return { x: c.left - s.left + mid.x, y: c.top - s.top + mid.y };
}
function shake(amount) {
  if (reduceMotion || !amount) return;
  stageEl.animate([
    { transform: 'translate(0,0)' },
    { transform: `translate(${-amount}px,${amount / 2}px)` },
    { transform: `translate(${amount}px,${-amount / 2}px)` },
    { transform: `translate(${-amount / 2}px,0)` },
    { transform: 'translate(0,0)' },
  ], { duration: JUICE.shakeMs });
  if (navigator.vibrate && !muted) try { navigator.vibrate(JUICE.vibrateMs); } catch {}
}
let boomColors = ['#ef6f53', '#f2b632'];
const iconColorCache = new Map();
// 碎片颜色取自两张卡的图标主色（同样本 iconColor）
function iconColor(el) {
  const v = resolveElementIcon(el);
  if (v.kind === 'emoji') return Promise.resolve('#ffd34d');
  if (iconColorCache.has(v.src)) return Promise.resolve(iconColorCache.get(v.src));
  return new Promise(done => {
    const img = new Image(); let settled = false;
    const finish = c => { if (settled) return; settled = true; iconColorCache.set(v.src, c); done(c); };
    setTimeout(() => finish('#ffd34d'), 60);
    img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data; let r = 0, g = 0, b = 0, n = 0; for (let k = 0; k < d.length; k += 4) { const s = d[k] + d[k + 1] + d[k + 2]; if (d[k + 3] > 200 && s < 690 && s > 330 && Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]) > 50) { r += d[k]; g += d[k + 1]; b += d[k + 2]; n++; } } finish(n ? `rgb(${r / n | 0},${g / n | 0},${b / n | 0})` : '#ffd34d'); } catch { finish('#ffd34d'); } };
    img.onerror = () => finish('#ffd34d');
    img.src = (v.srcset ? v.srcset.split(' ')[0] : v.src);
  });
}
let finaleBoost = 0;
function edgeFlash(heat) {
  const f = document.createElement('div'); f.className = 'edge-flash'; fxLayer.append(f);
  f.animate([{ opacity: Math.min(.25 + heat * .06, .8) }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => f.remove();
}
function bigShout(text) {
  SFX.level();
  if (reduceMotion) { toast(text); return; }
  const el = document.createElement('div'); el.className = 'big-shout'; el.textContent = text; fxLayer.append(el);
  el.animate([{ transform: 'translate(-50%,-50%) scale(3) rotate(-12deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.95) rotate(-6deg)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-6deg)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-70%) scale(1.05) rotate(-6deg)', opacity: 0 }], { duration: 1300, easing: 'ease-out' }).onfinish = () => el.remove();
  shake(JUICE.bigShakePx);
}
function isFinaleCombine(a, b) {
  for (const r of ROUTES) {
    if (achieved.has(r.ending) || routeProgress(r.route, r.ending) < 4) continue;
    const [x, y] = ROUTE_RULES.get(r.route).recipe;
    if ((a === x && b === y) || (a === y && b === x)) return true;
  }
  return false;
}
function boom(mid, small, colors = boomColors, power = 1) {
  if (reduceMotion) return;
  const p = fxPoint(mid);
  const ring = document.createElement('div'); ring.className = 'ring';
  ring.style.left = p.x + 'px'; ring.style.top = p.y + 'px'; fxLayer.append(ring);
  ring.animate([
    { width: '10px', height: '10px', opacity: 1, borderWidth: '14px' },
    { width: JUICE.ringSize * power * (small ? .6 : 1) + 'px', height: JUICE.ringSize * power * (small ? .6 : 1) + 'px', opacity: 0, borderWidth: '2px' },
  ], { duration: JUICE.ringMs * Math.sqrt(power), easing: 'ease-out' }).onfinish = () => ring.remove();
  const count = Math.round((small ? JUICE.bits / 2 : JUICE.bits) * power);
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('div'); bit.className = 'bit'; fxLayer.append(bit);
    bit.style.background = i % 3 === 2 ? '#fffaf0' : colors[i % 2];
    bit.style.borderRadius = i % 2 ? '50%' : '3px';
    const angle = Math.random() * Math.PI * 2;
    const distance = (JUICE.bitDist[0] + Math.random() * (JUICE.bitDist[1] - JUICE.bitDist[0])) * Math.sqrt(power);
    bit.animate([
      { transform: `translate(${p.x}px,${p.y}px) scale(1.2) rotate(0)` },
      { transform: `translate(${p.x + Math.cos(angle) * distance}px,${p.y + Math.sin(angle) * distance + 30}px) scale(.3) rotate(${Math.random() * 540}deg)`, opacity: 0 },
    ], { duration: JUICE.bitMs, easing: 'cubic-bezier(.15,.8,.35,1)' }).onfinish = () => bit.remove();
  }
}
function springIn(rec, isNew) {
  if (reduceMotion) {
    rec.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    return;
  }
  rec.el.animate(JUICE.popKeys.map((scale, i) => ({ transform: `scale(${scale}) rotate(${i === 0 ? -10 : i === 1 ? 4 : 0}deg)` })), { duration: JUICE.popMs, easing: 'ease-out' });
  rec.el.querySelector('.n').animate([
    { transform: `scale(${JUICE.stampFrom})`, opacity: 0 },
    { transform: `scale(${JUICE.stampFrom})`, opacity: 0, offset: .3 },
    { transform: 'scale(.9)', opacity: 1, offset: .8 },
    { transform: 'scale(1)' },
  ], { duration: JUICE.stampMs + 120, easing: 'ease-in' });
  if (isNew) {
    const p = fxPoint({ x: rec.x + rec.w / 2, y: rec.y + rec.h / 2 });
    const burst = document.createElement('div'); burst.className = 'burst';
    burst.style.left = p.x + 'px'; burst.style.top = p.y - 6 + 'px'; fxLayer.append(burst);
    burst.animate([
      { transform: 'translate(-50%,-50%) rotate(0) scale(.4)', opacity: 1 },
      { transform: 'translate(-50%,-50%) rotate(90deg) scale(1.1)', opacity: 0 },
    ], { duration: JUICE.burstMs, easing: 'ease-out' }).onfinish = () => burst.remove();
  }
}
function nudge(rec) {
  if (reduceMotion) return;
  const cx = rec.x + rec.w / 2, cy = rec.y + rec.h / 2;
  for (const other of cards.values()) {
    if (other === rec || other.busy) continue;
    const ox = other.x + other.w / 2, oy = other.y + other.h / 2;
    const dx = ox - cx, dy = oy - cy, distance = Math.hypot(dx, dy) || 1;
    if (distance > 88) continue;
    const k = (92 - distance) / distance;
    const next = clampPos(other.x + dx * k, other.y + dy * k + 6, other.w, other.h);
    const tx = other.x - next.x, ty = other.y - next.y;
    other.x = next.x; other.y = next.y;
    other.el.style.left = next.x + 'px'; other.el.style.top = next.y + 'px';
    other.el.animate([{ transform: `translate(${tx}px,${ty}px)` }, { transform: 'translate(0,0)' }], { duration: 260, easing: 'cubic-bezier(.3,1.5,.5,1)' });
  }
}
function landing(rec) {
  SFX.drop();
  if (reduceMotion) return;
  rec.el.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(.94,1.06)' }, { transform: 'scale(1.03,.97)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  const p = fxPoint({ x: rec.x + rec.w / 2, y: rec.y + rec.h });
  for (let i = 0; i < 6; i++) {
    const dust = document.createElement('div'); dust.className = 'dust'; fxLayer.append(dust);
    dust.style.left = p.x + 'px'; dust.style.top = p.y + 'px';
    const angle = Math.PI * (i / 5);
    dust.animate([
      { transform: 'translate(0,0) scale(1)', opacity: .8 },
      { transform: `translate(${Math.cos(angle) * 34 * (i % 2 ? 1 : -1)}px,${-8 - Math.random() * 8}px) scale(.3)`, opacity: 0 },
    ], { duration: 420, easing: 'ease-out' }).onfinish = () => dust.remove();
  }
}
function spark(mid) {
  if (reduceMotion) return;
  const p = fxPoint(mid), el = document.createElement('div'); el.className = 'spark'; el.textContent = '✦';
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; fxLayer.append(el);
  el.animate([
    { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 },
    { transform: `translate(${-50 + (Math.random() * 60 - 30)}%,${-50 - 60}%) scale(1.2)`, opacity: 0 },
  ], { duration: 380 }).onfinish = () => el.remove();
}
function typeBubble(rec, desc) {
  if (!desc) return;
  // 简介气泡挂在卡片上，卡片拖到哪里跟到哪里
  rec.el.querySelectorAll('.card-bubble').forEach(el => el.remove());
  const bubble = document.createElement('div'); bubble.className = 'card-bubble'; rec.el.append(bubble);
  rec.el.classList.add('has-bubble');
  if (reduceMotion) bubble.textContent = desc;
  else {
    let index = 0;
    const timer = setInterval(() => {
      bubble.textContent = desc.slice(0, ++index);
      if (index >= desc.length) clearInterval(timer);
    }, JUICE.typeMs);
  }
  setTimeout(() => {
    bubble.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).onfinish = () => { bubble.remove(); if (!rec.el.querySelector('.card-bubble')) rec.el.classList.remove('has-bubble'); };
  }, JUICE.bubbleMs);
}
function showFindToast(name) {
  fxLayer.querySelectorAll('.find-toast').forEach(el => el.remove());
  const toast = document.createElement('div'); toast.className = 'find-toast';
  const title = document.createElement('b'); title.textContent = 'NEW';
  const label = document.createElement('span'); label.textContent = name + ' 收进抽屉了';
  toast.append(title, label); fxLayer.append(toast);
  toast.animate([{ opacity: 0, transform: 'translate(-50%,-8px)' }, { opacity: 1, transform: 'translate(-50%,0)' }, { opacity: 1, offset: .8 }, { opacity: 0, transform: 'translate(-50%,-6px)' }], { duration: 2000, easing: 'ease-out', fill: 'forwards' }).onfinish = () => toast.remove();
}
function showCombo(mid, count, end = false) {
  const p = fxPoint(mid), el = document.createElement('div'); el.className = 'combo';
  el.textContent = end ? '连击 ×' + count + ' 结束！' : '连击 ×' + count;
  el.style.left = p.x + 'px'; el.style.top = p.y - 80 + 'px';
  el.style.fontSize = Math.min(30 + count * 3, 52) + 'px'; fxLayer.append(el);
  el.animate(reduceMotion
    ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }]
    : [
      { transform: 'translate(-50%,-50%) scale(2.2) rotate(-8deg)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1, offset: .25 },
      { transform: 'translate(-50%,-120%) scale(1) rotate(-4deg)', opacity: 0 },
    ], { duration: reduceMotion ? 900 : 1100, easing: 'ease-out' }).onfinish = () => el.remove();
}
function markCombo(mid) {
  const now = Date.now();
  comboCount = now - lastCombineAt < JUICE.comboWindowMs ? comboCount + 1 : 1;
  lastCombineAt = now;
  if (comboCount >= 2) showCombo(mid, comboCount);
  clearTimeout(comboEndTimer);
  const current = comboCount, point = { ...mid };
  comboEndTimer = setTimeout(() => {
    if (current >= 3) { showCombo(point, current, true); SFX.level(); seniorTalk('连击 ×' + current + '！节奏不错！', false, 'proud'); }
    comboCount = 0;
  }, 3000);
  return comboCount;
}
function flyToWall(rec) {
  if (!rec?.el?.isConnected) return;
  const wall = document.getElementById('endingWall');
  if (reduceMotion || !wall) { removeCard(rec); renderEndingWall(); return; }
  const a = rec.el.getBoundingClientRect(), b = wall.getBoundingClientRect();
  rec.busy = true;
  rec.el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(b.left + b.width * .8 - a.left - a.width / 2) * .5}px,${(b.top - a.top) * .5 - 80}px) scale(.8) rotate(-15deg)`, opacity: 1, offset: .5 },
    { transform: `translate(${b.left + b.width * .8 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.25)`, opacity: .2 }], { duration: 800, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
  setTimeout(() => { removeCard(rec); renderEndingWall(); if (!reduceMotion) wall.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08) rotate(-1deg)' }, { transform: 'scale(1)' }], { duration: 400 }); SFX.arrive?.(); }, 820);
}
function flyToDrawer(rec, res) {
  const cell = [...drawerGrid.children].find(item => item.dataset.name === res.name);
  if (!cell) return;
  if (reduceMotion) { SFX.arrive(); return; }
  cell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const from = fxPoint({ x: rec.x + rec.w / 2, y: rec.y + rec.h / 2 });
  const a = cell.getBoundingClientRect(), s = stageEl.getBoundingClientRect();
  const to = { x: a.left - s.left + a.width / 2, y: a.top - s.top + a.height / 2 };
  const clone = rec.el.querySelector('.e').cloneNode(true); clone.classList.add('fly-clone'); fxLayer.append(clone);
  cell.style.opacity = '0';
  const midX = (from.x + to.x) / 2, midY = Math.min(from.y, to.y) - 90;
  clone.animate([
    { transform: `translate(${from.x - 27}px,${from.y - 27}px) scale(.9)` },
    { transform: `translate(${midX - 27}px,${midY - 27}px) scale(1.15) rotate(-15deg)`, offset: .45 },
    { transform: `translate(${to.x - 27}px,${to.y - 27}px) scale(.8)` },
  ], { duration: JUICE.flyMs, easing: 'cubic-bezier(.4,0,.2,1)', delay: 380, fill: 'backwards' }).onfinish = () => {
    clone.remove(); cell.style.opacity = '';
    cell.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1.25) rotate(-6deg)', offset: .6 }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    ownedCount.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5) rotate(-6deg)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    SFX.arrive();
  };
}
// 往深处合的引导：第一次合出第 3、4 层时学长各说一句
function depthNudge(d) {
  const key = d === 3 ? 'tipD3' : d === 4 ? 'tipD4' : '';
  if (!key || academic[key]) return;
  academic[key] = true; persist();
  setTimeout(() => seniorTalk(d === 3 ? '★★★ 三颗星了！越合越离谱。拿新合出来的卡继续往下合，越深越接近你的大学结局。' : '★★★★ 四颗星！这张卡在发光……再合一次，说不定就是你的大学结局！', false, d === 4 ? 'shocked' : 'proud'), 2600);
}
function finishSynthesis(recA, recB, res, mid, pitch, run) {
  const newDepth = Math.max(depthOf(recA.name), depthOf(recB.name)) + 1;
  const isNew = addOwned(owned.has(res.name) || presetDepthMap().has(res.name) ? res : { ...res, d: newDepth });
  if (isNew) markRarity(res.name);
  academicRecordSynthesis(run);
  setTimeout(updateSpent, 1300); // 等新卡飞进抽屉再挪位置
  const born = spawnCard(res, mid.x, mid.y + 6); born.busy = true;
  { const item = [...drawerGrid.children].find(x => x.dataset.name === res.name); if (item) paintStars(item, res.name); }
  if (isNew) depthNudge(depthOf(res.name));
  if (isEndingCard(res.name)) setTimeout(() => flyToWall(born), 1400);
  // 连击越高越猛；重复合成只轻轻“啵”一下，让新发现显得珍贵
  const heat = Math.min(comboCount, 10), power = finaleBoost || (1 + heat * .12);
  if (isNew) SFX.impact(pitch);
  boom(mid, !isNew, boomColors, isNew ? power : 1);
  shake(isNew ? JUICE.shakePx * (finaleBoost ? 2.4 : 1 + heat * .15) : JUICE.shakePx / 3);
  if (isNew && heat >= 3 && !reduceMotion) edgeFlash(heat);
  if (isNew && (comboCount === 5 || comboCount === 10)) bigShout(comboCount === 10 ? '手速封神！' : '手速拉满！');
  finaleBoost = 0;
  springIn(born, isNew); nudge(born);
  if (isNew) {
    SFX.newFind(pitch);
    const tag = document.createElement('span'); tag.className = 'new'; tag.textContent = 'NEW!'; born.el.append(tag);
    setTimeout(() => tag.remove(), 1500);
    flyToDrawer(born, res); showFindToast(res.name);
  } else SFX.repeat(pitch);
  typeBubble(born, res.desc);
  setTimeout(() => { born.busy = false; }, 220);
  steps++;
  const wasFirst = !firstDone; firstDone = true;
  persist();
  if (wasFirst) { renderMainGoal(); flashRoutes(); }
  guideAfter(res.name); if (!guideOn) paintGuide(); else setTimeout(paintGuide, 50);
  if (!storageOk && !incognitoHinted) { incognitoHinted = true; toast('无痕窗口里进度存不住，关掉就没了'); }
  const secretNew = isNew && res.secret === true;
  const routeMoment = isNew && res.route && res.route !== '无';
  if (secretNew || routeMoment || res.ending === true || res.hiddenEnding === true) {
    showDiscoveryCard(res, secretNew, routeMoment ? 'route' : '');
  }
  if (secretNew) celebrateSecret(res.name);
  if (!wasFirst && !guideOn && academic.guideDone && !academic.tipBoard) { academic.tipBoard = true; persist(); setTimeout(() => seniorTalk('对了，左上角课表是本学期任务，做完升年级。不做？也行，乱合才是正事。', false, 'proud'), 2400); }
  if (secretNew) { let told = false; try { told = !!localStorage.getItem('dxwxhc_tip_first'); localStorage.setItem('dxwxhc_tip_first', '1'); } catch {} if (!told) setTimeout(() => seniorTalk('等等……这个梗藏得这么深，你都挖出来了？学长甘拜下风！', false, 'shocked'), 3200); }
  const rareNew = isNew && !secretNew && rarityOf(res.name) === 'rare';
  if (isNew) {
    const rankLine = updateSeniorRank();
    const line = seniorDiscoveryLine(res.name, secretNew);
    const emotion = secretNew ? 'shocked' : SCENE_FEEDBACK.sad.includes(res.name) && SCENE_FEEDBACK.comfort[res.name] ? 'comfort' : 'proud';
    seniorTalk(rankLine || line, false, rankLine ? 'proud' : emotion);
    if (rankLine) seniorRankTimer = setTimeout(() => seniorTalk(line, false, emotion), 1800);
  } else seniorTalk(res.name + '，' + SCENE_FEEDBACK.repeat);
  if (rareNew) rareFlash(born);
  const endingsBefore = endingQueue.length;
  if (res.hiddenEnding) achieveHidden(res);
  checkEndings();
  if (isNew && endingQueue.length > endingsBefore) {
    const item = discoveryCurrent?.res === res ? discoveryCurrent : pendingDiscoveries.find(entry => entry.res === res);
    if (item) { item.ending = true; if (item === discoveryCurrent) updateDiscoveryRibbon(item); }
  }
  return born;
}
// 结局是终点卡：裱起来了，不能再合（彩蛋“延毕+延毕”除外）
function isEndingCard(name) {
  return name === TUT_ENDING || academic.endingNames.includes(name) || ROUTES.some(r => r.ending === name) || owned.get(name)?.hidden === true;
}
let missStreak = 0;
async function combine(recA, recB, mode = 'tap') {
  if (recA.busy || recB.busy || recA === recB) return;
  if ((isEndingCard(recA.name) || isEndingCard(recB.name)) && !EGG_MAP.has(comboKey(recA.name, recB.name))) {
    setSelected(null); clearTargets();
    const end = isEndingCard(recA.name) ? recA : recB;
    nudge(end);
    if (!reduceMotion) end.el.animate([{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '0 0' }], { duration: 120, iterations: 3 });
    seniorTalk('「' + end.name + '」是你的大学结局，已经裱起来挂墙上了，不能再拿来合！去合点别的。', false, 'shocked');
    return;
  }
  const egg = EGG_MAP.get(comboKey(recA.name, recB.name));
  const known = egg || recipeMap.get(comboKey(recA.name, recB.name));
  if (!known) {
    setSelected(null); clearTargets();
    nudge(recA); SFX.fail();
    if (!reduceMotion) for (const rec of [recA, recB]) rec.el.animate([{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '0 0' }], { duration: 120, iterations: 3 });
    const spent = [recA, recB].find(rec => isSpent(rec.name));
    toast(spent ? '「' + spent.name + '」能合的都合过了，换一张吧' : '「' + recA.name + '」和「' + recB.name + '」没擦出火花');
    if (++missStreak % 3 === 0 && !guideOn) giveHint(true, true);
    else seniorTalk(pick(SCENE_FEEDBACK.noMatch), false, 'comfort');
    persist();
    return;
  }
  missStreak = 0;
  recA.busy = recB.busy = true;
  recA.el.classList.add('busy'); recB.el.classList.add('busy');
  setSelected(null); clearTargets();
  const r = canvasRect();
  const ca = { x: recA.x + recA.w / 2, y: recA.y + recA.h / 2 };
  const cb = { x: recB.x + recB.w / 2, y: recB.y + recB.h / 2 };
  const mid = { x: (ca.x + cb.x) / 2, y: (ca.y + cb.y) / 2 };
  const run = { a: recA.name, b: recB.name, mode, preset: PRESET_RECIPES.includes(known), combo: 0 };
  const pitch = markCombo(mid); lastMid = mid;
  run.combo = comboCount;
  boomColors = await Promise.all([iconColor(recA), iconColor(recB)]);
  SFX.whoosh();
  if (!reduceMotion) {
    [recA, recB].forEach((rec, i) => {
      const center = { x: rec.x + rec.w / 2, y: rec.y + rec.h / 2 };
      rec.el.animate([
        { transform: 'translate(0,0)' },
        { transform: `translate(${mid.x - center.x + (i ? 16 : -16)}px,${mid.y - center.y}px) scale(1.05)` },
      ], { duration: JUICE.suckMs, easing: 'cubic-bezier(.6,0,1,.6)', fill: 'forwards' });
    });
    await sleep(JUICE.suckMs);
    [recA, recB].forEach((rec, i) => {
      const center = { x: rec.x + rec.w / 2, y: rec.y + rec.h / 2 };
      rec.el.getAnimations().forEach(animation => animation.cancel());
      rec.el.style.transform = `translate(${mid.x - center.x + (i ? 12 : -12)}px,${mid.y - center.y}px) scale(${JUICE.squash[0]},${JUICE.squash[1]})`;
    });
    await sleep(JUICE.hitstopMs);
    if (isFinaleCombine(recA.name, recB.name)) {
      // 结局前的“屏住呼吸”：画面压暗、两张卡颤抖半秒，然后炸开
      finaleBoost = 2.2;
      stageEl.classList.add('finale');
      [recA, recB].forEach(rec => rec.el.animate([{ translate: '0 0' }, { translate: '-3px 1px' }, { translate: '3px -1px' }, { translate: '0 0' }], { duration: 90, iterations: 6 }));
      SFX.magnet();
      await sleep(560);
      stageEl.classList.remove('finale');
      confettiRain(40);
    }
  }
  removeCard(recA); removeCard(recB);
  const born = finishSynthesis(recA, recB, known, mid, pitch, run);
  if (egg && !egg.tut) eggFx(egg, born);
}

// ---- 画布卡片指针：transform + rAF 拖拽、磁吸、落桌粒子、点选 ----
function attachCardPointer(rec) {
  const el = rec.el;
  let startX = 0, startY = 0, baseX = 0, baseY = 0, dragging = false, pointerId = null;
  let frameId = 0, target = null, drawerRect = null, hoverBox = null, others = [], tx = 0, ty = 0, gx = 0, gy = 0, tilt = 0, vx = 0, lastX = 0, dirty = false, lastSpark = 0, deskRect = null;
  el.addEventListener('dblclick', () => {
    if (rec.busy) return;
    setSelected(null);
    const copy = spawnCard(owned.get(rec.name) || rec, rec.x + rec.w / 2 + 34, rec.y + rec.h / 2 + 44);
    academicRecordCopy();
    SFX.pick(); springIn(copy, false); landing(copy); persist();
  });
  el.addEventListener('pointermove', ev => {
    if (dragging || reduceMotion) return;
    const box = hoverBox || (hoverBox = el.getBoundingClientRect()), icon = el.querySelector('.e');
    const rx = (ev.clientY - box.top) / box.height - .5, ry = (ev.clientX - box.left) / box.width - .5;
    icon.style.transform = `perspective(320px) rotateX(${-rx * 22}deg) rotateY(${ry * 22}deg) scale(1.06)`;
  });
  el.addEventListener('pointerleave', () => { hoverBox = null; el.querySelector('.e').style.transform = ''; });
  el.addEventListener('pointerdown', ev => {
    if (ev.button > 0 || rec.busy) return;
    ev.preventDefault(); unlockAudio();
    pointerId = ev.pointerId;
    try { el.setPointerCapture(pointerId); } catch {}
    startX = lastX = ev.clientX; startY = ev.clientY;
    baseX = rec.x; baseY = rec.y; dragging = false; target = null; dirty = false;
    el.style.zIndex = ++zTop;
  });
  const move = ev => {
    if (pointerId !== ev.pointerId || rec.busy) return;
    if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
      dragging = true; setSelected(null); el.classList.add('dragging'); SFX.pick();
      deskRect = canvasRect(); drawerRect = bar.getBoundingClientRect(); hoverBox = null; el.querySelector('.e').style.transform = ''; tx = gx = rec.x; ty = gy = rec.y;
      others = [...cards.values()].filter(other => other !== rec && !other.busy).map(other => ({ rec: other, x: other.x + other.w / 2, y: other.y + other.h / 2 }));
      cancelAnimationFrame(frameId); frameId = requestAnimationFrame(frame);
    }
    if (!dragging) return;
    tx = Math.max(0, Math.min(deskRect.width - rec.w, baseX + ev.clientX - startX));
    ty = Math.max(0, Math.min(deskRect.height - rec.h, baseY + ev.clientY - startY));
    vx = vx * .5 + (ev.clientX - lastX) * .5; lastX = ev.clientX; dirty = true;
    bar.classList.toggle('drop', ev.clientX >= drawerRect.left);
  };
  function frame() {
    if (!dragging) return;
    const k = reduceMotion ? 1 : JUICE.jelly;
    gx += (tx - gx) * k; gy += (ty - gy) * k;
    tilt += ((reduceMotion ? 0 : Math.max(-JUICE.tiltMax, Math.min(JUICE.tiltMax, vx * 1.1))) - tilt) * .3; vx *= .85;
    rec.x = gx; rec.y = gy;
    el.style.transform = `translate3d(${gx - baseX}px,${gy - baseY}px,0) scale(${JUICE.pickScale}) rotate(${tilt}deg)`;
    if (dirty) {
      dirty = false;
      let best = null, bestDistance = JUICE.magnetPx;
      for (const other of others) {
        const distance = Math.hypot(other.x - (tx + rec.w / 2), other.y - (ty + rec.h / 2));
        if (distance < bestDistance) { bestDistance = distance; best = other; }
      }
      if ((best?.rec || null) !== target) {
        if (target) { target.el.style.transform = ''; target.el.classList.remove('magnet'); }
        target = best?.rec || null;
        if (target) { target.el.classList.add('magnet'); SFX.magnet(); }
      }
    }
    if (target && !reduceMotion) {
      const angle = Math.atan2(gy + rec.h / 2 - (target.y + target.h / 2), gx + rec.w / 2 - (target.x + target.w / 2));
      target.el.style.transform = `translate3d(${Math.cos(angle) * JUICE.magnetLean}px,${Math.sin(angle) * JUICE.magnetLean}px,0) scale(${JUICE.magnetScale}) rotate(${Math.sin(performance.now() / 60) * 4}deg)`;
      if (performance.now() - lastSpark > 110) {
        lastSpark = performance.now();
        spark({ x: ((target.x + target.w / 2) + gx + rec.w / 2) / 2, y: ((target.y + target.h / 2) + gy + rec.h / 2) / 2 });
      }
    }
    frameId = requestAnimationFrame(frame);
  }
  const finish = ev => {
    if (pointerId !== ev.pointerId) return;
    pointerId = null; cancelAnimationFrame(frameId); bar.classList.remove('drop');
    if (rec.busy) return;
    if (!dragging) {
      if (selected === rec) setSelected(null);
      else if (selected) { const other = selected; setSelected(null); combine(other, rec); }
      else { setSelected(rec); SFX.pick(); }
      return;
    }
    dragging = false; el.classList.remove('dragging'); el.style.transform = '';
    if (target) { target.el.style.transform = ''; target.el.classList.remove('magnet'); }
    if (!target && overMascot(ev)) { feedMascot(rec); return; }
    const inside = ev.clientX >= deskRect.left && ev.clientX <= deskRect.right && ev.clientY >= deskRect.top && ev.clientY <= deskRect.bottom;
    const drawer = drawerRect;
    if (!target && ev.clientX >= drawer.left && ev.clientX <= drawer.right && ev.clientY >= drawer.top && ev.clientY <= drawer.bottom) {
      const dx = drawer.left - deskRect.left - rec.x, dy = ev.clientY - deskRect.top - rec.y;
      const animation = el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.2)`, opacity: 0 }], { duration: 200, easing: 'ease-in' });
      animation.onfinish = () => removeCard(rec); SFX.pick(); return;
    }
    rec.x = tx; rec.y = ty;
    el.style.left = tx + 'px'; el.style.top = ty + 'px';
    if (target) { const other = target; target = null; combine(rec, other, 'drag'); return; }
    if (!inside) {
      const animation = el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.4)' }], { duration: 180 });
      animation.onfinish = () => removeCard(rec); return;
    }
    landing(rec); persist();
  };
  const cancel = ev => {
    if (pointerId !== ev.pointerId) return;
    pointerId = null; cancelAnimationFrame(frameId); dragging = false;
    if (target) { target.el.style.transform = ''; target.el.classList.remove('magnet'); } target = null;
    el.classList.remove('dragging'); el.style.transform = ''; bar.classList.remove('drop'); clearTargets();
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', finish);
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('lostpointercapture', ev => { if (pointerId === ev.pointerId) (dragging ? finish : cancel)(ev); });
}

// ---- 元素栏指针：拖出到画布 / 点一下生成；手机横向滚动保持原生手势 ----
function attachBarPointer(item) {
  let startX = 0, startY = 0, dragging = false, ghost = null, dragRec = null, pointerId = null;
  let dragBase = null;
  const name = item.dataset.name;
  const makeGhost = el => {
    ghost = document.createElement('div'); ghost.className = 'card ghost';
    const e = document.createElement('span'); e.className = 'e'; renderElementIcon(e, el, true, 54);
    const n = document.createElement('span'); n.className = 'n'; n.textContent = name;
    ghost.append(e, n); document.body.appendChild(ghost);
  };
  item.addEventListener('pointerdown', ev => {
    if (ev.button > 0) return;
    pointerId = ev.pointerId; startX = ev.clientX; startY = ev.clientY; dragging = false;
    if (ev.pointerType === 'mouse') { ev.preventDefault(); unlockAudio(); try { item.setPointerCapture(ev.pointerId); } catch {} }
  });
  let deskR = null, lastEv = null, raf = 0, lastTarget = null;
  const inDesk = ev => ev.clientX >= deskR.left && ev.clientX <= deskR.right && ev.clientY >= deskR.top && ev.clientY <= deskR.bottom;
  const startRec = ev => {
    dragRec = spawnCard(owned.get(name), ev.clientX - deskR.left, ev.clientY - deskR.top);
    dragBase = { x: dragRec.x, y: dragRec.y };
    dragRec.el.classList.add('dragging'); dragRec.el.style.zIndex = ++zTop; SFX.pick();
  };
  const step = () => {
    raf = 0; const ev = lastEv; if (!ev || !dragging) return;
    const inside = inDesk(ev);
    if (!dragRec && inside) { startRec(ev); if (ghost) { const g = ghost; ghost = null; requestAnimationFrame(() => requestAnimationFrame(() => g.remove())); } }
    if (dragRec) {
      dragRec.el.classList.toggle('dragging', inside);
      if (inside) {
        const p = clampPos(ev.clientX - deskR.left - dragRec.w / 2, ev.clientY - deskR.top - dragRec.h / 2, dragRec.w, dragRec.h);
        dragRec.el.style.transform = `translate3d(${p.x - dragBase.x}px,${p.y - dragBase.y}px,0) scale(${JUICE.pickScale})`;
        dragRec.x = p.x; dragRec.y = p.y;
        const target = findTarget(dragRec);
        if (target !== lastTarget) {
          if (lastTarget) lastTarget.el.classList.remove('drop-target');
          if (target) { target.el.classList.add('drop-target'); SFX.magnet(); }
          lastTarget = target;
        }
      } else if (lastTarget) { lastTarget.el.classList.remove('drop-target'); lastTarget = null; }
    }
    if (ghost) ghost.style.transform = `translate3d(${ev.clientX - 46}px,${ev.clientY - 36}px,0) scale(1.1) rotate(-4deg)`;
  };
  const move = ev => {
    if (pointerId !== ev.pointerId) return;
    const dx = ev.clientX - startX, dy = ev.clientY - startY;
    if (!dragging && Math.hypot(dx, dy) > 6) {
      if (bar.classList.contains('open')) { pointerId = null; return; } // 展开时滑动是翻页，不是拖卡
      if (ev.pointerType === 'touch' && matchMedia('(max-width:760px)').matches && Math.abs(dx) > Math.abs(dy)) { pointerId = null; return; }
      dragging = true; lastTarget = null;
      try { item.setPointerCapture(ev.pointerId); } catch {}
      deskR = canvasRect();
      if (inDesk(ev)) startRec(ev); else { makeGhost(owned.get(name)); ghost.style.left = '0px'; ghost.style.top = '0px'; }
    }
    if (!dragging) return;
    lastEv = ev; if (!raf) raf = requestAnimationFrame(step);
  };
  const finish = ev => {
    if (pointerId !== ev.pointerId) return;
    pointerId = null; if (raf) { cancelAnimationFrame(raf); raf = 0; step(); }
    const el = owned.get(name);
    if (dragging) {
      const r = deskR || canvasRect();
      const inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
      if (ghost) { ghost.remove(); ghost = null; }
      if (dragRec) {
        dragRec.el.classList.remove('dragging'); dragRec.el.style.transform = ''; clearTargets();
        if (overMascot(ev)) { feedMascot(dragRec); dragRec = null; dragBase = null; dragging = false; return; }
        if (!inside) removeCard(dragRec);
        else {
          dragRec.el.style.left = dragRec.x + 'px'; dragRec.el.style.top = dragRec.y + 'px';
          const target = findTarget(dragRec);
          if (target) combine(dragRec, target, 'drag'); else { landing(dragRec); persist(); }
        }
        dragRec = null; dragBase = null;
      } else if (inside) {
        const rec = spawnCard(el, ev.clientX - r.left, ev.clientY - r.top);
        const target = findTarget(rec);
        if (target) combine(rec, target, 'drag'); else { landing(rec); persist(); }
      }
      dragging = false;
    } else {
      toggleDrawer(false);
      const spot = defaultSpot(), rec = spawnCard(el, spot.x, spot.y);
      landing(rec); persist();
    }
  };
  const cancel = ev => {
    if (pointerId !== ev.pointerId) return;
    pointerId = null; dragging = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } clearTargets();
    if (ghost) { ghost.remove(); ghost = null; }
    if (dragRec) { removeCard(dragRec); dragRec = null; dragBase = null; }
  };
  item.addEventListener('pointermove', move);
  item.addEventListener('pointerup', finish);
  item.addEventListener('pointercancel', cancel);
}

let drawerFilter = 'all';
function drawerMatch(name) {
  const q = drawerSearch.value.trim().toLowerCase();
  if (q && !name.toLowerCase().includes(q)) return false;
  if (drawerFilter === 'route') { const el = owned.get(name); return !!el && ((el.route && el.route !== '无') || ROUTES.some(r => r.ending === name)); }
  if (drawerFilter === 'rare') return !!rarityOf(name);
  if (drawerFilter === 'food') return FOOD_RE.test(name) || ['食堂', '外卖', '咖啡'].includes(name);
  return true;
}
function applyDrawerFilter(only) {
  for (const item of only ? [only] : drawerGrid.children) item.hidden = !drawerMatch(item.dataset.name);
}
drawerSearch.addEventListener('input', () => applyDrawerFilter());
document.getElementById('drawerChips').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-f]'); if (!b) return;
  drawerFilter = b.dataset.f;
  for (const x of ev.currentTarget.children) x.classList.toggle('on', x === b);
  applyDrawerFilter(); drawerGrid.scrollTop = 0;
});

// 手机上把横条抽屉展开成网格，能搜索和筛选；点一张卡就放到桌上并收起
const drawerOpenBtn = document.getElementById('drawerOpen');
function toggleDrawer(open) {
  if (bar.classList.contains('open') === open) return;
  bar.parentElement.style.paddingBottom = open ? bar.offsetHeight + 'px' : ''; // 抽屉浮起来后，桌面大小不变
  bar.classList.toggle('open', open);
  drawerOpenBtn.setAttribute('aria-expanded', String(open));
  drawerOpenBtn.textContent = open ? '收起' : '翻抽屉';
  if (!open) { drawerSearch.value = ''; document.querySelector('#drawerChips [data-f="all"]').click(); }
  bar.scrollTop = bar.scrollLeft = 0;
}
drawerOpenBtn.addEventListener('click', () => toggleDrawer(!bar.classList.contains('open')));
document.addEventListener('pointerdown', ev => { if (!ev.target.closest('#bar')) toggleDrawer(false); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') toggleDrawer(false); });
matchMedia('(min-width:761px)').addEventListener('change', () => toggleDrawer(false));

// 一键收桌：卡片依次飞回抽屉（抽屉里的东西不会少）
document.getElementById('tidyDesk').addEventListener('click', ev => {
  ev.stopPropagation(); unlockAudio();
  const list = [...cards.values()].filter(rec => !rec.busy);
  if (!list.length) return;
  setSelected(null); SFX.whoosh();
  const drawer = bar.getBoundingClientRect(), desk = canvasRect();
  list.forEach((rec, i) => {
    rec.busy = true;
    if (reduceMotion) { removeCard(rec); return; }
    const dx = drawer.left + drawer.width / 2 - desk.left - rec.x - rec.w / 2, dy = drawer.top + drawer.height / 3 - desk.top - rec.y - rec.h / 2;
    rec.el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .35}px,${dy * .35 - 60}px) scale(1.1) rotate(-12deg)`, opacity: 1, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(.2) rotate(20deg)`, opacity: 0 }],
      { duration: 520, delay: Math.min(i * 35, 600), easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    setTimeout(() => removeCard(rec), Math.min(i * 35, 600) + 540);
  });
  setTimeout(() => { SFX.arrive(); persist(); }, Math.min(list.length * 35, 600) + 520);
  seniorTalk(SCENE_FEEDBACK.clear || '桌面干净了，人生也该这么干净。');
});
clearBtn.addEventListener('click', () => {
  for (const rec of [...cards.values()]) removeCard(rec);
  setSelected(null);
  seniorTalk(SCENE_FEEDBACK.clear);
  persist();
});

// ---- 图鉴：没合出来的只显示 ??? ----
const catalogBtn = document.getElementById('catalogBtn');
const sceneActions = document.querySelector('.scene-actions');
const actionButtons = [catalogBtn, clearBtn, musicBtn, muteBtn, document.getElementById('aboutBtn'), document.getElementById('achCorkBtn'), document.getElementById('dropoutBtn')];
for (const button of actionButtons) sceneActions.appendChild(button);
document.getElementById('app').classList.add('desktop-actions');
const catalogOverlay = document.getElementById('catalogOverlay');
const catalogBack = document.getElementById('catalogBack');
const catalogStats = document.getElementById('catalogStats');
const catalogBody = document.getElementById('catalogBody');
const catalogGrid = document.getElementById('catalogGrid');
let catalogOpen = false, catalogFocus = null;

function renderCatalog() {
  const all = allElements(), mine = all.filter(el => owned.has(el.name)).length, pct = Math.floor(mine / all.length * 100);
  const t = document.createElement('span'); t.textContent = '一共 ' + all.length + ' 种｜你收集了 ' + mine + ' 种';
  const bar = document.createElement('span'); bar.className = 'collect-bar';
  const fillEl = document.createElement('i'); fillEl.style.width = pct + '%'; bar.append(fillEl);
  const pc = document.createElement('b'); pc.className = 'collect-pct'; pc.textContent = '收集度 ' + pct + '%';
  catalogStats.replaceChildren(t, bar, pc);
  catalogGrid.replaceChildren(...all.map(renderCatalogItem));
}
function renderCatalogItem(el, i) {
  const div = document.createElement('div');
  const has = owned.has(el.name);
  div.className = 'cat-item' + (has ? '' : ' unknown') + (has && rarityOf(el.name) ? ' ' + rarityOf(el.name) : '');
  if (has) div.style.background = 'var(--note-' + (i % 4) + ')';
  const e = document.createElement('span'); e.className = 'ce';
  const n = document.createElement('span'); n.className = 'cn';
  const f = document.createElement('span'); f.className = 'cf';
  if (has) { renderElementIcon(e, el, true, 48); n.textContent = el.name; f.textContent = STARTING.some(s => s.name === el.name) ? '起始' : isEndingCard(el.name) ? '大学结局' : el.secret ? '隐藏梗' : starsOf(el.name) || '★'; }
  else { e.textContent = '❔'; n.textContent = '???'; f.textContent = '未发现'; }
  div.append(e, n, f);
  return div;
}
document.getElementById('achCorkBtn').addEventListener('click', () => {
  openCatalog();
  if (catalogOpen && document.getElementById('achWall').hidden) document.getElementById('achBtn').click();
});
document.getElementById('achBtn').addEventListener('click', () => {
  const wall = document.getElementById('achWall'), show = wall.hidden;
  wall.hidden = !show; catalogBody.hidden = show; catalogStats.hidden = show;
  if (show) renderAchWall();
  document.getElementById('achBtn').classList.toggle('on', show);
});
function openCatalog() {
  if (catalogOpen || discoveryActive || pendingDiscoveries.length || endingOverlay.classList.contains('show')) return;
  pausePhoneQueue();
  catalogOpen = true;
  catalogFocus = document.activeElement === document.body ? catalogBtn : document.activeElement;
  document.getElementById('app').inert = true;
  catalogOverlay.classList.add('show');
  catalogBack.focus();
  document.getElementById('achWall').hidden = true; catalogBody.hidden = false; catalogStats.hidden = false; document.getElementById('achBtn').classList.remove('on'); updateAchButton();
  renderCatalog(); catalogBody.scrollTop = 0;
}
function closeCatalog() {
  if (!catalogOpen) return;
  catalogOpen = false;
  catalogOverlay.classList.remove('show');
  document.getElementById('app').inert = false;
  catalogFocus?.focus();
  showNextPhoneMessage();
}
catalogBtn.addEventListener('click', openCatalog);
catalogBack.addEventListener('click', closeCatalog);
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && catalogOpen && !endingOverlay.classList.contains('show')) closeCatalog();
});
// ---- 启动：起始元素 ----
const STARTING = [
  {"name":"早八","emoji":"⏰","icon":"闹钟","desc":"大学生的第一道生死关"},
  {"name":"咖啡","emoji":"☕","icon":"咖啡","desc":"液体形态的意志力"},
  {"name":"DDL","emoji":"📅","icon":"日历","desc":"第一生产力"},
  {"name":"食堂","emoji":"🍜","icon":"汤面","desc":"每天都在纠结吃哪个窗口"},
  {"name":"室友","emoji":"👥","icon":"两个小人","desc":"最熟悉的陌生人，或者最亲的家人"},
  {"name":"图书馆","emoji":"📚","icon":"一摞书","desc":"去了就算学过了"},
  {"name":"外卖","emoji":"🛵","icon":"外卖车","desc":"宿舍楼下的精神寄托"},
  {"name":"手机","emoji":"📱","icon":"手机","desc":"一拿起来，两小时就没了"}
];
// 路线面板配置：5 条主线的结局名、emoji、图标与评语
const ROUTES = [
  {"route":"考研","short":"考研","ending":"考研上岸","emoji":"🎉","icon":"录取通知书","desc":"结局：一战成硕，泪流满面"},
  {"route":"保研","short":"保研","ending":"保研","emoji":"🎓","icon":"学士帽","desc":"结局：九月就上岸的人"},
  {"route":"考公","short":"考公","ending":"考公上岸","emoji":"🏛️","icon":"机关大楼","desc":"结局：朝九晚五，全家安心"},
  {"route":"就业","short":"Offer","ending":"拿到 Offer","emoji":"💼","icon":"公文包","desc":"结局：终于有人要我了"},
  {"route":"延毕","short":"延毕","ending":"延毕","emoji":"🐢","icon":"乌龟","desc":"结局：大学五年，体验拉满"}
];
const ROUTE_RULES = new Map(ROUTES.map(r => {
  const recipes = PRESET_RECIPES.filter(p => p.route === r.route);
  const final = recipes.find(p => p.ending === true);
  const names = new Set(recipes.filter(p => !p.ending).map(p => p.name));
  return [r.route, { names, recipe: [final.a, final.b] }];
}));
// 提示（样本 / Little Alchemy 2 的做法）：先说能合出什么，再追问才给一个材料，不直接剧透配方
let idleHintTimer = null, hintMemo = null, hintLevel = 0;
const askSenior = document.getElementById('askSenior');
function presetStepToward(name, seen = new Set()) {
  if (owned.has(name) || seen.has(name)) return null; seen.add(name);
  // 同一个元素有多种合法时，走最浅的那条，保证不绕圈
  const cost = r => Math.max(depthOf(r.a), depthOf(r.b));
  const p = ALL_RECIPES.filter(r => r.name === name).sort((x, y) => cost(x) - cost(y))[0];
  if (!p) return null;
  if (owned.has(p.a) && owned.has(p.b)) return p;
  return presetStepToward(p.a, seen) || presetStepToward(p.b, seen);
}
function findHint() {
  const g = MAINLINE[academic.mainline.semester];
  if (g?.need.type === 'own') { const step = presetStepToward(g.need.name); if (step) return step; }
  const toward = g?.need.type === 'first' ? el => el.secret : g?.need.type === 'depth' ? el => depthOf(el.name) >= g.need.n : null;
  if (toward) for (const el of ALL_RECIPES.filter(toward)) { const step = presetStepToward(el.name); if (step) return step; }
  if (g && g.need.type !== 'own') {
    // 路线目标：优先推进当前走得最远的那条路
    const routes = mainlineRoutes().filter(r => !achieved.has(r.ending)).sort((x, y) => routeProgress(y.route, y.ending) - routeProgress(x.route, x.ending));
    for (const r of routes) {
      const step = PRESET_RECIPES.filter(p => p.route === r.route).map(p => presetStepToward(p.name)).find(Boolean);
      if (step) return step;
    }
  }
  const list = ALL_RECIPES.filter(p => owned.has(p.a) && owned.has(p.b) && !owned.has(p.name));
  if (!list.length) return null;
  const route = list.filter(p => p.route && p.route !== '无');
  return (route.length ? route : list)[0];
}
function deepestOwned() {
  let best = null, bd = 0;
  for (const n of owned.keys()) { const d = depthOf(n); if (d > bd && ALL_RECIPES.some(p => (p.a === n || p.b === n) && owned.has(p.a) && owned.has(p.b) && !owned.has(p.name))) { bd = d; best = n; } }
  return bd >= 3 ? { name: best, d: bd } : null;
}
// soft：学长主动开口，不计入“问问学长”次数；stuck：连着没合出来，提示要一次比一次具体
function giveHint(soft, stuck = false) {
  if (endingOverlay.classList.contains('show') || catalogOpen) return;
  const deep = deepestOwned();
  if (deep && !stuck && hintMemo === null && Math.random() < .5) {
    if (!soft) { academic.stats.hint++; checkAchievements(); persist(); }
    seniorTalk('试试拿你最深的「' + deep.name + '」（' + starsOf(deep.name) + '）和别的卡合合看！你手上就有能配的。', false, 'proud');
    const cell = [...drawerGrid.children].find(el => el.dataset.name === deep.name);
    if (cell) { cell.scrollIntoView({ block: 'nearest', inline: 'center' }); if (!reduceMotion) cell.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25) rotate(-6deg)', filter: 'drop-shadow(0 0 8px #ffd34d)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 4, easing: 'ease-in-out' }); }
    SFX.magnet();
    if (!soft) { askSenior.disabled = true; setTimeout(() => { askSenior.disabled = false; }, 2000); }
    return;
  }
  const h = findHint();
  if (!h) { seniorTalk('能合的都被你合遍了！学长没什么可教你的了。', false, 'proud'); return; }
  if (!hintMemo || hintMemo.name !== h.name) { hintMemo = h; hintLevel = 0; }
  if (soft && !stuck && hintLevel > 0) return;
  hintLevel++;
  if (!soft) { academic.stats.hint++; checkAchievements(); persist(); }
  if (hintLevel === 1) seniorTalk((soft ? '卡住了？' : '') + '你手上的东西，能合出「' + h.name + '」。自己找找怎么合？', false, 'proud');
  else if (hintLevel === 2) {
    seniorTalk('再给点提示：其中一个是「' + h.a + '」。再问我就直接说答案了哦。', false, 'comfort');
    const cell = [...drawerGrid.children].find(el => el.dataset.name === h.a);
    if (cell) {
      cell.scrollIntoView({ block: 'nearest', inline: 'center' });
      if (!reduceMotion) cell.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25) rotate(-6deg)', filter: 'drop-shadow(0 0 8px #ffd34d)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 4, easing: 'ease-in-out' });
    }
  }
  if (hintLevel >= 3) {
    seniorTalk('行吧，学长直接告诉你：「' + h.a + '」+「' + h.b + '」=「' + h.name + '」。拖到一起就行！', false, 'proud');
    for (const name of [h.a, h.b]) {
      const cell = [...drawerGrid.children].find(el => el.dataset.name === name);
      if (cell && !reduceMotion) cell.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25) rotate(-6deg)', filter: 'drop-shadow(0 0 8px #ffd34d)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 5, easing: 'ease-in-out' });
    }
    [...drawerGrid.children].find(el => el.dataset.name === h.a)?.scrollIntoView({ block: 'nearest' });
  }
  SFX.magnet();
  if (!soft) { askSenior.disabled = true; setTimeout(() => { askSenior.disabled = false; }, 2000); }
}
askSenior.addEventListener('click', ev => { ev.stopPropagation(); unlockAudio(); giveHint(false); });
function resetIdleHint() {
  clearTimeout(idleHintTimer);
  idleHintTimer = setTimeout(() => giveHint(true), 15000);
}
document.addEventListener('pointerdown', resetIdleHint, { passive: true });
function init() {
  updateSceneTime();
  document.getElementById('wallCountN').textContent = allElements().length;
  const save = loadSave();
  playerId = save?.playerId || String(Math.random()).slice(2);
  academic = normalizeAcademic(save?.academic);
  steps = save?.steps || 0;
  nicknameChosen = save?.nicknameChosen === true && typeof save?.nickname === 'string' && !!save.nickname.trim();
  nickname = nicknameChosen ? save.nickname : '';
  firstDone = !!save?.firstDone || (save?.steps || 0) > 0;
  if (firstDone && save?.academic && save.academic.guideDone === undefined && (save?.steps || 0) > 3) academic.guideDone = true; // 兼容旧存档：有步数即视为已合成过
  for (const n of (save?.achieved || [])) achieved.add(n); // 恢复已达成结局，避免重复弹奖状/重复记录
  for (const name of achieved) if (!academic.endingNames.includes(name)) academic.endingNames.push(name);
  renderMainGoal();
  buildRoutes();
  for (const el of STARTING) addOwned(el, false);
  if (save?.owned) for (const el of save.owned) addOwned(el, false);
  if (save?.canvas?.length) {
    // 恢复上次画布布局
    for (const c of save.canvas) { const el = owned.get(c.name); if (el) spawnCard(el, c.cx, c.cy); }
  } else if (!matchMedia('(min-width:761px)').matches) {
    // 手机端保留两张引导卡；电脑端课桌留空，从小样的操作提示开始
    const r = canvasRect();
    STARTING.slice(0, 2).forEach((el, i) => spawnCard(el, r.width * (0.2 + i * 0.25), r.height * 0.3));
  }
  restoreGraffiti(save);
  refreshAcademic(false, true);
  renderCarves(); renderEndingWall();
  if (!academic.guideDone && guideStep() < GUIDE_STEPS.length) { if (introSeen()) setTimeout(startGuide, 800); else showIntro(); }
  try { if (sessionStorage.getItem('dxwxhc_reborn')) { sessionStorage.removeItem('dxwxhc_reborn'); setTimeout(() => seniorTalk((SCENE_ACADEMIC.reset || {}).reborn || '欢迎新同学！', false, 'proud'), 600); } } catch {}
  persist();
  updateSeniorRank(true);
  const now = new Date();
  const late = now.getHours() >= 23 || now.getHours() < 5;
  seniorTalk(seniorGreeting(now.getHours(), now.getMinutes()), true, late ? 'sleepy' : 'proud');
  if (sceneRaining) setTimeout(() => seniorTalk(SCENE_FEEDBACK.rain), 1800);
  checkEndings();
  updateRoutes(true);
  updateSpent();
  bar.scrollLeft = 0;
}
init();
