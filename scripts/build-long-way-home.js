// Turns the game page from Claude Design (design/the-long-way-home.html) into the copy the app plays in a web view
// (src/lib/longWayHomeHtml.ts). Run it again whenever the design page changes:
//
//   node scripts/build-long-way-home.js
//
// The design page stays untouched. Everything the phone needs is added here: the font is packed in (no network
// needed), the layout fits a phone with a tab bar over it, the board takes finger drags, taps don't leave hover styles
// behind, saving goes to the app instead of the browser, and the whole game can be paused from outside. Every edit
// checks that the text it replaces is still there, so a changed design page fails loudly instead of quietly shipping a
// half-patched game.

/* global __dirname */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SRC = path.join(root, 'design', 'the-long-way-home.html');
const OUT = path.join(root, 'src', 'lib', 'longWayHomeHtml.ts');
const FONT_DIR = path.join(root, 'node_modules', '@expo-google-fonts', 'playfair-display');

let html = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');

/** Replaces text that must appear exactly once. */
function swap(from, to, what) {
  const count = html.split(from).length - 1;
  if (count !== 1) throw new Error(`build-long-way-home: expected "${what}" once in the design page, found it ${count} times`);
  html = html.split(from).join(to);
}

// ---------------------------------------------------------------- the page fits the phone and never zooms
swap(
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">',
  'viewport tag',
);

// ---------------------------------------------------------------- the font comes with the app
const face = (weight, dir, file) => {
  const data = fs.readFileSync(path.join(FONT_DIR, dir, file)).toString('base64');
  return `@font-face{font-family:'Playfair Display';font-style:normal;font-weight:${weight};font-display:block;src:url(data:font/ttf;base64,${data}) format('truetype')}`;
};
const fonts = [
  // The design page only loads 500-700, so its regular text draws in 500 too.
  face('400 500', '500Medium', 'PlayfairDisplay_500Medium.ttf'),
  face('600', '600SemiBold', 'PlayfairDisplay_600SemiBold.ttf'),
  face('700', '700Bold', 'PlayfairDisplay_700Bold.ttf'),
].join('\n');
swap(
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">',
  `<style>\n${fonts}\n</style>`,
  'Google Fonts links',
);
if (/https?:\/\/(?!www\.w3\.org)/.test(html)) throw new Error('build-long-way-home: the design page loads something from the network');

// ---------------------------------------------------------------- fingers on the board
// A tap with a finger always wobbles a few pixels. The game called any 6 board units of movement a drag and then
// ignored the tap; zoomed out that is about 2 pixels, so most taps on the island did nothing. Now a drag starts after
// 10 screen pixels of travel (5 for a mouse), only the first finger drags, and a touch the system takes over ends it.
swap(
  'if(Math.abs(dx)+Math.abs(dy)>6)DRAGGED=true;',
  "if(Math.hypot(e.clientX-DRAG.x,e.clientY-DRAG.y)>(e.pointerType==='mouse'?5:10))DRAGGED=true;",
  'drag threshold',
);
swap(
  "$('board').addEventListener('pointerdown',e=>{if(N<=7)return;",
  "$('board').addEventListener('pointerdown',e=>{if(N<=7||e.isPrimary===false)return;",
  'drag start',
);
swap(
  "window.addEventListener('pointermove',e=>{if(!DRAG)return;",
  "window.addEventListener('pointermove',e=>{if(!DRAG||e.isPrimary===false)return;",
  'drag move',
);
swap(
  "window.addEventListener('pointerup',()=>{DRAG=null;setTimeout(()=>DRAGGED=false,0)});",
  "window.addEventListener('pointerup',()=>{DRAG=null;setTimeout(()=>DRAGGED=false,0)});window.addEventListener('pointercancel',()=>{DRAG=null;DRAGGED=false});",
  'drag end',
);
// (Whether a swipe on the board moves the island or scrolls the page is decided below, by html.lwhPan.)
if (!html.includes('<g id="cam">') || !html.includes("el.removeAttribute('transform')")) {
  throw new Error('build-long-way-home: the board camera changed in the design page (html.lwhPan depends on it)');
}

// ---------------------------------------------------------------- wording that was only true in a browser
swap('Prototype scaffold. Scripture is KJV.', 'Scripture is KJV.', 'prototype note');
swap(' Progress saves in this browser only.</p>', ' Your progress is saved as you go.</p>', 'browser-save note');

