// What keeps the phone cool on the story page (the island, the chapters, the duels): the same pictures, drawn less
// often and a piece at a time.
//
//   const { coolPage } = require('./long-way-home-cool');
//   coolPage(swap)     // after every other change; swap(from, to, what) replaces text that is in the page exactly once
//
// The page is one big drawing (SVG, no canvas). A phone can't redraw one star of it: when more than a few things in a
// drawing change, it paints the whole of that drawing again. So what it costs is how often anything at all changes, times
// how much there is in the drawing it changes in. This file works on both:
//
// 1. Layers. The board was one drawing. It is four, one on top of the other: the sky and the sea, the land, what stands on
//    it, and what is in the air (rain, fireflies, lights). The land never moves, so it is painted once; the pals breathe
//    without the ground under them being painted again; and rain falls in a drawing with nothing in it but rain. A duel is
//    three: its backdrop, the turning ring, the two who stand in it. Under the title and under a duel the board isn't drawn
//    at all: it used to be, every time, behind something you can't see through.
// 2. The land is a picture that slides. On every step of a walk, and for as long as a finger drags the view, the whole board
//    was painted again, sixty times a second, and most of that was the land (the grass, the lanes, the shore). Now the land
//    is painted once, all of it, and only put in another place. (Not while it is being zoomed, or zoomed in past its own
//    size: then it is painted as it was, for the part that shows, so that it is always sharp.)
// 3. One beat. Everything that moves for ever is moved together, on a beat. The beat slows down by itself: see MOODS. On a
//    beat only what has really changed since the last one is touched, and only what is on the screen.
// 4. Small things: a pal that strolls where nobody sees it is simply there, the arrow that says "go on" doesn't beat while
//    it is hidden, words come two letters at a time at the same speed, and with the sound off nothing keeps the phone's
//    sound running.
//
// What happens once (walks, hops, blows, cut-ins) is as smooth as it was. Nothing is drawn differently. tests/
// long-way-home-cool.test.cjs holds all of this.

/**
 * How fast the beat is. `after`: how long nobody has touched the page (ms). `beat`: from one beat to the next (ms).
 * `far`: the sky, the sea and the air go along on every so many beats. `title`: the same for the title screen's lights.
 * When the last one is over the page stands still, like a picture, until somebody touches it. (117 ms is one step of the
 * pals' bobbing, the quickest thing on the island: on that beat it takes every step, and everything slower does, too.)
 */
const MOODS = [
  { after: 0, beat: 67, far: 6, title: 2 }, // somebody is playing: 15 times a second, as it always was
  { after: 6000, beat: 117, far: 4, title: 2 }, // looking, reading
  { after: 45000, beat: 233, far: 2, title: 1 }, // the phone is lying there
];
const STILL_AFTER = 180000;
/** Rain is fast, and has a beat of its own. */
const RAIN = 33;
/** A pal's stroll is drawn this often (ms from one frame to the next); so many of them are left out in each mood. */
const STROLL = 30, STROLLS = [1, 2, 4];

