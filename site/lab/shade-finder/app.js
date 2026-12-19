/* Shade finder · concept on tedthie.cc · Ted Thie */
/* Images are rendered in code (see the lab notes): foundation swatches and a sample cheek. */
const IMG = {"hero": "img/hero.webp", "edit": "img/edit.webp", "cheek": "img/cheek.webp", "p-fenty": "img/p-fenty.webp", "p-mac": "img/p-mac.webp", "p-blackopal": "img/p-blackopal.webp", "p-maybelline": "img/p-maybelline.webp", "p-loreal": "img/p-loreal.webp", "photo-hero": "img/photo-hero.webp", "photo-fenty": "img/photo-fenty.webp", "photo-mac": "img/photo-mac.webp", "photo-blackopal": "img/photo-blackopal.webp", "photo-maybelline": "img/photo-maybelline.webp", "photo-loreal": "img/photo-loreal.webp"};

/* =========================================================
   Colour maths
   ========================================================= */
const S2L = c => c <= 0.04045 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4);
const L2S = c => c <= 0.0031308 ? 12.92*c : 1.055*Math.pow(c, 1/2.4) - 0.055;
const LUT = new Float32Array(256); for (let i=0;i<256;i++) LUT[i] = S2L(i/255);
const clamp = (v,a,b) => Math.min(b, Math.max(a, v));
function labToLin(L,a,b){
  const fy=(L+16)/116, fx=fy+a/500, fz=fy-b/200;
  const inv=t=>{const t3=t*t*t; return t3>0.008856?t3:(t-16/116)/7.787;};
  const X=0.95047*inv(fx), Y=L>8?Math.pow(fy,3):L/903.3, Z=1.08883*inv(fz);
  return [ 3.2406*X-1.5372*Y-0.4986*Z, -0.9689*X+1.8758*Y+0.0415*Z, 0.0557*X-0.2040*Y+1.0570*Z ];
}
function linToLab(r,g,b){
  const X=(0.4124*r+0.3576*g+0.1805*b)/0.95047, Y=0.2126*r+0.7152*g+0.0722*b, Z=(0.0193*r+0.1192*g+0.9505*b)/1.08883;
  const f=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116;
  const fx=f(X), fy=f(Y), fz=f(Z);
  return [116*fy-16, 500*(fx-fy), 200*(fy-fz)];
}
const linToHex = ([r,g,b]) => '#'+[r,g,b].map(c=>Math.round(clamp(L2S(clamp(c,0,1)),0,1)*255).toString(16).padStart(2,'0')).join('');

/* One shared scale for every brand: depth 4–10 and four undertone families. */
const UT = ['R','N','G','O'];
const UT_NAME = {R:'Red', N:'Neutral', G:'Golden', O:'Olive'};
const UT_DESC = {R:'Leans red or copper', N:'Balanced, no strong lean', G:'Leans golden or yellow', O:'Leans olive or green'};
const HUE = {R:44, N:53, G:61, O:70};
function shadeLab(d,u){
  const L = 84 - 6*d;
  let C = 29 - 1.4*(d-4); if (u==='O') C*=0.8; if (u==='R') C*=1.05;
  const h = HUE[u]*Math.PI/180;
  return [L, C*Math.cos(h), C*Math.sin(h)];
}
const shadeHex = (d,u) => linToHex(labToLin(...shadeLab(d,u)));
const LEAN_HUE = {R:34, N:53, G:70, O:86};
const leanHex = (d,u) => { const [L,a,b] = shadeLab(d,'N'); const C = Math.hypot(a,b)*(u==='N'?1:1.7); const h = LEAN_HUE[u]*Math.PI/180; return linToHex(labToLin(L+2, C*Math.cos(h), C*Math.sin(h))); };
const depthName = d => d<5.5?'Medium':d<7?'Medium deep':d<8.5?'Deep':'Very deep';
const ladderStops = (u='N', n=25) => Array.from({length:n},(_,i)=>shadeHex(4+6*i/(n-1),u));
const ladder = (u='N', n=25) => `<div class="ladder" style="background:linear-gradient(90deg,${ladderStops(u,n).join(',')})"></div>`;
const ladderBg = (u='N', n=16) => `linear-gradient(90deg,${ladderStops(u,n).join(',')})`;

/* =========================================================
   Five foundation lines (medium to deep shades only).
   Positions on the shared scale are estimates for this lab.
   ========================================================= */
const LINES = [
  { id:'fenty', brand:'Fenty Beauty', name:"Pro Filt'r Fluid Flex Foundation", short:'Fluid Flex', price:6900, finish:'Natural matte', coverage:'Medium, buildable', skin:['oily','combination','normal','dry'],
    note:'Shade codes end in an undertone letter: N for neutral, W for warm.',
    shades:[['336N','',5.4,'N'],['346N','',5.6,'N'],['356W','',5.8,'G'],['366N','',6.0,'N'],['376N','',6.2,'N'],['386W','',6.4,'G'],['396N','',6.6,'N'],['406N','',6.8,'N'],['416W','',7.0,'G'],['426W','',7.2,'G'],['436N','',7.4,'N'],['446N','',7.6,'N'],['456W','',7.8,'G'],['466W','',8.0,'G'],['476N','',8.2,'N'],['486W','',8.4,'G'],['496W','',8.6,'G'],['506W','',8.8,'G'],['516W','',9.0,'G'],['526N','',9.15,'N'],['536W','',9.3,'G'],['546N','',9.45,'N'],['556N','',9.6,'N'],['566N','',9.7,'N'],['576W','',9.8,'G'],['586W','',9.9,'G'],['596N','',10,'N']] },
  { id:'mac', brand:'MAC', name:'Studio Fix Fluid SPF 15 Foundation', short:'Studio Fix Fluid', price:5800, finish:'Matte', coverage:'Medium to full', skin:['oily','combination','normal'],
    note:'MAC flips the usual letters: NW leans rosy, NC leans golden.',
    shades:[['NW43','',6.6,'R'],['NC43.5','',6.6,'G'],['NC44','',6.8,'G'],['NW44','',6.8,'N'],['NC44.5','',6.9,'G'],['NW45','',7.0,'R'],['NC45','',7.1,'G'],['NC45.5','',7.3,'N'],['C8','',7.4,'O'],['NC46','',7.5,'N'],['NW46','',7.5,'R'],['NC47','',7.8,'G'],['NW47','',7.8,'N'],['NW48','',8.0,'R'],['NC50','',8.4,'G'],['NW50','',8.4,'N'],['NW53','',8.7,'R'],['C55','',8.9,'O'],['NC55','',8.9,'G'],['NW55','',9.0,'N'],['NW57','',9.2,'R'],['NC58','',9.3,'N'],['NW58','',9.4,'N'],['NC60','',9.6,'N'],['NW60','',9.7,'R'],['NC63','',9.8,'G'],['NC65','',9.95,'G'],['NW65','',10,'R']] },
  { id:'blackopal', brand:'Black Opal', name:'True Color Pore Perfecting Liquid Foundation', short:'True Color', price:2600, finish:'Matte', coverage:'Light to medium', skin:['oily','combination','normal'],
    note:'Shades have names instead of numbers.',
    shades:[['','Truly Topaz',5.8,'G'],['','Heavenly Honey',6.0,'G'],['','Kalahari Sand',6.4,'N'],['','Warm Almond',6.8,'N'],['','Beautiful Bronze',7.2,'G'],['','Hazelnut',7.6,'N'],['','Nutmeg',7.8,'G'],['','Suede Mocha',8.3,'R'],['','Au Chocolat',8.8,'R'],['','Carob',9.2,'N'],['','Ebony Brown',9.5,'R'],['','Black Walnut',9.9,'N']] },
  { id:'maybelline', brand:'Maybelline', name:'Fit Me Matte + Poreless Foundation', short:'Fit Me', price:1790, finish:'Matte', coverage:'Medium', skin:['oily','combination','normal'],
    note:'Kenya-market numbers. Some shades carry different numbers in the US.',
    shades:[['312','Golden',5.2,'G'],['330','Toffee',5.8,'N'],['332','Golden Caramel',6.0,'G'],['334','Warm Tan',6.2,'G'],['335','Classic Tan',6.3,'N'],['336','Warm Olive',6.4,'O'],['340','Cappuccino',6.8,'N'],['350','Caramel',7.2,'N'],['352','Truffle',7.6,'R'],['355','Pecan',8.0,'N'],['356','Warm Coconut',8.2,'G'],['360','Mocha',8.6,'R'],['365','Espresso',9.2,'N']] },
  { id:'loreal', brand:"L'Oréal Paris", name:'True Match Super-Blendable Foundation', short:'True Match', price:2400, finish:'Natural', coverage:'Medium, buildable', skin:['dry','normal','combination'],
    note:'Letters follow the usual convention: C cool, N neutral, W warm. Not yet confirmed in Kenyan shops.',
    shades:[['N6.5','Golden Beige',5.6,'N'],['W6.5','',5.6,'G'],['N7','',6.0,'N'],['W7','',6.0,'G'],['N8','Cappuccino',6.8,'N'],['C8','Cocoa',6.8,'R'],['W8','Creme Cafe',6.8,'G'],['W9.5','Deep Warm',8.0,'G'],['C9.5','Hot Chocolate',8.0,'R'],['N10','Milk Chocolate',8.6,'N'],['W10','Deep Golden',8.6,'G'],['W10.5','',9.0,'G'],['N11','Chocolate',9.6,'N']] }
];
LINES.forEach(line => { line.shades = line.shades.map(([code,name,d,u],i)=>({id:line.id+':'+i, line:line.id, code, name, d, u, hex:shadeHex(d,u)})); });
const LINE = id => LINES.find(l=>l.id===id);
const SHADE = id => { const [l,i] = id.split(':'); return LINE(l).shades[+i]; };
const shadeLabel = s => [s.code, s.name].filter(Boolean).join(' ');
const pimg = id => IMG['photo-'+id] || IMG['p-'+id] || '';