// ---------------------------------------------------------------- saving goes to the app
// The game reads its save once and writes it at every checkpoint. Both now go through __lwhStore (set up below), which
// starts from the save the app hands in and posts every new one back. Browser storage isn't used at all: a page loaded
// from a string has no reliable storage of its own on a phone.
swap('localStorage.getItem(SKEY)', 'window.__lwhStore.getItem(SKEY)', 'save read');
swap('localStorage.setItem(SKEY,JSON.stringify(SAVE))', 'window.__lwhStore.setItem(SKEY,JSON.stringify(SAVE))', 'save write');
if (/localStorage|sessionStorage|indexedDB|document\.cookie/.test(html)) throw new Error('build-long-way-home: the design page keeps something in browser storage that the app would lose');
if (!html.includes("const SKEY='sc-longway-v1';")) throw new Error('build-long-way-home: the save key changed in the design page');

// ---------------------------------------------------------------- the app's side of the page
// Runs before the game's own script. "__LWH_BOOT__" is replaced by the screen with { save, bottom, dev }.
//   __lwhStore        the save (see above)
//   __lwhPost(msg)    a message to the app: save, tap (a tick under the thumb), ready, error
//   __lwhPause(bool)  stops everything while nobody is looking: looping animations, the game's timers, its music.
//                     A game left open on another tab, or with the app put away, costs no battery.
//
// The loop clock. The island has around 160 animations that loop for ever (glows, twinkles, ripples, breathing,
// wings). Each one on its own makes the phone draw a new frame 60 times a second for as long as the game is open,
// which is what warms a phone up. Here they are all held and moved forward together, LOOP_FPS times a second, so an
// island that's just sitting there is drawn 15 times a second instead of 60. Rain, which moves fast, gets twice that.
// Nothing that happens once is touched: walking, attacks, cut-ins and the typing of the words stay as smooth as ever.
// (Set LOOP_FPS to 0 to leave every animation to the browser.)
const LOOP_FPS = 15;
const loopClock = !LOOP_FPS ? '' : `(function(){
if(!document.getAnimations||typeof WeakMap!=='function'||!window.performance)return;
var held=new WeakMap(),off=false,rain=false,gap=${Math.round(1000 / LOOP_FPS)};
function run(rainOnly){
var now=performance.now();
try{
var list=document.getAnimations();rain=false;
for(var i=0;i<list.length;i++){
var a=list[i],h=held.get(a);
if(!h){
if(rainOnly)continue;
var e=a.effect;
if(!e||!e.getComputedTiming||e.getComputedTiming().iterations!==Infinity||a.playState!=='running'||a.currentTime==null)continue;
var el=e.target,c=el&&el.getAttribute?el.getAttribute('class')||'':'';
h={t:+a.currentTime,at:now,fast:/(^| )fall( |$)/.test(c)};
a.pause();held.set(a,h);
}
if(h.fast)rain=true;
if(h.fast||!rainOnly)a.currentTime=h.t+(now-h.at);
}
}catch(err){
// anything unexpected: hand every animation back to the browser and stop
off=true;try{document.getAnimations().forEach(function(a){if(held.get(a))a.play()})}catch(e2){}
}
if(rain&&!rainOnly&&!off)setTimeout(function(){if(!paused&&!off)run(true)},gap/2);
}
si(function(){if(!paused&&!off)run(false)},gap);
})();`;
const boot = `<script>
window.__LWH="__LWH_BOOT__";
(function(){
var B=window.__LWH;if(!B||typeof B!=='object')B=window.__LWH={};
var KEY='sc-longway-v1';
var post=function(m){try{var s=JSON.stringify(m);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else if(window.parent&&window.parent!==window)window.parent.postMessage(s,'*')}catch(e){}};
window.__lwhPost=post;
window.addEventListener('error',function(e){post({t:'error',m:String(e&&e.message||'error')+' @'+(e&&e.lineno||0)+':'+(e&&e.colno||0)})});
window.addEventListener('unhandledrejection',function(e){post({t:'error',m:'unhandled: '+String(e&&e.reason&&(e.reason.message||e.reason)||'')})});
var saved=typeof B.save==='string'?B.save:null;
window.__lwhStore={
getItem:function(k){return k===KEY?saved:null},
setItem:function(k,v){if(k!==KEY)return;saved=String(v);post({t:'save',v:saved})}
};
var ctxs=[];
['AudioContext','webkitAudioContext'].forEach(function(n){var C=window[n];if(!C)return;var W=function(o){var c=o?new C(o):new C();ctxs.push(c);return c};W.prototype=C.prototype;window[n]=W});
var paused=false;
var si=window.setInterval;
window.setInterval=function(f,ms){var a=Array.prototype.slice.call(arguments,2);return si(function(){if(!paused&&typeof f==='function')f.apply(window,a)},ms)};
try{var hd=Object.getOwnPropertyDescriptor(Document.prototype,'hidden');Object.defineProperty(document,'hidden',{configurable:true,get:function(){return paused||!!(hd&&hd.get&&hd.get.call(document))}})}catch(e){}
window.__lwhPause=function(p){paused=!!p;document.documentElement.classList.toggle('lwhPaused',paused);ctxs.forEach(function(c){try{if(paused)c.suspend();else if(c.state!=='closed')c.resume()}catch(e){}})};
${loopClock}
})();
</script>`;
swap('<title>The Long Way Home</title>', `<title>The Long Way Home</title>\n${boot}`, 'title tag');