// ---------------------------------------------------------------- the beat
/** Runs at the top of the page, before the game. (It is given its numbers below, and is plain enough for an old phone.) */
function beatClock(MOODS, STILL_AFTER, RAIN) {
  if (!document.getAnimations || typeof WeakMap !== 'function' || !window.performance) return;
  let held = new WeakMap(), kinds = {}, list = [], off = false, beats = 0, asked = 0, timer = 0, rain = 0, eye = null;
  // stale: something was drawn, so who moves has to be asked again. moved: the view went somewhere, so who can be seen has.
  let stale = true, moved = true, touched = performance.now();
  let $ = function (id) { return document.getElementById(id); };

  /**
   * When does a kind of movement look different? Its keyframes, as [from, to, steps]: 1 step for a stretch in which
   * nothing changes, and 0 for one that is smooth (different on every beat).
   */
  function study(a) {
    let f = a.effect.getKeyframes(), parts = [], skip = { offset: 1, computedOffset: 1, easing: 1, composite: 1 };
    for (let i = 0; i + 1 < f.length; i++) {
      let u = f[i], v = f[i + 1], same = true, m = /^steps\((\d+)/.exec(u.easing);
      for (let p in u) if (!skip[p] && u[p] !== v[p]) same = false;
      for (let q in v) if (!skip[q] && !(q in u)) same = false;
      // (a browser that won't say where its keyframes are: taken to be smooth, so that it does move)
      if (!(u.computedOffset >= 0 && v.computedOffset > u.computedOffset)) return [[0, 1, 0]];
      parts.push([u.computedOffset, v.computedOffset, same ? 1 : m ? +m[1] : 0]);
    }
    return parts.length ? parts : [[0, 1, 0]];
  }
  /** Which picture of its movement something shows at a time (ms since it began). The same number: the same picture. */
  function picture(h, t) {
    let run = (t - h.delay) / h.ms;
    if (run < 0) return -1;
    let u = run - Math.floor(run), base = 0;
    if (h.back && Math.floor(run) % 2) u = 1 - u;
    for (let i = 0; i < h.parts.length; i++) {
      let p = h.parts[i];
      if (u < p[1] || i === h.parts.length - 1) return p[2] ? base + Math.min(p[2] - 1, Math.floor((u - p[0]) / (p[1] - p[0]) * p[2])) : base + u;
      base += p[2] || 1;
    }
    return 0;
  }
  /** Everything that moves for ever, held still from the moment it is first seen here. */
  function ask(now) {
    let all = document.getAnimations(), next = [];
    for (let i = 0; i < all.length; i++) {
      let a = all[i], h = held.get(a);
      if (!h) {
        let e = a.effect, c = e && e.getComputedTiming ? e.getComputedTiming() : null, el = e && e.target;
        if (!c || !el || c.iterations !== Infinity || !(c.duration > 0) || a.playState !== 'running' || a.currentTime == null) continue;
        let cls = (el.getAttribute && el.getAttribute('class')) || '', key = cls + '|' + a.animationName + '|' + c.duration;
        h = { a: a, el: el, cls: ' ' + cls + ' ', t: +a.currentTime, at: now, ms: +c.duration, delay: +c.delay || 0, back: /alternate/.test(c.direction), parts: kinds[key] || (kinds[key] = study(a)), on: false, was: null };
        h.fast = h.cls.indexOf(' fall ') >= 0;
        a.pause();
        held.set(a, h);
      }
      next.push(h);
    }
    list = next;
    asked = now;
  }
  /** Who can be seen: what is on the screen, and not behind the title, a duel or the options. */
  function look() {
    let stage = $('stageWrap'), ts = $('ts'), du = $('duel'), sheet = document.documentElement.classList.contains('lwhOpts') ? $('lwhSheet') : null;
    let front = ts && !ts.classList.contains('off') ? ts : du && du.classList.contains('on') ? du : null;
    let W = window.innerWidth, H = window.innerHeight, s = stage ? stage.getBoundingClientRect() : null, page = { left: 0, top: 0, right: W, bottom: H };
    for (let i = 0; i < list.length; i++) {
      let h = list[i], el = h.el, inside = !!(s && stage.contains(el)), on = true;
      if (sheet ? !sheet.contains(el) : inside && front && !front.contains(el)) on = false;
      else {
        let b = inside ? s : page, r = el.getBoundingClientRect();
        on = r.right > b.left - 12 && r.left < b.right + 12 && r.bottom > b.top - 12 && r.top < b.bottom + 12;
      }
      // (0: on every beat, and a duel's ring with them: it turns evenly. 1: the title's lights. 2: the sky, the sea and the
      // air, and what twinkles or ripples anywhere)
      h.group = / (tw|rip|cloud) /.test(h.cls) || (el.closest && el.closest('.lwhlay') && !el.closest('#duRing')) ? 2 : front === ts && inside ? 1 : 0;
      if (on && !h.on) h.was = null;
      h.on = on;
    }
  }
  function mood(now) {
    let idle = window.__lwhBusy && window.__lwhBusy() ? 0 : now - touched;
    if (idle >= STILL_AFTER) return -1;
    for (let i = MOODS.length - 1; i > 0; i--) if (idle >= MOODS[i].after) return i;
    return 0;
  }
  function move(h, now) {
    let t = h.t + (now - h.at), p = picture(h, t);
    if (p === h.was) return;
    h.was = p;
    h.a.currentTime = t;
  }
  function giveUp() {
    // anything unexpected: hand every animation back to the browser and stop
    off = true;
    try { document.getAnimations().forEach(function (a) { if (held.get(a)) a.play(); }); } catch {}
  }
  function beat() {
    timer = 0;
    if (off) return;
    try {
      let now = performance.now(), k = mood(now), m = MOODS[k], any = false, wet = false;
      if (!eye) watch();
      if (stale || !eye || now - asked > 2500) { stale = false; moved = true; ask(now); }
      if (moved) { moved = false; look(); }
      for (let i = 0; i < list.length; i++) {
        let h = list[i];
        if (!h.on) continue;
        any = true;
        if (h.fast) wet = true;
        else if (m && beats % (h.group === 2 ? m.far : h.group ? m.title : 1) === 0) move(h, now);
      }
      beats++;
      if (wet && m && !rain) rain = setTimeout(drops, RAIN);
      // nothing to move, or nobody there: nothing is left running (see `wake`)
      if (m && (any || !eye)) timer = setTimeout(beat, m.beat);
    } catch { giveUp(); }
  }
  function drops() {
    rain = 0;
    if (off) return;
    try {
      let now = performance.now(), wet = false;
      for (let i = 0; i < list.length; i++) if (list[i].on && list[i].fast) { wet = true; move(list[i], now); }
      if (wet && mood(now) >= 0) rain = setTimeout(drops, RAIN);
    } catch { giveUp(); }
  }
  function wake() { if (!timer && !off) timer = setTimeout(beat, 0); }
  /** Something was drawn, or taken away. (Words being written are not: there is nothing in them that moves.) */
  function watch() {
    if (!document.body || typeof MutationObserver !== 'function') return;
    eye = new MutationObserver(function (all) {
      for (let i = 0; i < all.length; i++) {
        let id = all[i].target.id;
        if (id === 'say' || id === 'ref' || id === 'obj') continue;
        stale = true;
        wake();
        return;
      }
    });
    eye.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-state'] });
    eye.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }
  function touch() { touched = performance.now(); wake(); }
  ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel'].forEach(function (k) { window.addEventListener(k, touch, { capture: true, passive: true }); });
  function shift() { moved = true; wake(); }
  window.addEventListener('resize', shift);
  window.addEventListener('scroll', shift, { capture: true, passive: true });
  document.addEventListener('visibilitychange', touch);
  // (the page wakes up when the app says so: whoever comes back to it has as good as touched it)
  let pause = window.__lwhPause;
  if (pause) window.__lwhPause = function (p) { pause(p); if (!p) touch(); };
  // for the game: the view has moved; and how the page feels (0, 1, 2, or -1 when it stands still)
  window.__lwhMoved = shift;
  window.__lwhMood = function () { return mood(performance.now()); };
  timer = setTimeout(beat, MOODS[0].beat);
}

/** The loop clock as the build script writes it. The beat takes its place. (Word for word, so that a change to it is noticed.) */
const OLD_CLOCK = [
  '(function(){',
  "if(!document.getAnimations||typeof WeakMap!=='function'||!window.performance)return;",
  'var held=new WeakMap(),off=false,rain=false,gap=67;',
  'function run(rainOnly){',
  'var now=performance.now();',
  'try{',
  'var list=document.getAnimations();rain=false;',
  'for(var i=0;i<list.length;i++){',
  'var a=list[i],h=held.get(a);',
  'if(!h){',
  'if(rainOnly)continue;',
  'var e=a.effect;',
  "if(!e||!e.getComputedTiming||e.getComputedTiming().iterations!==Infinity||a.playState!=='running'||a.currentTime==null)continue;",
  "var el=e.target,c=el&&el.getAttribute?el.getAttribute('class')||'':'';",
  'h={t:+a.currentTime,at:now,fast:/(^| )fall( |$)/.test(c)};',
  'a.pause();held.set(a,h);',
  '}',
  'if(h.fast)rain=true;',
  'if(h.fast||!rainOnly)a.currentTime=h.t+(now-h.at);',
  '}',
  '}catch(err){',
  '// anything unexpected: hand every animation back to the browser and stop',
  'off=true;try{document.getAnimations().forEach(function(a){if(held.get(a))a.play()})}catch(e2){}',
  '}',
  'if(rain&&!rainOnly&&!off)setTimeout(function(){if(!off)run(true)},gap/2);',
  '}',
  'setInterval(function(){if(!off)run(false)},gap);',
  '})();',
].join('\n');

// ---------------------------------------------------------------- the layers, and the small things
/** Runs inside the game's own script, just before the game begins, where $, N, LAND, render's helpers and SND are. */
const runtime = String.raw`
/* ---- keeping the phone cool (made by scripts/long-way-home-cool.js) ---- */
/* Something is going on: the page keeps its full pace. */
window.__lwhBusy=()=>!!(busy||cutOn||DU&&DU.busy);
/* One drawing becomes several, each with a picture of its own on the phone, so that a change in one isn't a change in all.
   The parts keep their names (#sky, #sea, #atmo, #duBg), so the game draws into them as it always did. Where this can't
   be done the board stays one drawing, and everything works the same. */
(function(){if(!window.SVGSVGElement||!document.createElementNS)return;
const NS='http://www.w3.org/2000/svg',mk=(tag,id)=>{const e=document.createElementNS(NS,tag);if(id)e.id=id;return e};
const board=$('board'),cam=$('cam'),duel=$('duSvg'),follow=[];
const layer=(id,like)=>{const s=mk('svg',id);s.setAttribute('class','lwhlay');s.setAttribute('viewBox',like.getAttribute('viewBox'));s.setAttribute('aria-hidden','true');like.parentNode.insertBefore(s,like);follow.push([like,s]);return s};
/* the parts that go along with the view */
const cams=[mk('g','camFar'),mk('g','camLand')];
const far=layer('lwhFar',board),land=layer('lwhLand',board),near=layer('lwhNear',board);
far.appendChild($('sky'));cams[0].appendChild($('sea'));far.appendChild(cams[0]);land.appendChild(cams[1]);near.appendChild($('atmo'));
const go=(g,t)=>{if(t)g.setAttribute('transform',t);else g.removeAttribute('transform')};
/* The land as a picture. PIC: where its top left corner is on the board, and how many pixels go to a board unit (null: it is
   being painted as it goes, for the part that shows). ZED: the zoom it was last seen at. */
let PIC=null,ZED=0,SOON=0;
const view=()=>/scale\((\S+)\) translate\((\S+) (\S+)\)/.exec(cam.getAttribute('transform')||'');
const slide=m=>{const dot=window.devicePixelRatio||1,put=v=>Math.round(v*dot)/dot,up=+board.getAttribute('viewBox').split(' ')[1];
land.style.transform='translate3d('+put(((PIC.x+ +m[2])*m[1]+180)*PIC.k)+'px,'+put(((PIC.y+ +m[3])*m[1]+150-up)*PIC.k)+'px,0)'};
const paint=()=>{if(PIC){PIC=null;land.style.transform=land.style.width=land.style.height='';land.setAttribute('viewBox',board.getAttribute('viewBox'))}go(cams[1],cam.getAttribute('transform'))};
/* (a moment after the last zoom: painting all of it takes a moment, too) */
const soon=()=>{clearTimeout(SOON);SOON=setTimeout(()=>{const l=cams[1].firstElementChild,m=view();if(PIC||N<=7||!l||!m||m[1]>1)return;const b=l.getBBox(),k=$('stageWrap').clientWidth/360;if(!b.width||!k)return;
PIC={x:Math.floor(b.x)-8,y:Math.floor(b.y)-8,k};const w=Math.ceil(b.width)+18,h=Math.ceil(b.height)+18;
land.setAttribute('viewBox',PIC.x+' '+PIC.y+' '+w+' '+h);land.style.width=w*m[1]*k+'px';land.style.height=h*m[1]*k+'px';go(cams[1],'');slide(m)},300)};
window.addEventListener('resize',()=>{if(PIC){paint();soon()}});
/* (told at the end of the same turn, before anything is drawn: the layers never part) */
const same=()=>{const m=view();go(cams[0],cam.getAttribute('transform'));
if(PIC&&N>7&&m&&m[1]==ZED)slide(m);else{paint();if(N>7&&m&&m[1]!=ZED){ZED=m[1];soon()}}window.__lwhMoved&&window.__lwhMoved()};
new MutationObserver(same).observe(cam,{attributes:true,attributeFilter:['transform']});same();
const size=()=>follow.forEach(([a,b])=>{if(b==land&&PIC){const m=view();m&&slide(m);return}const v=a.getAttribute('viewBox');if(b.getAttribute('viewBox')!=v)b.setAttribute('viewBox',v)});
const sized=new MutationObserver(size);[board,duel].forEach(s=>sized.observe(s,{attributes:true,attributeFilter:['viewBox']}));
/* nothing in the air: no layer for it */
const air=()=>{near.style.display=$('atmo').firstElementChild?'':'none'};new MutationObserver(air).observe($('atmo'),{childList:true});air();
/* The land of the big island goes into its layer, and is drawn again only when it looks different. What moves on it (the boat
   by the jetty, the fireflies) would have it painted again each time: that goes along with what stands on it, under all of it. */
const show=isleShow,alive=mk('g','landAlive');alive.style.pointerEvents='none';land.style.display='none';
isleShow=function(ground,rest){const box=cams[1];if(N<=7){if(box.firstElementChild){box.innerHTML='';land.style.display='none';paint()}return show(ground,rest)}
const l=box.firstElementChild,w=$('world');if(l&&l.dataset.k==LAND.k)while(l.nextSibling)l.nextSibling.remove();
else{box.innerHTML='<g id="land" data-k="'+LAND.k+'">'+LAND.s+'</g>';alive.innerHTML='';Array.from(box.firstElementChild.children).forEach(e=>{if(e.getAttribute('class')||e.querySelector('[class]'))alive.appendChild(e)})}
land.style.display='';w.innerHTML=rest;w.insertBefore(alive,w.firstChild);if(!PIC)soon()};
/* a duel: the backdrop under everything, then the ring and what is drawn over it, then the two of them */
const back=layer('duBack',duel),ring=layer('duRing',duel);back.appendChild($('duBg'));
const draw=duBg;duBg=function(){draw();const r=$('duBg').querySelector('.ring'),over=[];for(let e=r;e;e=e.nextSibling)over.push(e);ring.innerHTML='';over.forEach(e=>ring.appendChild(e))};
})();
/* A pal strolls. Where nobody can see it, it is simply there; and the longer nobody touches the page, the fewer strolls. */
let STROLLS=0;
function coolRest(){const m=window.__lwhMood?window.__lwhMood():0,every=m<0?0:${JSON.stringify(STROLLS)}[m];return!every||STROLLS++%every>0}
function coolStroll(el,from,to,done){const near=p=>Math.abs(p.x-CAM.x)*CAM.z<215&&Math.abs(p.y-16-CAM.y)*CAM.z<185+(window.__lwhE||0);
if(!near(from)&&!near(to)){el.setAttribute('transform','translate('+to.x+' '+to.y+')');done();return}
let last=0;const draw=el.setAttribute.bind(el),t0=performance.now();if(window.__FAST||RM||!window.requestAnimationFrame){tween(el,from,to,520,3,done);return}
const fr=now=>{const u=Math.max(0,Math.min(1,(now-t0)/520));if(u<1&&now-last<${STROLL}){requestAnimationFrame(fr);return}last=now;
draw('transform','translate('+(from.x+(to.x-from.x)*u).toFixed(2)+' '+(from.y+(to.y-from.y)*u-Math.sin(u*Math.PI)*3).toFixed(2)+')');if(u<1)requestAnimationFrame(fr);else done()};requestAnimationFrame(fr)}
/* The sound is off: once the music has faded the phone's sound is let go of. It is made again when it is turned on. */
function coolHush(){setTimeout(()=>{if(SND.on||!SND.ac)return;const a=SND.ac;SND.ac=SND.master=NBUF=null;try{a.close()}catch(e){}},2600)}
`;

const css = `<style>
/* ---- the board in layers (see scripts/long-way-home-cool.js) ---- */
#board{position:relative;z-index:2;will-change:transform}
#duSvg{will-change:transform}
.lwhlay{position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;will-change:transform}
#lwhFar{z-index:0}
#lwhLand{z-index:1}
#lwhNear{z-index:3}
/* behind the title and behind a duel there is nothing to see: the board isn't drawn (what it keeps for other drawings to
   borrow, its gradients and its pieces, stays as it is) */
.ts:not(.off)~#board,.duel.on~#board{visibility:hidden}
#board defs{visibility:visible}
.ts:not(.off)~.lwhlay,.duel.on~.lwhlay{display:none!important}
/* (the arrow that says "go on" is hidden then) */
.vn[data-state=typing] .next,.vn[data-state=idle] .next{animation:none}
</style>`;

/** The beat, as it goes into the page. */
const clock = `(${beatClock.toString().replace(/\/\*\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '').replace(/\n\s*/g, '\n').replace(/\n+/g, '\n')})(${JSON.stringify(MOODS)},${STILL_AFTER},${RAIN});`;

/** Puts all of it into the page. It goes after every other change. */
function coolPage(swap) {
  swap(OLD_CLOCK, clock, 'the loop clock');
  // (a sound that was let go of can't be put to sleep or woken)
  swap("try{if(s)c.suspend();else if(c.state!=='closed')c.resume()}catch(e){}", "try{if(c.state==='closed')return;if(s)c.suspend();else c.resume()}catch(e){}", 'sound that sleeps with the page');
  swap('</head>', `${css}\n</head>`, 'end of head (layers)');
  swap('syncSound();syncUnlockBtn();N=7;WORLD=', `${runtime}syncSound();syncUnlockBtn();N=7;WORLD=`, 'the start of the game');
  // ---- strolls
  swap("DECO.on||$('vn').dataset.state!='idle'||document.hidden)return;", "DECO.on||$('vn').dataset.state!='idle'||document.hidden||coolRest())return;", 'how often a pal strolls');
  swap('tween(el,from,to,520,3,()=>zsort(el,t.r+t.c))},1700)}', 'coolStroll(el,from,to,()=>zsort(el,t.r+t.c))},1700)}', 'a stroll');
  // ---- words
  swap(
    "TW.t=setInterval(()=>{i+=1;n++;el.textContent=text.slice(0,i);if(n%4==0&&text[i-1]!=' ')SFX.blip(TW.pitch);if(i>=text.length)finishType()},(DU||MODE=='finale')?24:18)}",
    "TW.t=setInterval(()=>{i+=2;n++;el.textContent=text.slice(0,i);if(n%2==0&&text[i-1]!=' ')SFX.blip(TW.pitch);if(i>=text.length)finishType()},(DU||MODE=='finale')?48:36)}",
    'words as they are written',
  );
  // ---- sound
  swap("$('tsGo').onclick=()=>{AC();", "$('tsGo').onclick=()=>{if(SND.on)AC();", 'sound at the start');
  swap("playMusic(SND.kind||'hub',SND.shift)}else stopMusic()};", "playMusic(SND.kind||'hub',SND.shift)}else{stopMusic();coolHush()}};", 'sound turned off');
}

module.exports = { coolPage, beatClock, runtime, css, MOODS, STILL_AFTER, RAIN, STROLL, STROLLS };
