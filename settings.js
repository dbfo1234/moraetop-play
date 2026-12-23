// PROTOTYPE - NOT FOR PRODUCTION
// Settings: what the player chose (kept in this browser), the panel that shows it, and what each choice does.
'use strict';
const RES = [[3840, 2160], [3440, 1440], [2560, 1600], [2560, 1440], [2560, 1080], [1920, 1200], [1920, 1080], [1600, 900], [1366, 768], [1280, 720], [1024, 576], [960, 540]];
const FPS = [60, 75, 90, 100, 120, 144, 165, 180, 200, 240];
const PRESETS = { low: { scale: 75, shadow: 1, sand: 0, water: 0, lod: 0, aa: 0 }, mid: { scale: 100, shadow: 1, sand: 1, water: 1, lod: 1, aa: 0 }, high: { scale: 100, shadow: 2, sand: 1, water: 1, lod: 1, aa: 1 }, max: { scale: 100, shadow: 3, sand: 1, water: 1, lod: 2, aa: 1 } };
const DEFAULTS = { mode: 'window', res: 'auto', fps: 240, showFps: 0, dyn: 1, quality: 'mid', ...PRESETS.mid, bright: 100, fov: 42, master: 80, wave: 100, fx: 100, note: 100, mute: 0, away: 1, sens: 100, invert: 0 };
const KEEP = 'moraetop-settings', opts = { ...DEFAULTS };
let chosen = false; // whether the player has settings of their own yet
try { const o = JSON.parse(localStorage.getItem(KEEP)); if (o) { chosen = true; for (const k in DEFAULTS) if (typeof o[k] === typeof DEFAULTS[k]) opts[k] = o[k]; } } catch (e) { /* a blocked store only means the choices last until the page closes */ }
const preset = () => Object.keys(PRESETS).find(p => Object.keys(PRESETS[p]).every(k => PRESETS[p][k] === opts[k])) || 'own'; // the step that the separate choices add up to
if (opts.quality === 'low' && opts.scale === 100) opts.scale = PRESETS.low.scale; // kept from before the low step drew a smaller picture
opts.quality = preset();
if (!FPS.includes(opts.fps)) opts.fps = DEFAULTS.fps;
function saveOpts() { chosen = true; try { localStorage.setItem(KEEP, JSON.stringify(opts)); } catch (e) { /* as above */ } }

