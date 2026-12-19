// The in-match interface, laid over the lab's stage with made-up values, to be judged before
// it goes into the game (docs/ART_REMAINING.md section 12). It uses the picture set of
// src/render/art/icons.ts: the weapon on the panel is the same picture that is on its pickup.
import { icon } from '../render/art/icons';

const WEAPONS: [string, string, number, number][] = [['pistol', 'PISTOL', 12, -1], ['smg', 'SMG', 30, 210], ['shotgun', 'SHOTGUN', 6, 30], ['rocket', 'ROCKET', 1, 4], ['flamer', 'FLAMER', 200, 0], ['molotov', 'MOLOTOV', 1, 4], ['grenade', 'GRENADE', 1, 3], ['electro', 'ELECTRO', 150, 0]];
const PLAYERS: [string, string, number][] = [['You', '#ffd23f', 7], ['Vex', '#ff5e5b', 9], ['Rook', '#3ec1d3', 6], ['Jinx', '#7bd389', 4], ['Moss', '#c77dff', 3], ['Dax', '#ffa94d', 1]];
const CSS = `
#hudlab{position:absolute;inset:0;z-index:30;pointer-events:none;color:#f3efe6;font:11px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.06em;overflow:hidden}
#hudlab .p{position:absolute;background:rgba(11,19,32,.88);border:1px solid rgba(243,239,230,.16)}
#hudlab .cap{font-size:10px;opacity:.7;text-transform:uppercase}
#hudlab .num{font:900 italic 26px/1 "Arial Black",Arial,Helvetica,sans-serif;letter-spacing:0}
#hudlab .big{font:900 italic 20px/1 "Arial Black",Arial,Helvetica,sans-serif;letter-spacing:0}
#hudlab .bar{height:8px;background:rgba(243,239,230,.12);position:relative}
#hudlab .bar i{position:absolute;left:0;top:0;bottom:0;display:block}
#hudlab img{image-rendering:auto;display:block}
#hudlab #hl-wp{left:14px;bottom:14px;width:300px;padding:10px 12px}
#hudlab #hl-wp .row{display:flex;align-items:center;gap:10px}
#hudlab #hl-wp .side{opacity:.45}
#hudlab #hl-hp{left:14px;bottom:124px;width:300px;padding:9px 12px}
#hudlab #hl-hp .row{display:flex;align-items:center;gap:8px;margin:3px 0}
#hudlab #hl-hp .bar{flex:1}
#hudlab #hl-sc{left:14px;top:14px;width:236px;padding:8px 10px}
#hudlab #hl-sc .r{display:flex;align-items:center;gap:7px;padding:2px 4px;font-size:12px}
#hudlab #hl-sc .r.me{background:rgba(255,106,43,.16);color:#ff6a2b}
#hudlab #hl-sc .dot{width:9px;height:9px}
#hudlab #hl-sc .s{margin-left:auto;font:900 italic 13px "Arial Black",Arial,sans-serif}
#hudlab #hl-top{left:50%;top:10px;transform:translateX(-50%);text-align:center;background:none;border:0}
#hudlab #hl-top .stars{display:flex;gap:2px;justify-content:center;margin-top:3px}
#hudlab #hl-kf{right:14px;top:14px;background:none;border:0;display:flex;flex-direction:column;gap:4px;align-items:flex-end}
#hudlab #hl-kf .k{display:flex;align-items:center;gap:7px;background:rgba(11,19,32,.82);border:1px solid rgba(243,239,230,.14);padding:3px 8px;font-size:12px}
#hudlab #hl-pw{left:340px;bottom:14px;background:none;border:0;display:flex;gap:8px}
#hudlab #hl-pw .ring{width:46px;height:46px;border-radius:50%;display:grid;place-items:center}
#hudlab #hl-pw .in{width:38px;height:38px;border-radius:50%;background:#0b1320;display:grid;place-items:center}
#hudlab #hl-map{right:14px;bottom:14px;width:176px;height:176px;border-radius:50%;overflow:hidden;border:2px solid rgba(243,239,230,.5)}
#hudlab #hl-ann{left:50%;top:26%;transform:translateX(-50%);background:none;border:0;text-align:center}
#hudlab #hl-ann .t{font:900 italic 56px/1 "Arial Black",Arial,sans-serif;text-shadow:0 3px 0 #0b1320}
#hudlab #hl-ann .s{color:#ff6a2b;font-size:13px;letter-spacing:.3em;margin-top:6px}
#hudlab #hl-get{left:50%;top:60%;transform:translateX(-50%);padding:5px 10px;display:flex;gap:8px;align-items:center}
#hudlab #hl-get b{background:#f3efe6;color:#0b1320;padding:1px 6px;font:900 12px Arial,sans-serif}
#hudlab #hl-pk{left:50%;top:48%;transform:translateX(-50%);background:none;border:0;display:flex;align-items:center;gap:6px;transition:all .9s ease-out;opacity:0}
#hudlab #hl-call{left:57%;top:40%;padding:4px 9px;border-radius:0;font-size:12px}
#hudlab #hl-hurt{inset:0;border:0;background:radial-gradient(ellipse at 100% 50%,rgba(255,40,40,.55),transparent 38%);opacity:0;transition:opacity .5s}
#hudlab #hl-ctl{left:60%;bottom:8px;transform:translateX(-50%);pointer-events:auto;padding:5px;display:flex;gap:4px;flex-wrap:wrap;max-width:36%;justify-content:center}
#hudlab #hl-ctl button{font:11px ui-monospace,monospace;background:#16233a;color:#f3efe6;border:1px solid #2a3550;padding:3px 7px;cursor:pointer}
#hudlab #hl-touch{inset:0;background:none;border:0;display:none}
#hudlab #hl-touch .st{position:absolute;bottom:26px;width:104px;height:104px;border-radius:50%;border:2px solid rgba(243,239,230,.35);background:rgba(11,19,32,.35)}
#hudlab #hl-touch .st i{position:absolute;left:32px;top:32px;width:40px;height:40px;border-radius:50%;background:rgba(243,239,230,.55)}
#hudlab #hl-touch .bt{position:absolute;width:52px;height:52px;border:1px solid rgba(243,239,230,.4);background:rgba(11,19,32,.6);display:grid;place-items:center;font-size:9px}
#hudlab.phone #hl-touch{display:block}
#hudlab.phone #hl-wp{left:auto;right:150px;bottom:auto;top:8px;width:190px;padding:6px 8px}
#hudlab.phone #hl-hp{bottom:auto;top:8px;left:8px;width:170px;padding:6px 8px}
#hudlab.phone #hl-sc{top:66px;left:8px;width:150px;font-size:10px}
#hudlab.phone #hl-map{width:104px;height:104px;right:8px;top:8px;bottom:auto}
#hudlab.phone #hl-kf{top:120px;right:8px}
#hudlab.phone #hl-pw{left:190px;top:8px;bottom:auto}
#hudlab.phone #hl-ann .t{font-size:34px}
@keyframes hlpulse{50%{opacity:.45}}
#hudlab .low i{animation:hlpulse .6s infinite}
`;
// (pictures on the dark panels are drawn with a pale edge round their dark one, or a dark gun would be lost on a dark ground)
const im = (name: string, px: number) => { const e = document.createElement('img'); e.src = icon(name, 128, '', true).toDataURL(); e.width = e.height = px; return e; };