function dist(s,t){ return Math.abs(s.d-t.d) + 0.55*Math.abs(UT.indexOf(s.u)-UT.indexOf(t.u)); }
function matchLine(line,t){
  const ranked = line.shades.map(s=>({s,score:dist(s,t)})).sort((a,b)=>a.score-b.score);
  const best = ranked[0].s;
  const pick = arr => arr.sort((a,b)=>dist(a,t)-dist(b,t))[0] || null;
  return { best, lighter: pick(line.shades.filter(s=>s.d < best.d-0.01)), deeper: pick(line.shades.filter(s=>s.d > best.d+0.01)),
           quality: ranked[0].score<0.3 ? 'Close match' : ranked[0].score<0.7 ? 'Good match' : 'Nearest in this range' };
}

/* =========================================================
   State
   ========================================================= */
const store = {
  get(){ try { return JSON.parse(localStorage.getItem('shadeLab.v2')) || {}; } catch(e){ return {}; } },
  set(v){ try { localStorage.setItem('shadeLab.v2', JSON.stringify(v)); } catch(e){} }
};
const saved0 = store.get();
const state = {
  bag: saved0.bag || [], saved: saved0.saved || null, result: null, sel: {}, trio: false,
  quiz: {step:0, d:7, wrong:[], u:null, skin:null, finish:null},
  wear: {line:'maybelline', shade:null},
  cam: {img:null, cheek:null, paper:null, sample:false},
  tone: {d:7.3, u:'N'},
  pay: 'mpesa', answer: null
};
const persist = () => store.set({bag:state.bag, saved:state.saved});
const ksh = n => 'KSh ' + n.toLocaleString('en-KE');
const bagCount = () => state.bag.reduce((a,b)=>a+b.qty,0);
const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const target = () => state.result || state.saved;

const ICON = {
  bag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8.5h3.2L9 6h6l1.8 2.5H20V19H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
  eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  drop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.5s6 6.4 6 10.6a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5z"/></svg>',
  swap:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M12 4v16M4 12h16"/></svg>',
  bare:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/></svg>',
  paper:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 3.5h7.5L18 7v13.5H7z"/><path d="M14.5 3.5V7H18"/></svg>'
};

/* =========================================================
   Router: a small stack inside the phone
   ========================================================= */
const screensEl = document.getElementById('screens'), tabbar = document.getElementById('tabbar');
let stack = [];
const TABS = ['home','saved'];
const VIEWS = {};
function render(entry, first){
  const v = VIEWS[entry.name];
  entry.el.className = 'screen ' + (v.ctx || 'night') + (v.cls ? ' '+v.cls : '');
  entry.el.innerHTML = v.html(entry.params||{});
  if (entry.el.querySelector(':scope > .sticky-cta')) entry.el.classList.add('has-cta');
  if (v.after) v.after(entry.el, entry.params||{}, first);
}
function go(name, params={}, opts={}){
  const el = document.createElement('section'), entry = {name, params, el};
  render(entry, true);
  const prev = stack[stack.length-1];
  screensEl.appendChild(el); stack.push(entry);
  if (prev && !opts.instant){
    el.classList.add('enter'); prev.el.classList.add('under');
    setTimeout(()=>{ el.classList.remove('enter'); prev.el.classList.remove('under'); prev.el.hidden = true; }, 470);
  } else if (prev) prev.el.hidden = true;
  updateChrome();
}
function back(){
  if (stack.length < 2) return;
  const top = stack.pop(), prev = stack[stack.length-1];
  prev.el.hidden = false; render(prev);
  top.el.classList.add('leave'); setTimeout(()=>top.el.remove(), 360);
  updateChrome();
}
function reset(name, params={}){ stack.forEach(s=>s.el.remove()); stack = []; go(name, params, {instant:true}); }
function replaceTop(name, params={}){ const top = stack.pop(); top.el.remove(); if (stack.length) stack[stack.length-1].el.hidden = false; go(name, params, {instant:true}); }
function refresh(){ const top = stack[stack.length-1]; if (top){ const y = top.el.scrollTop; render(top); top.el.scrollTop = y; } updateChrome(); }
function updateChrome(){
  const top = stack[stack.length-1];
  tabbar.classList.toggle('hide', !(top && TABS.includes(top.name)));
  tabbar.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', top && b.dataset.tab===top.name ? 'page' : 'false'));
}
const sheet = document.getElementById('sheet'), scrim = document.getElementById('scrim'), toastEl = document.getElementById('toast');
function openSheet(html){ sheet.innerHTML = '<div class="grab"></div>' + html; sheet.scrollTop = 0; sheet.classList.add('on'); scrim.classList.add('on'); }
function closeSheet(){ sheet.classList.remove('on'); scrim.classList.remove('on'); }
scrim.addEventListener('click', closeSheet);
let toastT; function toast(msg){ toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(()=>toastEl.classList.remove('on'), 2200); }

/* =========================================================
   Shared fragments
   ========================================================= */
const bagBtn = (cls='') => `<button class="icon-btn ${cls}" data-act="bag" aria-label="Bag, ${bagCount()} items">${ICON.bag}${bagCount()?`<span class="badge">${bagCount()}</span>`:''}</button>`;
const topbar = (cls='glass') => `
  <div class="topbar">
    <div class="wordmark" aria-label="Working name, brand not decided">Working name<small>TBD</small></div>
    <div class="right"><button class="about-btn" data-act="about">About this lab</button>${bagBtn(cls)}</div>
  </div>`;
const navbar = (title, opts={}) => `
  <div class="navbar ${opts.over?'over':''}">
    <button class="icon-btn ${opts.btn||''}" data-act="back" aria-label="${opts.close?'Close':'Back'}">${opts.close?ICON.close:ICON.back}</button>
    <h1>${title}</h1>
    ${opts.bag ? bagBtn(opts.btn||'') : '<span class="spacer"></span>'}
  </div>`;

/* =========================================================
   Views
   ========================================================= */
VIEWS.home = {
  html: () => {
    const t = target();
    return `
    <div class="hero ${IMG['photo-hero']?'photo':''}">
      <div class="hero-img" style="background-image:url(${IMG['photo-hero'] || IMG.hero})" role="img" aria-label="${IMG['photo-hero'] ? 'Foundations in the lab' : 'Foundation swatches from medium to very deep'}"></div>
      <div class="hero-top">${topbar()}</div>
      <div class="hero-copy">
        <h2 class="cap-xl">Deep shades, matched online.</h2>
        <p>Find your foundation shade across five brands before you pay.</p>
        <div class="actions"><button class="btn sun" data-act="finder">Find my shade</button><button class="btn line" data-act="to-shelf">Shop foundation</button></div>
      </div>
    </div>
    <div class="depth-rule" style="background:${ladderBg('N',20)}" aria-hidden="true"></div>
    <div class="depth-ticks" aria-hidden="true"><span>Medium</span><span>Deep</span><span>Very deep</span></div>

    <div class="sec" id="shelf"><h3 class="cap-lg">Foundation</h3><span class="small muted">${t ? 'Showing your match in each line' : 'Five lines, medium to very deep'}</span></div>
    <div class="shelf">
      ${LINES.map(l=>{ const m = t ? matchLine(l,t) : null; return `
        <button class="pcard" data-act="pdp" data-line="${l.id}">
          <div class="arch" style="background-image:url(${pimg(l.id)})"></div>
          <div class="meta">
            <span class="brand">${l.brand}</span>
            <span class="cap name">${l.short}</span>
            <div class="row"><span>${ksh(l.price)}</span>${m ? `<span class="mtag"><span class="sw" style="background:${m.best.hex}"></span>${esc(m.best.code||m.best.name)}</span>` : `<span class="muted small">${l.shades.length} shades</span>`}</div>
          </div>
        </button>`;}).join('')}
    </div>

    <button class="finder-block" data-act="finder">
      <span class="cap-lg">Find my shade</span>
      <span class="ways">
        <span>Take a daylight selfie <em>About a minute</em></span>
        <span>Answer four questions <em>No camera</em></span>
        <span>Start from a shade you wear <em>Five brands</em></span>
      </span>
      <span class="band" style="display:block;background:${ladderBg('G',16)}"></span>
    </button>
    <div class="duo">
      <button data-act="expert"><b>Ask a shade expert</b><span>Free help on WhatsApp</span></button>
      <button data-act="nolab" data-msg="The routine builder isn't part of this lab"><b>Build my routine</b><span>Morning and evening steps</span></button>
    </div>
    <button class="edit" data-act="nolab" data-msg="Editorial isn't part of this lab" style="background-image:url(${IMG.edit})">
      <span class="cap-lg">The deep shade edit</span>
      <p>Every foundation we stock past depth 8, tested on real skin in Nairobi daylight.</p>
    </button>
    <p class="foot-note">Concept project by <a href="https://tedthie.cc">Ted Thie</a>. Not affiliated with Fenty Beauty, MAC, Black Opal, Maybelline or L'Oréal Paris. Product images are demo shots of unbranded bottles.</p>`;
  }
};