const YES = [[0, '끄기'], [1, '켜기']], LOWHIGH = [[0, '낮음'], [1, '높음']];
const PANES = {
  gfx: ['그래픽 품질', [
    ['화면'],
    { k: 'mode', n: '화면 모드', o: [['window', '창 모드'], ['full', '전체 화면']] },
    { k: 'res', n: '해상도', list: () => [['auto', '자동 (화면에 맞춤)'], ...RES.map(([w, h]) => [w + 'x' + h, `${w} × ${h}`])] },
    { k: 'fps', n: '최대 프레임', d: () => `이 모니터는 초당 ${FPS.find(f => Math.abs(f - hz) < 4) || Math.round(hz)}번 바뀌어서 그보다 높게는 보이지 않아요`, list: () => FPS.map(f => [f, f + ' 프레임']) },
    { k: 'showFps', n: '프레임 수 표시', o: YES },
    { k: 'scale', n: '3D 선명도', d: '낮추면 글자는 그대로이고 게임 화면만 가벼워져요', bar: [50, 100, 5], u: '%' },
    { k: 'dyn', n: '60프레임 지키기', d: '느려지면 3D 선명도를 잠깐 낮췄다가 되돌려요', o: YES },
    ['품질'],
    { k: 'quality', n: '전체 품질', o: [['low', '낮음'], ['mid', '보통'], ['high', '높음'], ['max', '최고']] },
    { k: 'shadow', n: '그림자', o: [[0, '끄기'], [1, '낮음'], [2, '보통'], [3, '높음']] },
    { k: 'lod', n: '지형 세밀함', o: [[0, '낮음'], [1, '보통'], [2, '높음']] },
    { k: 'sand', n: '모래 질감', o: LOWHIGH },
    { k: 'water', n: '물결과 거품', o: LOWHIGH },
    { k: 'aa', n: '가장자리 다듬기', d: '계단처럼 보이는 선을 매끈하게 해요', o: YES },
    ['보기'],
    { k: 'bright', n: '밝기', bar: [60, 150, 5], u: '%' },
    { k: 'fov', n: '시야각', bar: [32, 65, 1], u: '°' },
  ]],
  snd: ['오디오', [
    ['음량'],
    { k: 'master', n: '전체 음량', bar: [0, 100, 5], u: '%' },
    { k: 'wave', n: '파도 소리', bar: [0, 100, 5], u: '%' },
    { k: 'fx', n: '모래와 도구', d: '파기, 쌓기, 탑 찍는 소리', bar: [0, 100, 5], u: '%' },
    { k: 'note', n: '알림음', d: '조개를 줍거나 이웃이 올 때', bar: [0, 100, 5], u: '%' },
    ['기타'],
    { k: 'mute', n: '모든 소리 끄기', d: '게임 중에는 M 키로도 바꿀 수 있어요', o: YES },
    { k: 'away', n: '다른 창을 볼 때 소리 끄기', o: YES },
  ]],
  key: ['키 설명', [
    ['시점'],
    { k: 'sens', n: '둘러보기 속도', bar: [20, 250, 5], u: '%' },
    { k: 'invert', n: '위아래 반대로', o: YES },
    { keys: [['오른쪽 드래그', '둘러보기'], ['마우스 휠', '가까이, 멀리'], ['W A S D', '이동 (방향키도 가능)'], ['Q E', '왼쪽, 오른쪽으로 돌기']] },
    ['도구'],
    { keys: [['1', '파기'], ['2', '쌓기'], ['3', '성벽'], ['4', '탑'], ['5', '다지기'], ['6', '물 뿌리기'], ['7', '꾸미기'], ['왼쪽 드래그', '고른 도구 쓰기 (스페이스도 가능)'], ['[ ]', '도구 크기. 성벽, 탑, 구멍은 두께'], ['R', '상세 모양 바꾸기'], ['Tab', '탑의 세부 모양, 구멍의 모양 바꾸기']] },
    ['구멍 뚫기'],
    { keys: [['성벽 클릭', '얇은 구멍 뚫기'], ['구멍 꾹 누르기', '앞으로 밀면 길게, 당기면 원래대로']] },
    ['그 밖에'],
    { keys: [['Z, Ctrl Z', '되감기 (다섯 번까지)'], ['P', '사진 저장'], ['M', '소리 끄기, 켜기'], ['Esc', '쉬기']] },
  ]],
};
let tab = 'gfx', settingsFrom = 'title';
const esc = v => String(v).replace(/"/g, '&quot;');
function row(q) {
  if (Array.isArray(q)) return `<h3>${q[0]}</h3>`;
  if (q.keys) return '<dl class="keys">' + q.keys.map(([k, v]) => `<dt>${k.split(' ').length > 1 && /^[A-Z] /.test(k) ? k.split(' ').map(c => `<kbd>${c}</kbd>`).join('') : `<kbd>${k}</kbd>`}</dt><dd>${v}</dd>`).join('') + '</dl>';
  const v = opts[q.k], d = typeof q.d === 'function' ? q.d() : q.d; let c;
  if (q.o) c = `<div class="seg" role="group" aria-label="${q.n}">` + q.o.map(([a, n]) => `<button data-set="${q.k}" data-v="${a}" aria-pressed="${a === v}">${n}</button>`).join('') + '</div>';
  else if (q.list) c = `<select data-set="${q.k}" aria-label="${q.n}">` + q.list().map(([a, n]) => `<option value="${esc(a)}" ${a === v ? 'selected' : ''}>${n}</option>`).join('') + '</select>';
  else c = `<input type="range" data-set="${q.k}" aria-label="${q.n}" min="${q.bar[0]}" max="${q.bar[1]}" step="${q.bar[2]}" value="${v}"><output>${v}${q.u}</output>`;
  return `<div class="set"><div><b>${q.n}</b>${d ? `<span${typeof q.d === 'function' ? ` data-live="${q.k}"` : ''}>${d}</span>` : ''}</div><div class="ctl">${c}</div></div>`;
}
function panel(keepScroll) {
  const p = $('pane'), y = keepScroll ? p.scrollTop : 0; $('tabs').innerHTML = Object.entries(PANES).map(([k, [n]]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('');
  p.innerHTML = (tab === 'gfx' ? '<p id="status"></p>' : '') + PANES[tab][1].map(row).join('') ; p.scrollTop = y; showStatus();
}
function showStatus() { const s = $('status'); if (s) s.textContent = `${world.gpuName()} | ${world.w} × ${world.h}로 그리는 중 | 지금 ${Math.round(shownFps)}프레임` + (opts.quality === 'own' ? ' | 품질을 직접 맞춤' : ''); for (const l of $('pane').querySelectorAll('[data-live]')) l.textContent = PANES[tab][1].find(q => q.k === l.dataset.live).d(); }
function openSettings(from) { settingsFrom = from; panel(); go('settings'); }
function closeSettings() { go(settingsFrom); }
function apply(k, raw) { // one choice made in the panel
  const v = typeof DEFAULTS[k] === 'number' ? +raw : raw; opts[k] = v;
  if (k === 'quality') Object.assign(opts, PRESETS[v]); else if (k in PRESETS.mid) opts.quality = preset();
  saveOpts(); if (k === 'mode') { v === 'full' ? goFull() : leaveFull(); } applyOpts();
}
function applyOpts() {
  lowered = 1; const c = world.smoothEdges(!!opts.aa); if (c) { canvas = c; listen(c); }
  world.quality({ shadow: opts.shadow, sand: opts.sand, water: opts.water, lod: opts.lod, bright: opts.bright / 100 }); world.cam.fov = opts.fov; muted = !!opts.mute; $('mute').textContent = muted ? '소리 켜기 (M)' : '소리 끄기 (M)'; volumes(); $('fps').classList.toggle('hide', !opts.showFps); fit();
}
function bindSettings() {
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.tab; panel(); $('tabs').querySelector(`[data-tab=${tab}]`).focus({ preventScroll: true }); } };
  $('pane').addEventListener('click', e => { const b = e.target.closest('button[data-set]'); if (!b) return; apply(b.dataset.set, b.dataset.v); panel(true); });
  $('pane').addEventListener('change', e => { if (e.target.tagName === 'SELECT') { apply(e.target.dataset.set, e.target.value); panel(true); } });
  $('pane').addEventListener('input', e => { const t = e.target; if (t.type !== 'range') return; apply(t.dataset.set, t.value); const q = PANES[tab][1].find(r => r.k === t.dataset.set); t.nextElementSibling.textContent = t.value + q.u; for (const b of $('pane').querySelectorAll('button[data-set]')) b.setAttribute('aria-pressed', String(opts[b.dataset.set]) === b.dataset.v); showStatus(); if (['fx', 'note'].includes(q.k) && !t.wait) { t.wait = setTimeout(() => { t.wait = 0; q.k === 'fx' ? thud(420, 0.25, 0.7) : chime([784, 988], 0.1); }, 160); } });
  $('sreset').onclick = () => { const m = opts.mode, keep = tab === 'gfx' ? [...Object.keys(PRESETS.mid), 'res', 'fps', 'showFps', 'dyn', 'quality', 'bright', 'fov'] : tab === 'snd' ? ['master', 'wave', 'fx', 'note', 'mute', 'away'] : ['sens', 'invert']; for (const k of keep) opts[k] = DEFAULTS[k]; if (tab === 'gfx') suggest(); opts.mode = m; saveOpts(); applyOpts(); panel(true); };
  $('sclose').onclick = closeSettings;
}
// The first time, the quality is guessed from the name of the graphics chip
function suggest() { const n = world.gpuName(), q = /RTX|RX \d{4}|Arc.{0,6}[AB]\d{3}|Apple M\d/i.test(n) ? 'high' : 'mid'; opts.quality = q; Object.assign(opts, PRESETS[q]); }

// ---- Full screen
function goFull() { const e = document.documentElement; if (document.fullscreenElement || !e.requestFullscreen) return; e.requestFullscreen({ navigationUI: 'hide' }).then(() => { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {}); }).catch(() => { opts.mode = 'window'; if (scene === 'settings') panel(true); }); }
function leaveFull() { if (document.fullscreenElement) document.exitFullscreen(); }
document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; if (on !== (opts.mode === 'full')) { opts.mode = on ? 'full' : 'window'; saveOpts(); if (!on && scene === 'play') go('pause'); } fit(); if (scene === 'settings') panel(true); });