/** Put the interface over the lab's view (or take it away again). */
export function toggleHud(view: HTMLElement) {
  const old = document.getElementById('hudlab'); if (old) { old.remove(); return; }
  if (!document.getElementById('hudlab-css')) { const s = document.createElement('style'); s.id = 'hudlab-css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = document.createElement('div'); root.id = 'hudlab'; view.appendChild(root);
  const st = { w: 1, hp: 100, ar: 40, mag: 30, reload: 0, power: 0, stars: 2, time: 598 };
  const P = (id: string, html = '') => { const d = document.createElement('div'); d.className = 'p'; d.id = id; d.innerHTML = html; root.appendChild(d); return d; };
  const wp = P('hl-wp'), hp = P('hl-hp'), sc = P('hl-sc'), top = P('hl-top'), kf = P('hl-kf'), pw = P('hl-pw'), map = P('hl-map'), ann = P('hl-ann', '<div class="t">DEATHMATCH</div><div class="s">FIRST TO 10</div>');
  const get = P('hl-get', '<b>E</b><span>TAKE THE CAR</span>'), pk = P('hl-pk'), call = P('hl-call', 'Vex: Nice one'), hurt = P('hl-hurt'), touch = P('hl-touch');
  void get; void call;
  touch.innerHTML = '<div class="st" style="left:26px"><i></i></div><div class="st" style="right:26px"><i></i></div><div class="bt" style="right:150px;bottom:26px">JUMP</div><div class="bt" style="right:150px;bottom:86px">ROLL</div><div class="bt" style="right:38px;bottom:140px" id="hl-twp"></div><div class="bt" style="left:150px;bottom:26px">CAR</div>';
  const paint = () => {
    const [pic, name, magMax, res] = WEAPONS[st.w], prev = WEAPONS[(st.w + 7) % 8][0], next = WEAPONS[(st.w + 1) % 8][0];
    wp.innerHTML = ''; const row = document.createElement('div'); row.className = 'row';
    const a = im(prev, 22); a.className = 'side'; const c = im(next, 22); c.className = 'side';
    const mid = document.createElement('div'); mid.style.cssText = 'flex:1;display:flex;align-items:center;gap:10px';
    const txt = document.createElement('div');
    txt.innerHTML = `<div class="big">${name}</div><div style="margin-top:5px;white-space:nowrap"><span class="num" style="color:${st.reload ? '#8d99a6' : st.mag <= magMax * 0.25 ? '#ff6a2b' : '#f3efe6'}">${st.reload ? '--' : st.mag}</span> <span class="cap" style="font-size:12px">/ ${res < 0 ? '∞' : res}</span></div>`;
    mid.append(im(pic, 62), txt); row.append(a, mid, c); wp.appendChild(row);
    const rb = document.createElement('div'); rb.className = 'bar'; rb.style.cssText = 'height:3px;margin-top:7px'; rb.innerHTML = `<i style="width:${st.reload ? st.reload * 100 : (st.mag / magMax) * 100}%;background:${st.reload ? '#ff6a2b' : '#f3efe6'}"></i>`; wp.appendChild(rb);
    if (st.reload) { const l = document.createElement('div'); l.className = 'cap'; l.style.marginTop = '3px'; l.textContent = 'reloading'; wp.appendChild(l); }
    const tw = document.getElementById('hl-twp'); if (tw) { tw.innerHTML = ''; tw.appendChild(im(pic, 40)); }
    hp.innerHTML = ''; hp.className = 'p' + (st.hp <= 25 ? ' low' : '');
    for (const [ic, v, col] of [['heart', st.hp, '#ff5e5b'], ['shield', st.ar, '#8fb0cc']] as [string, number, string][]) { const r = document.createElement('div'); r.className = 'row'; const b = document.createElement('div'); b.className = 'bar'; b.innerHTML = `<i style="width:${v}%;background:${col}"></i>`; const n = document.createElement('span'); n.className = 'big'; n.style.cssText = 'font-size:15px;width:30px;text-align:right'; n.textContent = String(v); r.append(im(ic, 18), b, n); hp.appendChild(r); }
    const sb = document.createElement('div'); sb.className = 'bar'; sb.style.cssText = 'height:3px;margin-top:5px'; sb.innerHTML = '<i style="width:62%;background:#ffd23f"></i>'; hp.appendChild(sb);
    sc.innerHTML = '<div class="cap" style="margin-bottom:4px">Deathmatch · first to 10</div>';
    [...PLAYERS].sort((x, y) => y[2] - x[2]).forEach(([n, col, s], i) => { const r = document.createElement('div'); r.className = 'r' + (n === 'You' ? ' me' : ''); r.innerHTML = `<span class="dot" style="background:${col}"></span><span>${n}</span>`; if (i === 0) r.appendChild(im('crown', 14)); const e = document.createElement('span'); e.className = 's'; e.textContent = String(s); r.appendChild(e); sc.appendChild(r); });
    top.innerHTML = `<div class="num" style="text-shadow:0 2px 0 #0b1320">${Math.floor(st.time / 60)}:${String(st.time % 60).padStart(2, '0')}</div>`; const stars = document.createElement('div'); stars.className = 'stars'; for (let i = 0; i < 5; i++) stars.appendChild(im(i < st.stars ? 'star' : 'starOff', 16)); top.appendChild(stars);
    pw.innerHTML = ''; if (st.power) for (const [ic, col, k] of [['invuln', '#fff176', 0.7], ['double', '#f06292', 0.35]] as [string, string, number][]) { const r = document.createElement('div'); r.className = 'ring'; r.style.background = `conic-gradient(${col} ${k * 360}deg, rgba(243,239,230,.15) 0)`; const inn = document.createElement('div'); inn.className = 'in'; inn.appendChild(im(ic, 26)); r.appendChild(inn); pw.appendChild(r); }
  };
  const kill = (a: number, how: string, b: number) => { const k = document.createElement('div'); k.className = 'k'; k.innerHTML = `<span style="color:${PLAYERS[a][1]}">${PLAYERS[a][0]}</span>`; k.appendChild(im(how, 20)); const v = document.createElement('span'); v.style.color = PLAYERS[b][1]; v.textContent = PLAYERS[b][0]; k.appendChild(v); kf.prepend(k); while (kf.children.length > 4) kf.lastChild!.remove(); };
  kill(1, 'shotgun', 3); kill(2, 'car', 4); kill(0, 'smg', 5); kill(4, 'water', 4);
  // the map: roads, blocks, water, pickups, players, north
  { const c = document.createElement('canvas'); c.width = c.height = 352; c.style.cssText = 'width:100%;height:100%'; const g = c.getContext('2d')!; g.fillStyle = '#5a5d62'; g.fillRect(0, 0, 352, 352); g.fillStyle = '#1f5f8b'; g.fillRect(0, 250, 352, 102); g.fillStyle = '#cdbb8a'; g.fillRect(0, 236, 352, 16);
    g.fillStyle = '#3b3d42'; for (const v of [60, 170, 280]) { g.fillRect(v - 12, 0, 24, 236); g.fillRect(0, v - 12 - 40, 352, 24); }
    for (let i = 0; i < 9; i++) { g.fillStyle = ['#b9a48c', '#a8553f', '#9aa7ad', '#4f8a3c'][i % 4]; g.fillRect(82 + (i % 3) * 110 - (i % 3 === 0 ? 106 : 0) + (i % 3 === 0 ? 106 : 0), 46 + Math.floor(i / 3) * 110 - 40 + 12, 66, 66); }
    for (const [x, y, col] of [[100, 60, '#ffe08a'], [230, 150, '#ef5350'], [300, 40, '#4fd1c5'], [40, 200, '#ffe08a']] as [number, number, string][]) { g.fillStyle = col; g.fillRect(x - 5, y - 5, 10, 10); g.strokeStyle = '#0b1320'; g.lineWidth = 2; g.strokeRect(x - 5, y - 5, 10, 10); }
    PLAYERS.forEach(([, col], i) => { const x = i ? 60 + i * 52 : 176, y = i ? 60 + ((i * 97) % 150) : 176, a = i * 1.3; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.strokeStyle = '#0b1320'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore(); });
    g.fillStyle = '#0b1320'; g.beginPath(); g.arc(176, 22, 13, 0, 7); g.fill(); g.fillStyle = '#ff6a2b'; g.font = '900 16px Arial'; g.textAlign = 'center'; g.fillText('N', 176, 28);
    map.appendChild(c); }
  const ctl = P('hl-ctl'); const B = (t: string, fn: () => void) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { fn(); paint(); }; ctl.appendChild(b); };
  B('Next weapon', () => { st.w = (st.w + 1) % 8; st.mag = WEAPONS[st.w][2]; st.reload = 0; });
  B('Fire', () => { st.mag = Math.max(0, st.mag - Math.ceil(WEAPONS[st.w][2] / 6)); });
  B('Reload', () => { st.reload = 0.01; const t = setInterval(() => { st.reload += 0.05; if (st.reload >= 1) { st.reload = 0; st.mag = WEAPONS[st.w][2]; clearInterval(t); } paint(); }, 50); });
  B('Hit me', () => { st.ar = Math.max(0, st.ar - 25); if (!st.ar) st.hp = Math.max(5, st.hp - 30); hurt.style.opacity = '1'; setTimeout(() => (hurt.style.opacity = '0'), 250); });
  B('Heal', () => { st.hp = 100; st.ar = 40; });
  B('Powers', () => { st.power ^= 1; });
  B('Wanted', () => { st.stars = (st.stars + 1) % 6; });
  B('A kill', () => { kill(Math.floor(Math.random() * 6), ['pistol', 'rocket', 'fire', 'fall', 'grenade', 'electro', 'car'][Math.floor(Math.random() * 7)], Math.floor(Math.random() * 6)); });
  B('Pick up', () => { pk.innerHTML = ''; pk.append(im('smg', 34)); const n = document.createElement('span'); n.className = 'num'; n.textContent = '+90'; pk.appendChild(n); pk.style.transition = 'none'; pk.style.top = '48%'; pk.style.opacity = '1'; requestAnimationFrame(() => { pk.style.transition = 'all .9s ease-out'; pk.style.top = '40%'; pk.style.opacity = '0'; }); });
  B('Announcement', () => { ann.style.display = ann.style.display === 'none' ? '' : 'none'; });
  B('Phone layout', () => { root.classList.toggle('phone'); });
  B('Close', () => { root.remove(); });
  paint();
}