VIEWS.pdp = {
  html: ({line:id}) => {
    const l = LINE(id), t = target(), m = t ? matchLine(l, t) : null;
    const selId = state.sel[l.id] || (m && m.best.id) || null, sel = selId ? SHADE(selId) : null;
    return `
    ${navbar('', {bag:true, over:true, btn:'glass-l'})}
    <div class="pdp-stage" style="background-image:url(${pimg(l.id)})" role="img" aria-label="${IMG['photo-'+l.id] ? 'Demo image of an unbranded foundation bottle' : l.short+' swatch'}">${IMG['photo-'+l.id] ? '<span class="demo-tag">Demo image, not the actual product</span>' : ''}</div>
    <div class="pdp-body">
      <div class="brand">${l.brand}</div>
      <h2 class="cap-lg">${l.short}</h2>
      <p class="muted small" style="margin-top:4px">${l.name}</p>
      <div class="price-row"><b>${ksh(l.price)}</b><span class="muted small">Demo price${l.id==='loreal'?', coming soon':''}</span></div>
      <p class="muted small" style="margin-top:6px">Concept project, not affiliated with ${l.brand}.</p>
      <dl class="facts">
        <div><dt>Finish</dt><dd>${l.finish}</dd></div>
        <div><dt>Coverage</dt><dd>${l.coverage}</dd></div>
        <div><dt>Best for</dt><dd>${l.skin.length>3?'All skin types':(l.skin[0][0].toUpperCase()+l.skin[0].slice(1))+' and '+l.skin[1]+' skin'}</dd></div>
        <div><dt>Shades here</dt><dd>${l.shades.length}, medium to deep</dd></div>
      </dl>
    </div>
    <div class="shade-panel">
      <div class="head"><span class="cap-md">Shade</span><span class="small muted">${sel ? esc(shadeLabel(sel)) : 'Not chosen yet'}</span></div>
      ${m ? `<div class="your-match"><span class="sw" style="background:${m.best.hex}"></span><div><b>${esc(shadeLabel(m.best))} is your match</b><div class="small muted">${m.quality}, from your ${state.result ? ({camera:'camera check',quiz:'quiz answers',wear:'current shade'})[t.source] : 'saved shade'}</div></div></div>`
          : `<button class="find-row" data-act="finder"><span><b>Not sure of your shade?</b><span>Find it in about a minute</span></span>${ICON.cam.replace('<svg','<svg width="24" height="24"')}</button>`}
      <div class="shade-grid" role="group" aria-label="Shades">
        ${l.shades.map(s=>`<button data-act="pick" data-shade="${s.id}" aria-pressed="${!!sel&&sel.id===s.id}" aria-label="${esc(shadeLabel(s))}"><span class="sw" style="background:${s.hex}"></span>${esc(s.code||s.name.split(' ')[0])}</button>`).join('')}
      </div>
      <p class="small muted" style="margin-top:14px">${l.note}</p>
    </div>
    <div class="acc">
      <details><summary>How to check a shade at home</summary><p>Swatch it on your jawline in daylight and wait a few minutes. Many foundations look different once they dry. If your face is lighter in the centre than around the edges, match the centre first.</p></details>
      <details><summary>Delivery and wrong shades</summary><p>Proposed for launch: if your first foundation is the wrong shade, exchange it free within 14 days, opened or not.</p></details>
      <details><summary>Reviews</summary><p>Verified reviews from customers who bought this shade will appear here.</p></details>
    </div>
    <div class="sticky-cta"><button class="btn sun block" data-act="add" data-shade="${sel?sel.id:''}" ${sel?'':'disabled'}>${sel ? `${ksh(l.price)} · Add to bag` : 'Choose a shade'}</button></div>`;
  }
};

VIEWS.wear = {
  ctx:'greige',
  html: () => {
    const l = LINE(state.wear.line);
    return `${navbar('I already wear')}
    <div class="q" style="padding-top:12px"><h2 class="cap-lg">Which foundation do you wear now?</h2><p class="help">We match by depth and undertone, not by shade number, so it works across brands.</p></div>
    <div class="brand-row">${LINES.map(x=>`<button class="chip" data-act="wear-line" data-line="${x.id}" aria-pressed="${x.id===l.id}"><span>${x.brand}</span></button>`).join('')}</div>
    <p class="pad small muted" style="margin-top:8px">${l.name}</p>
    <div class="slist" role="group" aria-label="Shades">
      ${l.shades.map(s=>`<button data-act="wear-shade" data-shade="${s.id}" aria-pressed="${state.wear.shade===s.id}"><span class="sw" style="background:${s.hex}"></span><b>${esc(shadeLabel(s))}</b><span class="ut">${UT_NAME[s.u]}</span></button>`).join('')}
    </div>
    <div class="sticky-cta"><button class="btn ink block" data-act="wear-go" ${state.wear.shade?'':'disabled'}>Show my matches</button></div>`;
  }
};

const QUIZ_WRONG = [['ashy','Ashy or grey','Too light, or too little warmth'],['orange','Too orange','Too golden for you'],['red','Too red','Too much red for you'],['light','Too light','A step or two off'],['dark','Too dark','A step or two off'],['fine','It looked right, or I have not worn foundation','No change']];
/* Haptics. Android: the Vibration API. iPhone (iOS 18+): toggling a hidden switch-style checkbox plays the
   system's selection tick, a best-effort trick; older iPhones and desktops get nothing, which is fine. */
const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let hapticSwitch = null;
function haptic(){
  try {
    if (!IS_IOS && navigator.vibrate){ navigator.vibrate(8); return; }
    if (!IS_IOS) return;
    if (!hapticSwitch){
      const l = document.createElement('label'), i = document.createElement('input');
      i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; l.setAttribute('aria-hidden', 'true');
      l.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0';
      l.appendChild(i); document.body.appendChild(l); hapticSwitch = l;
    }
    const keep = document.activeElement; hapticSwitch.click(); if (keep && keep.focus) keep.focus({preventScroll:true});
  } catch(e){}
}

/* Quiz depth picker: one slider that you can tap, drag or step with the arrow keys.
   It snaps to the 13 bands (4 to 10 in halves) and ticks once per band. */
function bindDepthStrip(el){
  const strip = el.querySelector('#depthStrip'); if (!strip) return;
  const set = d => {
    d = Math.min(10, Math.max(4, Math.round(d*2)/2));
    if (d === state.quiz.d) return;
    state.quiz.d = d; haptic();
    strip.querySelector('.thumb').style.setProperty('--i', (d-4)*2);
    strip.setAttribute('aria-valuenow', d); strip.setAttribute('aria-valuetext', `${d.toFixed(1)}, ${depthName(d).toLowerCase()}`);
    const arch = el.querySelector('.depth-arch'); arch.style.background = shadeHex(d,'N');
    arch.querySelector('b').textContent = d.toFixed(1); arch.querySelector('.v span').textContent = depthName(d);
  };
  const fromX = x => { const r = strip.getBoundingClientRect(); return 4 + Math.floor(Math.min(12.999, Math.max(0, (x-r.left)/r.width*13)))/2; };
  let dragging = false;
  strip.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    dragging = true; strip.classList.add('dragging'); strip.setPointerCapture(e.pointerId); set(fromX(e.clientX));
  });
  strip.addEventListener('pointermove', e => { if (dragging) set(fromX(e.clientX)); });
  const end = () => { dragging = false; strip.classList.remove('dragging'); };
  strip.addEventListener('pointerup', end); strip.addEventListener('pointercancel', end); strip.addEventListener('lostpointercapture', end);
  strip.addEventListener('keydown', e => {
    const d = state.quiz.d, k = {ArrowLeft:-0.5, ArrowDown:-0.5, ArrowRight:0.5, ArrowUp:0.5, PageDown:-1, PageUp:1}[e.key];
    if (k){ set(d+k); e.preventDefault(); } else if (e.key === 'Home'){ set(4); e.preventDefault(); } else if (e.key === 'End'){ set(10); e.preventDefault(); }
  });
}