// ---- The picture's size: the stage is the game's window on the page, and the canvas may be drawn finer or coarser than that
const view = { x: 0, y: 0, w: innerWidth, h: innerHeight };
let lowered = 1; // how far the picture is coarsened for now to keep 60 frames
function fit() {
  const W = innerWidth, H = innerHeight, dpr = devicePixelRatio || 1; let w = W, h = H, pw = W * dpr, ph = H * dpr;
  if (opts.res !== 'auto') { [pw, ph] = opts.res.split('x').map(Number); const k = document.fullscreenElement ? Math.min(W / pw, H / ph) : Math.min(1 / dpr, W / pw, H / ph); w = Math.round(pw * k); h = Math.round(ph * k); }
  const s = $('stage').style; Object.assign(view, { w, h, x: Math.floor((W - w) / 2), y: Math.floor((H - h) / 2) }); s.left = view.x + 'px'; s.top = view.y + 'px'; s.width = w + 'px'; s.height = h + 'px';
  const r = Math.min(w / 1280, h / 720); s.setProperty('--ui', clamp(r > 1 ? 1 + (r - 1) * 0.5 : r, 0.5, 1.8).toFixed(3));
  const k = CHEAP ? 0.5 : opts.scale / 100 * lowered; world.size(pw * k, ph * k, w / h);
}