// ---------------------------------------------------------------- phone layout, touch manners, battery
const css = `<style>
/* ---- a phone, held in one hand, with the app's tab bar over the bottom of the page ---- */
html,body{-webkit-text-size-adjust:100%;text-size-adjust:100%;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}
html{touch-action:manipulation}
body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
/* On the big island a swipe on the board moves the island. On the small chapter boards, which don't move, it scrolls
   the page like a swipe anywhere else. (lwhPan is set while the board has a camera, see the end of the page.) */
html.lwhPan #board{touch-action:none!important}
/* The page ends above the tab bar. --lwh-bottom is the room to leave: what the app asks for, or the phone's own
   measure of the bar (the bottom safe area) when that is bigger, so a taller bar on another phone is still cleared. */
main{padding-top:10px;padding-bottom:calc(40px + var(--lwh-bottom,0px))}
/* The banner is smaller and its tagline goes (the title screen says both), so the board, the words and the buttons
   all fit above the tab bar without scrolling on most phones. */
main>h1{font-size:22px;padding:4px 14px 4px 10px;border-left-width:5px;margin-bottom:10px}
main>.sub{display:none}
/* The title screen is laid out for a wide board. On a phone-width board its words were taller than the board and got
   cut off at the top, so they're set tighter here. */
@media (max-width:480px){
.ts .in{padding:26px 14px 14px}
.ts .k{font-size:12px}
.ts .t{font-size:min(8.2vw,34px);margin:8px 0 4px}
.ts .s{font-size:13.5px;line-height:1.35;margin:0 0 10px}
.ts .go{min-height:46px}
.ts .pal2{margin-top:8px;min-height:38px;font-size:14px}
.ts .tap{margin-top:6px;font-size:12px;line-height:1.3}
}
@media (max-width:345px){.ts .t{font-size:7.4vw}.ts .tap{display:none}}
/* Five cards and Pass always fit across, so nothing has to be scrolled sideways to be played. */
.acts.hand{gap:4px}
.acts.hand .card2{flex:1 1 0;min-width:48px}
.acts.hand .passbtn{flex:0 0 40px;padding:0}
/* big enough for a thumb */
.stagebtns button{min-width:40px;height:40px}
.duLeave{min-height:36px;padding:6px 16px;font-size:13px}
.btn.small{min-height:40px}
/* a finger has no hover: without this the last thing tapped stays lit or lifted */
@media (hover:none){
.acts.cmd .btn:not(:disabled):hover::before,.acts.pick .btn:hover::before{opacity:0}
.acts.cmd .btn:focus-visible::before,.acts.pick .btn:focus-visible::before{opacity:1}
.acts.cmd .btn:not(:disabled):hover,.acts.pick .btn:hover{border-color:var(--line2);border-left-color:var(--ui);background:var(--navy)}
.acts.pick .btn.ghost:hover{border-left-color:#4a4458}
.duLeave:hover{background:rgba(10,15,34,.78)}
.card2:not(:disabled):hover{transform:none;box-shadow:0 3px 0 rgba(0,0,0,.35)}
.card2.gold:not(:disabled):hover{box-shadow:0 0 0 2px #ffe08a,0 0 18px rgba(255,224,138,.6)}
}
/* ...but a press should still be felt */
.btn:not(:disabled):active,.card2:not(:disabled):active,.palpick:active,.stagebtns button:active,.deco:active,.passbtn:active{transform:scale(.97)}
/* ---- battery ---- */
/* looked at from another tab or with the app put away, nothing moves */
html.lwhPaused *,html.lwhPaused *::before,html.lwhPaused *::after{animation-play-state:paused!important}
/* The island has ~160 looping animations over ~2000 shapes. Left smooth, the phone redraws the board 60 times a second
   for as long as the game is open, and gets warm. Stepped, each one only changes a few times a second, and a shape is
   only redrawn when it changes. The steps are small enough (half a pixel, a few percent of brightness) to read as the
   same slow glow, twinkle and breathing. Quick one-off moves (walking, attacks, cut-ins) are left smooth. */
.tw{animation-timing-function:steps(3)}
.glow{animation-timing-function:steps(12)}
.rip{animation-timing-function:steps(10)}
.hl{animation-timing-function:steps(8)}
.cloud{animation-timing-function:steps(120)}
.rays{animation-timing-function:steps(480)}
.swirl{animation-timing-function:steps(120)}
.ring ellipse{animation-timing-function:steps(140)}
.idle{animation-timing-function:steps(6)}
.bob{animation-timing-function:steps(3)}
.hover{animation-timing-function:steps(8)}
.mark{animation-timing-function:steps(6)}
.flame{animation-timing-function:steps(4)}
.vn .next{animation-timing-function:steps(3)}
</style>`;
swap('</head>', `${css}\n</head>`, 'end of head');