VIEWS.quiz = {
  ctx:'greige',
  after: (el) => bindDepthStrip(el),
  html: () => {
    const q = state.quiz, s = q.step;
    const bar = `<div class="progress" aria-label="Question ${s+1} of 4">${[0,1,2,3].map(i=>`<i class="${i<=s?'on':''}"></i>`).join('')}</div>`;
    let body = '', ready = true;
    if (s===0){
      const steps = Array.from({length:13},(_,i)=>4+i*0.5);
      body = `<div class="q"><h2 class="cap-lg">Which depth is closest to your jawline?</h2><p class="help">Look in daylight, by a window if you can. Drag along the bands or tap one. Close is enough. Undertone comes next.</p>
        <div class="depth-arch" style="background:${shadeHex(q.d,'N')}"><div class="v"><b>${q.d.toFixed(1)}</b><span>${depthName(q.d)}</span></div></div>
        <div class="depth-strip" id="depthStrip" role="slider" tabindex="0" aria-label="Depth" aria-valuemin="4" aria-valuemax="10" aria-valuenow="${q.d}" aria-valuetext="${q.d.toFixed(1)}, ${depthName(q.d).toLowerCase()}">${steps.map(d=>`<span style="background:${shadeHex(d,'N')}"></span>`).join('')}<i class="thumb" style="--i:${(q.d-4)*2}"></i></div>
        <div class="scale"><span>4, medium</span><span>10, very deep</span></div></div>`;
    } else if (s===1){
      body = `<div class="q"><h2 class="cap-lg">When foundation went wrong, how did it look?</h2><p class="help">Pick up to two. This is the best clue to your undertone.</p>
        <div class="rows">${QUIZ_WRONG.map(([k,t,d])=>`<button class="rowopt" data-act="q-wrong" data-k="${k}" aria-pressed="${q.wrong.includes(k)}"><span><b>${t}</b><span class="d">${d}</span></span><i class="tick"></i></button>`).join('')}</div></div>`;
      ready = q.wrong.length>0;
    } else if (s===2){
      body = `<div class="q"><h2 class="cap-lg">Which way does your skin lean?</h2><p class="help">Compare your inner arm in daylight. Colours are exaggerated to show the lean. If nothing stands out, choose Not sure.</p>
        <div class="rows">${[...UT,'X'].map(u=>`<button class="rowopt" data-act="q-ut" data-u="${u}" aria-pressed="${q.u===u}"><span class="sw" style="background:${u==='X'?'conic-gradient(from 90deg,'+UT.map(x=>leanHex(q.d,x)).join(',')+','+leanHex(q.d,'R')+')':leanHex(q.d,u)}"></span><span><b>${u==='X'?'Not sure':UT_NAME[u]}</b><span class="d">${u==='X'?'We will start neutral':UT_DESC[u]}</span></span><i class="tick"></i></button>`).join('')}</div></div>`;
      ready = !!q.u;
    } else {
      body = `<div class="q"><h2 class="cap-lg">How does your skin behave by midday?</h2><p class="help">This picks the formula, not the shade.</p>
        <p class="label">Skin type</p><div class="seg">${['oily','combination','normal','dry'].map(k=>`<button class="chip" data-act="q-skin" data-k="${k}" aria-pressed="${q.skin===k}"><span style="text-transform:capitalize">${k}</span></button>`).join('')}</div>
        <p class="label">Finish you like</p><div class="seg">${['matte','natural','radiant'].map(k=>`<button class="chip" data-act="q-finish" data-k="${k}" aria-pressed="${q.finish===k}"><span style="text-transform:capitalize">${k}</span></button>`).join('')}</div></div>`;
      ready = q.skin && q.finish;
    }
    return `${navbar('Shade quiz')}${bar}${body}<div class="sticky-cta"><button class="btn ink block" data-act="q-next" ${ready?'':'disabled'}>${s<3?'Continue':'Show my matches'}</button></div>`;
  }
};

VIEWS.consent = {
  ctx:'greige',
  html: () => `${navbar('Camera check')}
    <div class="q" style="padding-top:12px"><h2 class="cap-lg">Before you take a photo</h2>
      <div class="consent-rows">
        <div>${ICON.lock}<span>Your photo stays on this phone. Nothing is uploaded in this lab.</span></div>
        <div>${ICON.eye}<span>We read the colour of one spot on your cheek and of a sheet of white paper. Nothing else.</span></div>
        <div>${ICON.trash}<span>Leave the result screen and the photo is gone.</span></div>
      </div>
      <p class="small muted" style="margin-top:16px">In the live service, a shade expert would see your photo. You would be asked again before that happens.</p>
    </div>
    <div class="sticky-cta two"><button class="btn ink block" data-act="consent-yes">Agree and continue</button><button class="btn block" data-act="back">Use another way</button></div>`
};

VIEWS.coach = {
  cls:'flush coach',
  html: () => `
    <div class="coach-img" style="background-image:url(${IMG.cheek})">${navbar('', {btn:'glass'})}</div>
    <h2 class="cap-xl">Take a selfie in daylight</h2>
    <p class="sub">The white paper tells us what colour your light is, so we can take it out of the reading.</p>
    <div class="tipsrow">
      <div>${ICON.sun}<span>Face a window. Avoid lamps and direct sun.</span></div>
      <div>${ICON.bare}<span>Bare skin. No foundation or filter.</span></div>
      <div>${ICON.paper}<span>Hold a sheet of white paper beside your cheek.</span></div>
    </div>
    <div class="shutter-zone">
      <button class="shutter" data-act="snap" aria-label="Take selfie">${ICON.cam}</button>
      <div class="alt"><button data-act="upload" class="textlink">Upload a photo</button><button data-act="sample" class="textlink">Use the sample photo</button></div>
    </div>`
};

VIEWS.tap = {
  html: () => {
    const c = state.cam, step = !c.cheek ? 1 : 2;
    return `${navbar('Camera check')}
    <div class="photo" id="cwrap">
      <div class="instr"><span class="n ${step===2?'sun':''}">${step}</span><div>${step===1 ? '<b>Tap the middle of your cheek.</b><div class="small">A flat spot, away from shine and shadow.</div>' : '<b>Now tap the white paper.</b><div class="small">Tap your cheek again to move that marker.</div>'}</div></div>
      <canvas id="cv" aria-label="Your photo. Tap to place markers."></canvas>
      ${c.sample ? tonePanel() : ''}
    </div>
    <div class="sticky-cta two"><button class="btn sun block" data-act="analyse" ${c.cheek?'':'disabled'}>${c.cheek && !c.paper ? 'Check my shade without paper' : 'Check my shade'}</button><button class="btn block" data-act="retake">Retake photo</button></div>`;
  },
  after: (el) => drawTapCanvas(el)
};

VIEWS.result = {
  ctx:'bone-ctx',
  html: () => {
    const r = state.result, confN = {low:1, medium:2, high:3}[r.conf];
    const confText = r.source==='wear' ? 'High confidence. Matched from a shade you already know works on you.'
      : r.source==='quiz' ? (r.conf==='low' ? 'Low confidence. Without an undertone answer, treat these as a starting point and try the sample trio.' : 'Medium confidence. Quiz answers narrow it down. Check the top match on your jawline, or get the sample trio.')
      : ({high:'High confidence. Your light was corrected with the paper and the reading was even.', medium:'Medium confidence. Worth checking the top match on your jawline, or get the sample trio.', low:'Low confidence. Treat these as a starting point and try the sample trio.'})[r.conf];
    const reveal = !r.shown;
    let visual = '';
    if (r.source==='camera' && r.crop){
      const cx = r.crop.x, cy = r.crop.y*0.75;
      visual = `<div class="res-photo">
        <img src="${r.crop.url}" alt="Your cheek with the sampled spot marked">
        <svg viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden="true">
          <path d="M${cx} ${cy} L 64 13" stroke="#fff" stroke-width="1" fill="none" vector-effect="non-scaling-stroke"/>
          <path d="M${cx} ${cy} L 64 21" stroke="#fff" stroke-width="1" fill="none" vector-effect="non-scaling-stroke"/>
          <path d="M${cx} ${cy} L 64 29" stroke="#fff" stroke-width="1" fill="none" vector-effect="non-scaling-stroke"/>
        </svg>
        <div class="frame ${reveal?'lock':''}" style="left:${r.crop.x}%;top:${r.crop.y}%"><i></i><i></i><i></i><i></i></div>
        <div class="ann"><span>Depth ${r.d.toFixed(1)} of 10</span><span>${UT_NAME[r.u]} undertone</span><span>${r.corrected?'Light corrected':'Light not corrected'}</span></div>
      </div>`;
    }
    const order = rankLines(r);
    return `${navbar('Your shade', {close:true, btn:'glass-l'})}
    ${visual}
    <div class="readout">
      <div><span class="big" data-count="${r.d}">${reveal ? '4.0' : r.d.toFixed(1)}</span><span class="lbl">${depthName(r.d)}, on a 4–10 scale</span></div>
      <div><span class="ut">${UT_NAME[r.u]}</span><span class="lbl">Undertone</span></div>
    </div>
    <div class="ladder-wrap">
      <div class="ladder-track">${ladder(r.u,30)}<span class="you" style="left:${reveal?0:(r.d-4)/6*100}%" data-to="${(r.d-4)/6*100}"></span></div>
      <div class="scale"><span>4</span><span>7</span><span>10</span></div>
    </div>
    <div class="conf"><span class="meter" aria-label="Confidence ${r.conf}">${[1,2,3].map(i=>`<i class="${i<=confN?'on':''}"></i>`).join('')}</span><span>${confText}</span></div>
    <div class="sec" style="padding-top:34px"><h3 class="cap-lg">Your matches</h3><span class="small muted">Tap a shade to compare</span></div>
    <div class="mlist">
      ${order.map(({l,m,fit})=>{ const selId = state.sel[l.id] || m.best.id, sel = SHADE(selId), inBag = state.bag.some(b=>b.shade===selId); return `
        <div class="mrow">
          <span class="sw" style="background:${sel.hex}"></span>
          <div><div class="brand">${l.brand} ${fit?'<span class="fit">Fits your skin</span>':''}</div><div class="shade">${esc(shadeLabel(sel))}</div><div class="qual">${sel.id===m.best.id?m.quality:'Your pick'}, ${ksh(l.price)}</div></div>
          <button class="add ${inBag?'done':''}" data-act="add" data-shade="${selId}" aria-label="${inBag?'In your bag':'Add '+esc(shadeLabel(sel))+' to bag'}">${inBag?ICON.check:ICON.plus}</button>
          <div class="alts">${[['Lighter',m.lighter],['Match',m.best],['Deeper',m.deeper]].filter(x=>x[1]).map(([k,s])=>`<button data-act="sel" data-line="${l.id}" data-shade="${s.id}" aria-pressed="${s.id===selId}" aria-label="${k}: ${esc(shadeLabel(s))}"><span class="sw" style="background:${s.hex}"></span><small>${k}</small> ${esc(s.code||s.name)}</button>`).join('')}</div>
        </div>`;}).join('')}
    </div>
    <div class="notes">
      ${(r.notes||[]).map(n=>`<div class="note">${ICON.info}<span>${esc(n)}</span></div>`).join('')}
      <div class="note">${ICON.drop}<span>Foundation can dry a little deeper than it looks in the bottle. Judge a swatch after a few minutes.</span></div>
      <div class="note">${ICON.swap}<span>If the centre of your face is lighter than the edges, use your match in the centre and the deeper shade around the jawline.</span></div>
    </div>
    <div class="res-actions">
      <button class="btn ink block" data-act="save-shade">${state.saved && state.saved.d===r.d && state.saved.u===r.u ? 'Saved on this phone' : 'Save my shade'}</button>
      <button class="btn line block" data-act="trio">Not sure? Try a sample trio</button>
      <button class="btn block" data-act="finder">Try another way</button>
    </div>
    <div style="height:28px"></div>`;
  },
  after: (el) => {
    const r = state.result; if (r.shown) return; r.shown = true;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const you = el.querySelector('.you'), big = el.querySelector('.big');
    if (reduce){ you.style.left = you.dataset.to+'%'; big.textContent = r.d.toFixed(1); return; }
    requestAnimationFrame(()=>requestAnimationFrame(()=>{ you.style.left = you.dataset.to+'%'; }));
    const t0 = performance.now(), from = 4, to = r.d;
    (function tick(now){ const k = Math.min(1,(now-t0)/1100), e = 1-Math.pow(1-k,3); big.textContent = (from+(to-from)*e).toFixed(1); if (k<1) requestAnimationFrame(tick); })(t0);
  }
};