// ---- Frames: how many are drawn, how often the monitor changes, and easing off when 60 cannot be kept
let hz = 60, shownFps = 60, due = 0, lastRaf = 0, gaps = [], drawn = 0, since = 0, slow = 0, easy = 0, settle = 0;
function wait(t) { // true while the next frame is not due yet
  if (lastRaf && t > lastRaf) { gaps.push(t - lastRaf); if (gaps.length >= 80) { gaps.sort((a, b) => a - b); const near = gaps.filter(g => g < gaps[8] * 1.25); hz = Math.max(clamp(1000 * near.length / near.reduce((a, b) => a + b), 24, 500), hz * 0.995); // the shortest gaps tell; a busy moment only lengthens them
      gaps = []; } } lastRaf = t;
  if (opts.fps < hz * 0.97) { const gap = 1000 / opts.fps; if (t < due - 0.5) return true; due = (t - due > gap ? t : due) + gap; } return false;
}
function tally(t) {
  drawn++; if (!since) { since = t; drawn = 0; return; } if (t - since < 500) return; const f = shownFps = drawn * 1000 / (t - since); since = t; drawn = 0; if (opts.showFps) $('fps').textContent = Math.round(f) + ' FPS'; showStatus();
  if (!opts.dyn || document.hidden || settle-- > 0) { slow = easy = 0; return; } const ms = world.gpuMs; // null when the browser does not tell
  if (f < 55 && (ms === null || ms > 10)) { const least = Math.max(0.6, 50 / opts.scale); easy = 0; if (++slow >= 3 && lowered > least) { slow = 0; settle = 3; lowered = Math.max(least, lowered - (f < 40 ? 0.2 : 0.1)); fit(); } } // never below half
  else { slow = 0; if (lowered < 1 && f > 57 && ms !== null && ms * ((lowered + 0.1) / lowered) ** 2 < 11.5) { if (++easy >= 8) { easy = 0; settle = 3; lowered = Math.min(1, lowered + 0.1); fit(); } } else easy = 0; }
}