// ---------------------------------------------------------------- after the game has started
const tail = `<script>
(function(){
var B=window.__LWH||{},post=window.__lwhPost||function(){};
document.documentElement.style.setProperty('--lwh-bottom','max(env(safe-area-inset-bottom,0px),'+(+B.bottom||0)+'px)');
if(!B.dev){var u=document.getElementById('tUnlock');if(u)u.style.display='none'}
document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest)return;var b=t.closest('button');if(b?!b.disabled:!!t.closest('#vn'))post({t:'tap'})},true);
// Keep the buttons in reach. When the choices, the commands or the hand of cards end up under the tab bar, the page
// slides up just enough to show them, but never so far that the top of the board leaves the screen.
var pend=0,main=document.querySelector('main');
function reveal(){pend=0;
var a=document.getElementById('acts'),s=document.getElementById('stageWrap');
if(!a||!s||!main||!a.firstElementChild)return;
// the room left for the bar is main's bottom padding less its own 40px
var bar=Math.max(0,(parseFloat(getComputedStyle(main).paddingBottom)||0)-40);
var over=a.getBoundingClientRect().bottom-(window.innerHeight-bar-8);
if(over<=1)return;
var dy=Math.min(over,s.getBoundingClientRect().top-6);
if(dy>1)window.scrollBy({top:dy,behavior:'smooth'})}
function soon(){if(!pend)pend=setTimeout(reveal,180)}
try{
var acts=document.getElementById('acts'),vn=document.getElementById('vn');
new MutationObserver(soon).observe(acts,{childList:true});
if(window.ResizeObserver){var ro=new ResizeObserver(soon);ro.observe(acts);ro.observe(vn)}
}catch(e){}
// The big island has a camera (a transform on #cam); the small boards don't.
try{
var cam=document.getElementById('cam');
var pan=function(){document.documentElement.classList.toggle('lwhPan',cam.hasAttribute('transform'))};
new MutationObserver(pan).observe(cam,{attributes:true,attributeFilter:['transform']});pan();
}catch(e){}
// ok: the game got as far as drawing its title screen. If it didn't, the app says so instead of showing a blank page.
var ts=document.getElementById('ts');
post({t:'ready',ok:!!(ts&&ts.firstElementChild)});
})();
</script>`;
swap('</script>\n</body>', `</script>\n${tail}\n</body>`, 'end of body');

// ---------------------------------------------------------------- which companions the game knows
const pals = /const PAL_ORDER=(\[[^\]]*\]);/.exec(html);
if (!pals) throw new Error('build-long-way-home: PAL_ORDER not found in the design page');
const palIds = JSON.parse(pals[1].replace(/'/g, '"'));
if (html.split('"__LWH_BOOT__"').length !== 2) throw new Error('build-long-way-home: the boot marker must appear exactly once');

const out = `// Made by scripts/build-long-way-home.js from design/the-long-way-home.html. Don't edit this file: change the design
// page (or the script) and run \`node scripts/build-long-way-home.js\` again.
/* eslint-disable */

/** The companions the game can draw; the app's current one is used when the player hasn't picked. */
export const LONG_WAY_HOME_PALS: readonly string[] = ${JSON.stringify(palIds)};

/** Swapped for the boot settings ({ save, bottom, dev }) when the screen opens. */
export const LONG_WAY_HOME_BOOT_MARK = '"__LWH_BOOT__"';

export const LONG_WAY_HOME_HTML: string = ${JSON.stringify(html)};
`;
fs.writeFileSync(OUT, out);
console.log(`Wrote ${path.relative(root, OUT)} (${(out.length / 1024).toFixed(0)} KB), companions: ${palIds.join(', ')}`);