VIEWS.bag = {
  html: () => {
    const sub = state.bag.reduce((a,b)=>a+LINE(SHADE(b.shade).line).price*b.qty,0), delivery = state.bag.length ? 300 : 0, trio = state.trio ? 450 : 0;
    if (!state.bag.length) return `${navbar('Bag')}<div class="empty"><div class="arch" style="background-image:url(${pimg('maybelline')})"></div><h2 class="cap-lg">Your bag is empty</h2><p class="muted small" style="max-width:26ch">Find your shade first, then add the foundation that fits.</p><button class="btn sun" data-act="finder">Find my shade</button></div>`;
    return `${navbar('Bag')}
      <div class="pad"><h2 class="cap-lg" style="margin:10px 0 6px">Your bag</h2>
      <div style="border-top:1px solid var(--hair)">
      ${state.bag.map((b,i)=>{ const s=SHADE(b.shade), l=LINE(s.line); return `
        <div class="bag-row">
          <div class="thumb" style="background-image:url(${pimg(l.id)})"></div>
          <div>
            <div class="brand">${l.brand}</div><div class="cap name">${l.short}</div>
            <div class="shade-line"><span class="sw" style="background:${s.hex}"></span>${esc(shadeLabel(s))}</div>
            <div class="foot"><b>${ksh(l.price*b.qty)}</b><div class="stepper"><button data-act="qty" data-i="${i}" data-n="-1" aria-label="Remove one">&minus;</button><output>${b.qty}</output><button data-act="qty" data-i="${i}" data-n="1" aria-label="Add one">+</button></div></div>
          </div>
        </div>`;}).join('')}
      <button class="toggle-row" data-act="trio-toggle" aria-pressed="${state.trio}">
        <span class="sw" style="width:44px;height:44px;background:conic-gradient(${[-.4,0,.4].map(o=>{const s=SHADE(state.bag[0].shade);return shadeHex(clamp(s.d+o,4,10),s.u);}).join(',')})"></span>
        <span><b>Add a sample trio</b><span class="d">Your shade plus one lighter and one deeper. ${ksh(450)}</span></span>
        <span class="switch" aria-hidden="true"></span>
      </button>
      </div>
      <div class="guarantee">${ICON.swap}<div><b>Wrong shade? Exchange it free.</b><div class="small" style="margin-top:2px">Proposed launch policy, within 14 days on your first foundation.</div></div></div>
      <div class="totals">
        <div><span>Subtotal</span><span>${ksh(sub)}</span></div>
        ${trio?`<div><span>Sample trio</span><span>${ksh(trio)}</span></div>`:''}
        <div><span>Delivery, Nairobi</span><span>${ksh(delivery)}</span></div>
        <div class="grand"><span>Total</span><span>${ksh(sub+trio+delivery)}</span></div>
      </div>
      <p class="small muted" style="margin-top:10px">Prices in this lab are placeholders.</p></div>
      <div class="sticky-cta"><button class="btn sun block" data-act="checkout">${ksh(sub+trio+delivery)} · Checkout</button></div>`;
  }
};

VIEWS.checkout = {
  html: () => {
    const total = state.bag.reduce((a,b)=>a+LINE(SHADE(b.shade).line).price*b.qty,0) + (state.trio?450:0) + 300;
    return `${navbar('Checkout')}
      <div class="q" style="padding-top:10px;padding-bottom:18px"><h2 class="cap-lg">Guest checkout</h2><p class="help">No account needed.</p></div>
      <div class="demo-banner">This is a lab. No payment is taken and nothing you type is sent anywhere.</div>
      <div class="field"><label for="area">Deliver to</label><select id="area"><option>Westlands, Nairobi</option><option>Kilimani, Nairobi</option><option>CBD, Nairobi</option><option>Thika Road, Nairobi</option></select></div>
      <p class="pad small" style="font-weight:600;margin-bottom:6px">Pay with</p>
      <div class="pay"><button data-act="pay" data-k="mpesa" aria-pressed="${state.pay==='mpesa'}">M-Pesa<span>Prompt to your phone</span></button><button data-act="pay" data-k="card" aria-pressed="${state.pay==='card'}">Card<span>Visa or Mastercard</span></button></div>
      <div class="field"><label for="ph">${state.pay==='mpesa'?'M-Pesa number':'Card number'}</label><input id="ph" disabled placeholder="${state.pay==='mpesa'?'07XX XXX XXX':'•••• •••• •••• ••••'}"></div>
      <div class="sticky-cta"><button class="btn sun block" data-act="pay-go">${state.pay==='mpesa'?'Pay with M-Pesa':'Pay by card'}, ${ksh(total)}</button></div>`;
  }
};

VIEWS.end = {
  html: () => `
    <div class="q" style="padding-top:26px">
      <h2 class="cap-xl">This is where the lab stops.</h2>
      <p class="muted" style="margin-top:16px;max-width:32ch">In the real test this is the question that matters most. Your answer isn't stored here.</p>
      <p class="serif it" style="font-size:26px;line-height:1.15;margin-top:28px">Would you have paid for this shade without trying it first?</p>
      <div class="rows">${['Yes, I would pay now','Only with a sample or free exchange','No, I would test it in a shop first'].map((a,i)=>`<button class="rowopt" data-act="answer" data-i="${i}" aria-pressed="${state.answer===i}"><span><b>${a}</b></span><i class="tick"></i></button>`).join('')}</div>
      ${state.answer!==null ? `<p class="small muted" style="margin-top:16px">In the moderated sessions this answer is scored against the pass mark: at least 6 of 10 people saying yes.</p>` : ''}
    </div>
    <div class="sticky-cta"><button class="btn bone block" data-act="restart">Back to the shop</button></div>`
};

VIEWS.saved = {
  html: () => {
    const s = state.saved;
    if (!s) return `${topbar('')}<div class="empty"><div class="arch" style="background-image:url(${IMG.edit})"></div><h2 class="cap-lg">No saved shade yet</h2><p class="small muted" style="max-width:28ch">Find your shade and save it here. Every foundation in the shop will show your match.</p><button class="btn sun" data-act="finder">Find my shade</button></div>`;
    return `${topbar('')}
      <div class="q" style="padding-top:10px"><h2 class="cap-xl">Your shade</h2><p class="help">Saved on this phone. Used to pre-select shades across the shop.</p></div>
      <div class="shade-panel" style="background:var(--bone);margin:20px 18px 0">
        <div class="readout" style="padding:0"><div><span class="big" style="font-size:72px">${s.d.toFixed(1)}</span><span class="lbl">Depth</span></div><div><span class="ut" style="font-size:36px">${UT_NAME[s.u]}</span><span class="lbl">Undertone</span></div></div>
        <div class="ladder-wrap" style="padding:22px 0 0"><div class="ladder-track" style="height:40px">${ladder(s.u,30)}<span class="you" style="left:${(s.d-4)/6*100}%"></span></div></div>
      </div>
      <div class="mlist" style="margin-top:18px">${LINES.map(l=>{const m=matchLine(l,s);return `<button class="mrow" data-act="pdp" data-line="${l.id}" style="width:100%;text-align:left"><span class="sw" style="background:${m.best.hex}"></span><div><div class="brand">${l.brand}</div><div class="shade">${esc(shadeLabel(m.best))}</div></div><span></span></button>`;}).join('')}</div>
      <div class="res-actions"><button class="btn line block" data-act="finder">Find it again</button><button class="btn block" data-act="forget">Delete my saved shade</button></div>`;
  }
};

/* =========================================================
   Finder sheet and expert explainer
   ========================================================= */
function openFinder(){
  // Each thumbnail is an image plus one mark that says what you will do on that path.
  const k = 72/520;                                   // camera: crop x 260–780, y 420–1040 of the sample photo
  const camThumb = `<span class="thumb" style="background-image:url(${IMG.cheek});background-size:${900*k}px auto;background-position:${-260*k}px ${-420*k}px">
      <svg viewBox="0 0 72 86" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="square">
        <path d="M9 35v-6h6M29 29h6v6M35 49v6h-6M15 55H9v-6"/></g><circle cx="22" cy="42" r="2" fill="#fff"/>
        <g fill="none" stroke="#E9A92B" stroke-width="1.6"><path d="M53 33v-4h4M64 29h4v4M68 47v4h-4M57 51h-4v-4"/></g></svg></span>`;
  const quizThumb = `<span class="thumb" style="background:${shadeHex(7,'N')}"><span class="num">7.0</span><span class="rule" style="background:${ladderBg('N',8)}"></span></span>`;
  const bottle = (id, x, y) => { const kk = 0.1385; return `background-image:url(${pimg(id)});background-size:${1024*kk}px auto;background-position:${-x*kk}px ${-y*kk}px`; };
  const wearThumb = `<span class="thumb" style="background:var(--greige)">
      <span class="half" style="left:0;${bottle('fenty',380,190)}"></span>
      <span class="half" style="right:0;${bottle('blackopal',380,190)}"></span>
      <span class="swap">${ICON.swap}</span></span>`;
  const expertThumb = `<span class="thumb" style="background:var(--ink)">
      <svg viewBox="0 0 72 86" aria-hidden="true">
        <rect x="26" y="20" width="34" height="18" rx="9" fill="rgba(243,236,228,.22)"/>
        <path d="M14 40h36a8 8 0 0 1 8 8v10a8 8 0 0 1-8 8H24l-8 6v-6.5a8 8 0 0 1-2-1.5" fill="#F3ECE4"/>
        <rect x="12" y="40" width="46" height="26" rx="8" fill="#F3ECE4"/>
        <circle cx="25" cy="53" r="7" fill="${shadeHex(8.4,'R')}"/>
        <rect x="36" y="48" width="16" height="3" rx="1.5" fill="rgba(23,16,12,.35)"/>
        <rect x="36" y="55" width="11" height="3" rx="1.5" fill="rgba(23,16,12,.2)"/>
      </svg></span>`;
  openSheet(`<h2 class="cap-lg">Find my shade</h2><p class="muted small" style="margin-top:8px">Three ways in. All of them land on the same results.</p>
    <div class="ways-list">
      <button class="way" data-act="go-cam">${camThumb}<span><b>Use my camera</b><span>A daylight selfie with a sheet of white paper. About a minute.</span></span></button>
      <button class="way" data-act="go-quiz">${quizThumb}<span><b>Answer four questions</b><span>Depth, how foundation went wrong before, undertone, skin type.</span></span></button>
      <button class="way" data-act="go-wear">${wearThumb}<span><b>I already wear a shade</b><span>Pick your current foundation. We find it in the other brands.</span></span></button>
      <button class="way" data-act="expert">${expertThumb}<span><b>Ask a shade expert</b><span>A person checks your photo and replies on WhatsApp.</span></span></button>
    </div>`);
}
function openExpert(){
  openSheet(`<h2 class="cap-lg">Ask a shade expert</h2>
    <p style="margin-top:12px">In the live service, a shade expert looks at your daylight photo and replies on WhatsApp within a few minutes, free.</p>
    <p class="muted" style="margin-top:10px">This lab can't connect you to a person, so the camera check runs on your phone instead. In the moderated test sessions, a real expert answers.</p>
    <div style="display:grid;gap:6px;margin-top:22px"><button class="btn ink block" data-act="go-cam">Use the camera check</button><button class="btn block" data-act="close-sheet">Close</button></div>`);
}

/* =========================================================
   Camera: capture, tap, sample, analyse
   ========================================================= */
const work = document.createElement('canvas'), wctx = work.getContext('2d', {willReadFrequently:true});
function loadImageToWork(src){
  return new Promise((res,rej)=>{
    const img = new Image();
    img.onload = () => { const k = Math.min(1, 1280/Math.max(img.naturalWidth, img.naturalHeight)); work.width = Math.round(img.naturalWidth*k); work.height = Math.round(img.naturalHeight*k); wctx.drawImage(img,0,0,work.width,work.height); res(); };
    img.onerror = rej; img.src = src;
  });
}
/* Photos are read as data: URLs, not blob: links. tedthie.cc's security policy allows data: images
   only, and a data: URL works on every host. The photo stays on the device either way. */
function fileToDataURL(file){
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(file); });
}
async function useFile(file){
  if (!file) return;
  try { await loadImageToWork(await fileToDataURL(file)); }
  catch(e){ toast("That photo couldn't be opened. Try a JPEG or PNG, or take it again."); return; }
  sampleBase = sampleMask = sampleOut = null;
  state.cam = {img:true, cheek:null, paper:null, sample:false}; go('tap');
}
document.getElementById('fileCam').addEventListener('change', e=>{ useFile(e.target.files[0]); e.target.value=''; });
document.getElementById('fileLib').addEventListener('change', e=>{ useFile(e.target.files[0]); e.target.value=''; });

const SAMPLE_CHEEK = {x:380, y:720}, SAMPLE_PAPER = {x:770, y:560};

/* Sample photo skin tone. The sample was rendered with one skin colour; the slider swaps it for any
   point on the shared scale by rescaling the skin in linear light, so pores, shadows and the warm
   cast stay as they were. The white paper is masked out and never changes. */
const SAMPLE_SKIN_LAB = [40, 12.5, 16.6];
const SAMPLE_CARD = [[640,170],[1000,120],[1040,1250],[690,1240]];
const L2S_LUT = new Uint8ClampedArray(8192); for (let i=0;i<8192;i++) L2S_LUT[i] = Math.round(L2S(i/8191)*255);
let sampleBase = null, sampleMask = null, sampleOut = null;
function prepSample(){
  sampleBase = wctx.getImageData(0, 0, work.width, work.height);
  sampleOut = new ImageData(work.width, work.height);
  const m = document.createElement('canvas'); m.width = work.width; m.height = work.height;
  const mc = m.getContext('2d'); mc.fillStyle = '#fff'; mc.beginPath();
  SAMPLE_CARD.forEach(([x,y],i) => i ? mc.lineTo(x,y) : mc.moveTo(x,y)); mc.closePath(); mc.fill();
  const md = mc.getImageData(0, 0, m.width, m.height).data;
  sampleMask = new Uint8Array(m.width*m.height);
  for (let p=0; p<sampleMask.length; p++) sampleMask[p] = 255 - md[p*4+3];   // 255 = skin, 0 = paper
}
function applyTone(){
  if (!sampleBase) return;
  const base = labToLin(...SAMPLE_SKIN_LAB), tgt = labToLin(...shadeLab(state.tone.d, state.tone.u));
  const fr = new Float32Array(256), fg = new Float32Array(256), fb = new Float32Array(256);
  for (let m=0; m<256; m++){ const k = m/255; fr[m] = (1+k*(tgt[0]/base[0]-1))*8191; fg[m] = (1+k*(tgt[1]/base[1]-1))*8191; fb[m] = (1+k*(tgt[2]/base[2]-1))*8191; }
  const src = sampleBase.data, o = sampleOut.data, M = sampleMask;
  for (let p=0, i=0; p<M.length; p++, i+=4){
    const m = M[p];
    if (m === 0){ o[i]=src[i]; o[i+1]=src[i+1]; o[i+2]=src[i+2]; }
    else { o[i]=L2S_LUT[Math.min(8191, LUT[src[i]]*fr[m])|0]; o[i+1]=L2S_LUT[Math.min(8191, LUT[src[i+1]]*fg[m])|0]; o[i+2]=L2S_LUT[Math.min(8191, LUT[src[i+2]]*fb[m])|0]; }
    o[i+3] = 255;
  }
  wctx.putImageData(sampleOut, 0, 0);
}
const toneLabel = () => `Depth ${state.tone.d.toFixed(1)}, ${UT_NAME[state.tone.u]}`;
function tonePanel(){
  const {d,u} = state.tone;
  return `<div class="tone" role="group" aria-label="Sample skin tone">
    <div class="tone-head"><b>Sample skin</b><output id="toneOut" aria-live="polite">${toneLabel()}</output></div>
    <input id="toneD" class="tone-range" type="range" min="4" max="10" step="0.1" value="${d}" aria-label="Sample skin depth, 4 is lightest and 10 is deepest" style="--thumb:${shadeHex(d,u)};--track:${ladderBg(u)}">
    <div class="tone-ut">${UT.map(k=>`<button class="chip" data-act="tone-u" data-u="${k}" aria-pressed="${k===u}"><i style="background:${leanHex(d,k)}"></i><span>${UT_NAME[k]}</span></button>`).join('')}</div>
  </div>`;
}
function syncTone(scr){
  const {d,u} = state.tone, rg = scr.querySelector('#toneD'); if (!rg) return;
  scr.querySelector('#toneOut').textContent = toneLabel();
  rg.style.setProperty('--thumb', shadeHex(d,u)); rg.style.setProperty('--track', ladderBg(u));
  scr.querySelectorAll('[data-act=tone-u]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.u===u); b.querySelector('i').style.background = leanHex(d, b.dataset.u); });
}
let toneRaf = 0;
function retone(scr){
  syncTone(scr);
  if (toneRaf) return;
  toneRaf = requestAnimationFrame(() => { toneRaf = 0; applyTone(); const cv = scr.querySelector('#cv'); if (cv) cv.getContext('2d').drawImage(work, 0, 0); });
}
function drawTapCanvas(el){
  const cv = el.querySelector('#cv'), wrap = el.querySelector('#cwrap');
  cv.width = work.width; cv.height = work.height; cv.getContext('2d').drawImage(work,0,0);
  const place = (pt, cls, label) => { if (!pt) return; const f = document.createElement('div'); f.className = 'frame '+cls; f.style.left = (pt.x/work.width*100)+'%'; f.style.top = (pt.y/work.height*100)+'%'; f.innerHTML = `<i></i><i></i><i></i><i></i><span class="fl">${label}</span>`; wrap.appendChild(f); };
  place(state.cam.cheek, '', 'Cheek'); place(state.cam.paper, 'paper', 'Paper');
  if (state.cam.sample){ const hint = state.cam.cheek ? (state.cam.paper ? null : SAMPLE_PAPER) : SAMPLE_CHEEK; if (hint){ const h=document.createElement('div'); h.className='hint-ring'; h.style.left=(hint.x/work.width*100)+'%'; h.style.top=(hint.y/work.height*100)+'%'; wrap.appendChild(h); } }
  const rg = el.querySelector('#toneD');
  if (rg) rg.addEventListener('input', () => { const was = Math.round(state.tone.d*2); state.tone.d = +rg.value; if (Math.round(state.tone.d*2) !== was) haptic(); retone(el); });
  cv.addEventListener('click', e=>{
    const r = cv.getBoundingClientRect(), pt = {x:(e.clientX-r.left)*work.width/r.width, y:(e.clientY-r.top)*work.height/r.height}, c = state.cam;
    if (!c.cheek) c.cheek = pt;
    else if (!c.paper){ if (Math.hypot(pt.x-c.cheek.x, pt.y-c.cheek.y) < Math.min(work.width,work.height)*0.06) c.cheek = pt; else c.paper = pt; }
    else { if (Math.hypot(pt.x-c.cheek.x, pt.y-c.cheek.y) < Math.hypot(pt.x-c.paper.x, pt.y-c.paper.y)) c.cheek = pt; else c.paper = pt; }
    refresh();
  });
}
function sampleAt(pt){
  const R = Math.max(6, Math.round(Math.min(work.width, work.height)*0.028));
  const x0 = Math.max(0, Math.round(pt.x-R)), y0 = Math.max(0, Math.round(pt.y-R));
  const w = Math.min(work.width-x0, 2*R), h = Math.min(work.height-y0, 2*R);
  const data = wctx.getImageData(x0,y0,w,h).data, px = [];
  for (let y=0;y<h;y++) for (let x=0;x<w;x++){
    if ((x0+x-pt.x)**2 + (y0+y-pt.y)**2 > R*R) continue;
    const i = (y*w+x)*4, r=LUT[data[i]], g=LUT[data[i+1]], b=LUT[data[i+2]];
    px.push({r,g,b,Y:0.2126*r+0.7152*g+0.0722*b, clip: Math.max(data[i],data[i+1],data[i+2])>=250});
  }
  px.sort((a,b)=>a.Y-b.Y);
  const keep = px.slice(Math.floor(px.length*0.15), Math.ceil(px.length*0.85));
  const avg = k => keep.reduce((s,p)=>s+p[k],0)/keep.length;
  const Y = avg('Y'), sd = Math.sqrt(keep.reduce((s,p)=>s+(p.Y-Y)**2,0)/keep.length);
  return {r:avg('r'), g:avg('g'), b:avg('b'), Y, cv: sd/(Y||1), clip: px.filter(p=>p.clip).length/px.length};
}
function analyse(){
  const c = state.cam, cheek = sampleAt(c.cheek), paper = c.paper ? sampleAt(c.paper) : null;
  let [r,g,b] = [cheek.r, cheek.g, cheek.b]; const notes = []; let score = 3;
  if (paper){
    const ref = 0.85; r *= ref/paper.r; g *= ref/paper.g; b *= ref/paper.b;
    const cast = Math.max(paper.r,paper.g,paper.b)/Math.max(1e-4,Math.min(paper.r,paper.g,paper.b));
    if (paper.clip > 0.3){ score--; notes.push('The paper looks overexposed. Step out of direct sun for a cleaner reading.'); }
    if (paper.Y < 0.06){ score--; notes.push('The photo is quite dark. More daylight will help.'); }
    if (cast > 1.2) notes.push('Your light had a '+(paper.b<paper.r?'warm':'cool')+' colour cast. The paper corrected it.');
  } else { score -= 2; notes.push('No white paper was marked, so the light could not be corrected.'); }
  if (c.sample) notes.unshift(`You set the sample to depth ${state.tone.d.toFixed(1)}, ${UT_NAME[state.tone.u].toLowerCase()}. The check didn't know that and worked it out from the photo.`);
  if (cheek.cv > 0.22){ score--; notes.push('The cheek spot was uneven. A flat, evenly lit spot reads better.'); }
  if (cheek.clip > 0.15){ score--; notes.push('There was shine on the cheek spot.'); }
  const [L,a,bb] = linToLab(r,g,b), C = Math.hypot(a,bb), h = Math.atan2(bb,a)*180/Math.PI;
  let d = (84-L)/6;
  const u = C < 6 ? 'N' : h < 48.5 ? 'R' : h < 57 ? 'N' : h < 65.5 ? 'G' : 'O';
  if (d < 3.8) notes.push('Your reading is lighter than the shades in this lab, which stop at medium.');
  if (d > 10.4) notes.push('Your reading is deeper than the deepest shade here.');
  d = Math.round(clamp(d,4,10)*10)/10;
  const cw = Math.min(work.width, Math.round(work.height*4/3*0.7)), ch = Math.round(cw*0.75);
  const cx = clamp(c.cheek.x - cw*0.4, 0, work.width-cw), cy = clamp(c.cheek.y - ch*0.5, 0, work.height-ch);
  const cc = document.createElement('canvas'); cc.width = 780; cc.height = 585;
  cc.getContext('2d').drawImage(work, cx, cy, cw, ch, 0, 0, 780, 585);
  const crop = { url: cc.toDataURL('image/jpeg', .86), x: (c.cheek.x-cx)/cw*100, y: (c.cheek.y-cy)/ch*100 };
  return { d, u, source:'camera', conf:['low','low','medium','high'][clamp(score,0,3)], notes, corrected:!!paper, crop };
}

/* =========================================================
   Results helpers
   ========================================================= */
function rankLines(t){
  return LINES.map(l=>{
    const m = matchLine(l,t);
    let fit = false;
    if (t.skin) fit = l.skin.includes(t.skin) && (!t.finish || t.finish==='natural' || l.finish.toLowerCase().includes(t.finish==='matte'?'matte':'natural') || (t.finish==='radiant' && l.id==='loreal'));
    return {l,m,fit,score:dist(m.best,t) - (fit?0.15:0)};
  }).sort((a,b)=>a.score-b.score);
}
function showResult(r){
  state.result = r; state.sel = {}; closeSheet();
  while (stack.length>1 && !TABS.includes(stack[stack.length-1].name) && stack[stack.length-1].name!=='pdp'){ const t=stack.pop(); t.el.remove(); }
  if (stack.length) stack[stack.length-1].el.hidden = false;
  go('result');
}
function quizResult(){
  const q = state.quiz; let d = q.d, u = q.u==='X' ? 'N' : q.u;
  const shift = dir => { u = UT[clamp(UT.indexOf(u)+dir,0,3)]; };
  if (q.wrong.includes('ashy')){ d += 0.3; if (q.u==='X') u = 'R'; }
  if (q.wrong.includes('orange') && (u==='G'||u==='O')) shift(-1);
  if (q.wrong.includes('red') && u==='R') shift(1);
  if (q.wrong.includes('light')) d += 0.5;
  if (q.wrong.includes('dark')) d -= 0.5;
  d = Math.round(clamp(d,4,10)*10)/10;
  const notes = []; if (q.u==='X') notes.push('You chose Not sure for undertone, so we started from neutral. The camera check can narrow it down.');
  return {d,u,source:'quiz',conf: q.u==='X' ? 'low' : 'medium', notes, skin:q.skin, finish:q.finish};
}

/* =========================================================
   Events
   ========================================================= */
document.getElementById('app').addEventListener('click', async e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  switch(t.dataset.act){
    case 'back': back(); break;
    case 'bag': go('bag'); break;
    case 'nolab': toast(t.dataset.msg || "That isn't part of this lab"); break;
    case 'finder': openFinder(); break;
    case 'expert': openExpert(); break;
    case 'about': openAbout(); break;
    case 'close-sheet': closeSheet(); break;
    case 'to-shelf': { const top = stack[stack.length-1].el, s = top.querySelector('#shelf'); top.scrollTo({top: s.offsetTop - 30, behavior:'smooth'}); break; }
    case 'pdp': go('pdp',{line:t.dataset.line}); break;
    case 'pick': { const s=SHADE(t.dataset.shade); state.sel[s.line]=s.id; refresh(); break; }
    case 'sel': state.sel[t.dataset.line]=t.dataset.shade; refresh(); break;
    case 'add': {
      const id = t.dataset.shade; if (!id) break;
      const ex = state.bag.find(b=>b.shade===id);
      if (ex && t.classList.contains('done')) { go('bag'); break; }
      if (ex) ex.qty++; else state.bag.push({shade:id, qty:1});
      persist(); toast(shadeLabel(SHADE(id))+' added to your bag'); refresh(); break;
    }
    case 'qty': { const i=+t.dataset.i, b=state.bag[i]; b.qty += +t.dataset.n; if (b.qty<1) state.bag.splice(i,1); persist(); refresh(); break; }
    case 'trio-toggle': state.trio = !state.trio; refresh(); break;
    case 'trio': { const top = rankLines(state.result)[0], id = state.sel[top.l.id] || top.m.best.id; if (!state.bag.some(b=>b.shade===id)) state.bag.push({shade:id, qty:1}); state.trio = true; persist(); go('bag'); break; }
    case 'checkout': go('checkout'); break;
    case 'pay': state.pay = t.dataset.k; refresh(); break;
    case 'pay-go': go('end'); break;
    case 'answer': state.answer = +t.dataset.i; refresh(); break;
    case 'restart': state.answer=null; reset('home'); break;
    case 'go-wear': closeSheet(); go('wear'); break;
    case 'go-quiz': closeSheet(); state.quiz={step:0,d:7,wrong:[],u:null,skin:null,finish:null}; go('quiz'); break;
    case 'go-cam': closeSheet(); go('consent'); break;
    case 'wear-line': state.wear.line=t.dataset.line; state.wear.shade=null; refresh(); break;
    case 'wear-shade': state.wear.shade=t.dataset.shade; refresh(); break;
    case 'wear-go': { const s=SHADE(state.wear.shade); showResult({d:s.d,u:s.u,source:'wear',conf:'high',notes:[`Matched from ${LINE(s.line).brand} ${shadeLabel(s)}.`]}); break; }
    case 'q-wrong': {
      const k=t.dataset.k, w=state.quiz.wrong;
      if (k==='fine') state.quiz.wrong = w.includes('fine')?[]:['fine'];
      else { const i=w.indexOf(k); if (i>-1) w.splice(i,1); else { const f=w.indexOf('fine'); if (f>-1) w.splice(f,1); if (w.length<2) w.push(k); else toast('Pick up to two'); } }
      refresh(); break;
    }
    case 'q-ut': state.quiz.u=t.dataset.u; refresh(); break;
    case 'q-skin': state.quiz.skin=t.dataset.k; refresh(); break;
    case 'q-finish': state.quiz.finish=t.dataset.k; refresh(); break;
    case 'q-next': if (state.quiz.step<3){ state.quiz.step++; refresh(); stack[stack.length-1].el.scrollTop=0; } else showResult(quizResult()); break;
    case 'consent-yes': replaceTop('coach'); break;
    case 'snap': document.getElementById('fileCam').click(); break;
    case 'upload': document.getElementById('fileLib').click(); break;
    case 'sample': await loadImageToWork(IMG.cheek); prepSample(); applyTone(); state.cam={img:true,cheek:null,paper:null,sample:true}; go('tap'); break;
    case 'tone-u': if (state.tone.u !== t.dataset.u) haptic(); state.tone.u = t.dataset.u; retone(t.closest('.screen')); break;
    case 'retake': state.cam={img:null,cheek:null,paper:null,sample:false}; back(); break;
    case 'analyse': {
      const wrap = document.getElementById('cwrap'); if (!wrap) break;
      const sl = document.createElement('div'); sl.className='scanline'; wrap.appendChild(sl);
      t.disabled = true; t.textContent = 'Reading your shade';
      const r = analyse(); setTimeout(()=>showResult(r), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1300); break;
    }
    case 'save-shade': { const r=state.result; state.saved={d:r.d,u:r.u,source:r.source,conf:r.conf}; persist(); toast('Shade saved on this phone'); refresh(); break; }
    case 'forget': state.saved=null; persist(); toast('Saved shade deleted'); refresh(); break;
  }
});
tabbar.addEventListener('click', e=>{
  const b = e.target.closest('button'); if (!b) return;
  if (TABS.includes(b.dataset.tab)) reset(b.dataset.tab); else toast(({shop:'Shop',discover:'Discover',account:'Account'})[b.dataset.tab]+" isn't part of this lab");
});

/* =========================================================
   Story (desktop column and mobile sheet)
   ========================================================= */
function storyHTML(){
  return `
  <h1 class="story-title">Shade finder</h1>
  <p class="story-by">A lab by <a href="https://tedthie.cc" data-magnetic>Ted Thie</a></p>
  <p class="lede">An online beauty store for Kenya, prototyped around one question: can a phone photo get a woman with deep skin to the right foundation shade, across five brands, before she pays?</p>
  <div class="band" style="background-image:url(${IMG['photo-hero'] || IMG.hero})" role="img" aria-label="Five unbranded foundation bottles with swatches"></div>
  <p class="band-cap">Concept project, not affiliated with any of the brands shown. Product images are AI-generated demo shots of unbranded bottles, not the brands' packaging. Swatches and the sample cheek are rendered in code. No real people.</p>
  <section>
    <h2>Try it</h2>
    <p>Stand by a window, hold a sheet of white paper next to your face and take a selfie. No camera handy? Use the sample photo, a close-up under warm indoor light. Set its skin tone with the slider, then watch the paper correct the light.</p>
    <p>You can also answer four questions, or start from a shade you already wear. All three land on the same results.</p>
  </section>
  <section>
    <h2>How the camera check works</h2>
    <ol>
      <li>You tap the middle of your cheek. The lab averages that spot and drops highlights and shadows.</li>
      <li>You tap the white paper. Paper should be neutral, so any colour it shows is the light. That gets divided out of your skin reading, along with exposure.</li>
      <li>The corrected colour becomes a position on one shared scale: depth from 4 to 10, and an undertone of red, neutral, golden or olive.</li>
      <li>Every brand's shades sit on the same scale, so the nearest shade in each line is your match. Brands' own codes are shown, but never compared directly.</li>
    </ol>
  </section>
  <section>
    <h2>What's real and what isn't</h2>
    <p>Everything runs on your phone. The photo is never uploaded, and nothing is stored except a saved shade, if you choose to keep one.</p>
    <p>Shade codes are real. Their positions on the scale, the swatch colours and the prices are estimates for this lab. The live version maps each shade from swatches tested on real skin.</p>
  </section>
  <section>
    <h2>The real test</h2>
    <p>In moderated sessions in Nairobi, the camera result comes from a shade expert looking at the photo instead of this algorithm. Each pick is scored against a makeup artist's in-person match on Fenty, Black Opal and Maybelline. The camera passes if it lands within one shade for at least 8 of 10 women.</p>
  </section>
  <section>
    <h2>Five lines in the lab</h2>
    <div class="lines">${LINES.map(l=>`<div><b>${l.brand}</b><span>${l.short}, ${l.shades.length} shades</span></div>`).join('')}</div>
  </section>`;
}
document.getElementById('story').innerHTML = storyHTML();
const openAbout = () => openSheet(`<div class="story-in">${storyHTML()}</div><div style="margin-top:24px"><button class="btn ink block" data-act="close-sheet">Back to the lab</button></div>`);

/* =========================================================
   Cursor and magnetic link (fine pointers, motion allowed)
   ========================================================= */
(function(){
  const cur = document.getElementById('cursor');
  if (!matchMedia('(hover:hover) and (pointer:fine) and (min-width:901px)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let mx=-100,my=-100,cx=-100,cy=-100;
  addEventListener('mousemove', e=>{ mx=e.clientX; my=e.clientY; cur.classList.toggle('big', !!e.target.closest('button,a,[role="button"],canvas')); });
  (function loop(){ cx+=(mx-cx)*.2; cy+=(my-cy)*.2; cur.style.transform=`translate(${cx}px,${cy}px) translate(-50%,-50%)`; requestAnimationFrame(loop); })();
  document.querySelectorAll('[data-magnetic]').forEach(el=>{
    el.style.display='inline-block'; el.style.transition='transform .35s cubic-bezier(.2,.75,.1,1)';
    el.addEventListener('mousemove', e=>{ const r=el.getBoundingClientRect(); el.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.3}px,${(e.clientY-r.top-r.height/2)*.4}px)`; });
    el.addEventListener('mouseleave', ()=>{ el.style.transform=''; });
  });
})();

/* Fit the phone to the window on desktop */
const deviceEl = document.querySelector('.device'), wrapEl = document.querySelector('.device-wrap');
const conceptH = () => { const bar = document.querySelector('.concept'); return bar ? bar.offsetHeight : 0; };
function fitDevice(){
  document.documentElement.style.setProperty('--bar-h', conceptH()+'px');
  if (innerWidth <= 900){ deviceEl.style.transform=''; wrapEl.style.width=''; wrapEl.style.height=''; return; }
  const k = Math.min(1, (innerHeight-48-conceptH())/866);
  deviceEl.style.transform = `scale(${k})`; wrapEl.style.width = 412*k+'px'; wrapEl.style.height = 866*k+'px';
}
addEventListener('resize', fitDevice); fitDevice();
reset('home');

/* Photo slots: on tedthie.cc, put photos next to this page as photos/hero.jpg, photos/fenty.jpg,
   photos/mac.jpg, photos/blackopal.jpg, photos/maybelline.jpg, photos/loreal.jpg (jpg or webp).
   Any that load replace the rendered images; the rest keep their rendered fallback. */
(function loadPhotos(){
  if (location.protocol === 'file:' || IMG['photo-hero']) return;   // photos already built in
  ['hero','fenty','mac','blackopal','maybelline','loreal'].forEach(id => {
    ['jpg','webp'].reduce((p, ext) => p.catch(() => new Promise((ok, no) => {
      const img = new Image(); img.onload = () => ok(img.src); img.onerror = no; img.src = `photos/${id}.${ext}`;
    })), Promise.reject()).then(src => { IMG['photo-'+id] = src; refresh(); }).catch(()=>{});
  });
})();

/* Concept bar: "Reset demo" clears the bag and saved shade on this device and starts again. */
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('[data-reset]')) return;
  try { localStorage.removeItem('shadeLab.v2'); } catch (err) {}
  location.reload();
});
