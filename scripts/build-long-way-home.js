// Turns the game page from Claude Design (design/the-long-way-home.html) into the copy the app plays in a web view
// (src/lib/longWayHomeHtml.ts). Run it again whenever the design page changes:
//
//   node scripts/build-long-way-home.js
//
// The design page stays untouched. Everything the phone needs is added here: the font is packed in (no network
// needed), the layout fits a phone with a tab bar over it, the board takes finger drags, taps don't leave hover styles
// behind, saving goes to the app instead of the browser, the whole game can be paused from outside, the island is
// decorated with the Prayer Nook's own pieces, the page can be played full screen on its side, and the options (sound,
// journal, prayer pal, back to the island, reset) are in a sheet that opens from the bottom of the screen instead of
// in a row under the game. Every edit checks that the text it replaces is still there, so a changed design page fails
// loudly instead of quietly shipping a half-patched game.

/* global __dirname */
const fs = require('fs');
const path = require('path');
const { islandKit } = require('./long-way-home-island');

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

// ---------------------------------------------------------------- the island is decorated from the Prayer Nook
// The design page's Decorate tray says "pick something from your nook", but it had a catalogue of its own: other
// names, other drawings, and all of it free. Now the tray is the nook: the app's own drawings and names (see
// long-way-home-island.js), and a locked piece only when the player owns it. The island keeps its own outdoor pieces
// (trees, flower beds, the well...) for everybody. The chapters are not touched: they draw their scenery through the
// same lookup, so the nook's pieces are only looked up on the island itself (the one world whose sky is 'hub').
const catalogueText = html.slice(html.indexOf('const CAT={'), html.indexOf('const CAT_ORDER='));
const catalogue = [...catalogueText.matchAll(/([A-Za-z]+):\{n:'/g)].map(m => m[1]);
const listed = /const CAT_ORDER=(\[[^\]]*\]);/.exec(html);
const started = /const DEFAULT_ISLAND=(\{[^}]*\});/.exec(html);
if (!catalogue.length || !listed || !started) throw new Error('build-long-way-home: the island catalogue changed in the design page');
const island = islandKit({
  catalogue,
  order: JSON.parse(listed[1].replace(/'/g, '"')),
  start: JSON.parse(started[1].replace(/'/g, '"')),
});
// (Two worlds have that sky: the island, and the empty meadow behind the title screen, which has no scenery at all.)
if (
  html.split("sky:'hub'").length !== 3 ||
  html.split("WORLD={sky:'hub',ground:'grass',decor:Object.entries(SAVE.island)").length !== 2 ||
  html.split("WORLD={sky:'hub',ground:'grass',decor:[],").length !== 2
) {
  throw new Error("build-long-way-home: the island is told apart by its sky ('hub'), and another world has that sky now");
}
// the nook's drawings go in here, each one the first time it is needed
swap(
  'aria-label="Isometric island game board">\n<defs>',
  'aria-label="Isometric island game board">\n<defs>\n<g id="nkdefs"></g>',
  'board defs',
);
swap(
  'const decArt=a=>(CAT[a]&&CAT[a].art)||ART[a];\nconst isFlat=a=>FLAT.has(a)||!!(CAT[a]&&CAT[a].flat);',
  "const decArt=a=>WORLD&&WORLD.sky=='hub'?isleArt(a):(CAT[a]&&CAT[a].art)||ART[a];\n" +
    "const isFlat=a=>WORLD&&WORLD.sky=='hub'?!!(ISLE[a]&&ISLE[a].flat):FLAT.has(a)||!!(CAT[a]&&CAT[a].flat);" +
    island.script,
  'decoration lookup',
);
// an island from before this (or a new one, which starts from the design page's list) is turned into the new pieces
swap(
  'N=HN;if(!SAVE.island)SAVE.island=Object.assign({},DEFAULT_ISLAND);',
  'N=HN;if(!SAVE.island){SAVE.island=Object.assign({},DEFAULT_ISLAND);SAVE.nk=0}isleMigrate();',
  'island start',
);
swap('.filter(d=>decArt(d.a)&&d.r<N&&d.c<N)', '.filter(d=>isleArt(d.a)&&d.r<N&&d.c<N)', 'island pieces');
swap(
  'CAT_ORDER.forEach(id=>mk(id,CAT[id].n,`<svg viewBox="-24 -46 48 54">${CAT[id].art(0,0)}</svg>`));',
  'isleTray(mk);',
  'tray pieces',
);
// Picking a piece used to draw the whole tray again, which sent a long tray back to its start. Now only the
// highlight moves.
swap(
  "b.onclick=()=>{DECO.sel=id;SFX.select();decoTray();say('Decorate',id=='remove'?'Tap a decoration to put it back in your nook.':`Tap any open tile to place: ${CAT[id].n.toLowerCase()}.`)};",
  "b.onclick=()=>{DECO.sel=id;SFX.select();a.querySelectorAll('.deco.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');say('Decorate',id=='remove'?'Tap a decoration to put it away.':`Tap any open tile to place: ${ISLE[id].n}.`)};",
  'tray pick',
);

// ---------------------------------------------------------------- options live in a sheet, not under the game
// The sheet itself is built at the end of the page (see `tail`). Two things in the game have to know about it.
// The game writes its journal and its pal chooser into the card under the board and scrolls the page down to it;
// both open in the sheet now, so the page must stay where it is. And the sheet asks whether "Back to island" has
// anywhere to go back from, and what the prayer pal is called.
swap(
  "$('palDone').onclick=()=>{c.style.display='none';scrollTo({top:0,behavior:'smooth'})};c.scrollIntoView({behavior:'smooth',block:'start'})}",
  "$('palDone').onclick=()=>{c.style.display='none';window.__lwhOpts||scrollTo({top:0,behavior:'smooth'})};window.__lwhOpts||c.scrollIntoView({behavior:'smooth',block:'start'})}",
  'pal chooser scrolling',
);
swap(
  "$('jClose').onclick=()=>{c.style.display='none';c.className='card';scrollTo({top:0,behavior:'smooth'})};c.scrollIntoView({behavior:'smooth',block:'start'})}",
  "$('jClose').onclick=()=>{c.style.display='none';c.className='card';window.__lwhOpts||scrollTo({top:0,behavior:'smooth'})};window.__lwhOpts||c.scrollIntoView({behavior:'smooth',block:'start'})}",
  'journal scrolling',
);
swap(
  "$('tHub').onclick=()=>{if(MODE=='hub'&&!DU&&!cutOn)return;leaveToIsland()};",
  "$('tHub').onclick=()=>{if(MODE=='hub'&&!DU&&!cutOn)return;leaveToIsland()};window.__lwhAtHome=()=>MODE=='hub'&&!DU&&!cutOn;window.__lwhPalName=()=>palName();",
  'back to island',
);
// Choosing a pal from the title screen ("Prayer pal: Pip") started the game: the title screen went away without
// Begin ever being pressed, because the game counts as "on the island" from the moment the page opens. Now the title
// screen stays, with the new pal's name on its button.
swap(
  "if(MODE=='hub'&&WORLD&&WORLD.npcs){enterHub()}else render();if(!$('ts').classList.contains('off'))showTitle()});",
  "if(!$('ts').classList.contains('off'))showTitle();else if(MODE=='hub'&&WORLD&&WORLD.npcs){enterHub()}else render()});",
  'pal chosen on the title screen',
);
if (!html.includes('<div class="tools">') || !html.includes('<p class="note">') || !html.includes('<div class="card" id="card"></div>')) {
  throw new Error('build-long-way-home: the options row, the small print or the card changed in the design page (the options sheet is made of them)');
}

// ---------------------------------------------------------------- the app's side of the page
// Runs before the game's own script. "__LWH_BOOT__" is replaced by the screen with { save, bottom, dev, nook, off, full }:
// the save, the room to leave for the tab bar, whether testers' tools show, the locked nook pieces the player owns
// (['*'] for all of them), the nook pieces that aren't out yet, and whether this screen can turn the page on its side.
//   __lwhStore        the save (see above)
//   __lwhPost(msg)    a message to the app: save, tap (a tick under the thumb), ready, error, full (asks the app to
//                     go into or out of full screen)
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
/* The page ends above the options strip, which sits on top of the tab bar (see "options" below). --lwh-bottom is
   the room the bar needs: what the app asks for, or the phone's own measure of the bar (the bottom safe area) when
   that is bigger, so a taller bar on another phone is still cleared. 52px is the strip and a little air. */
main{padding-top:10px;padding-bottom:calc(52px + var(--lwh-bottom,0px))}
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
/* ---- the decorate tray ---- */
/* It holds the whole nook now, so it is two rows that slide sideways, with Remove and Done always first. The nook's
   pieces have longer names than the old ones, and there are two groups (your nook, the island). */
.acts.tray{display:grid;grid-auto-flow:column;grid-template-rows:repeat(2,88px);grid-auto-columns:max-content;gap:6px;overflow-x:auto;padding:4px 2px 8px}
.deco{width:72px;height:88px;line-height:1.08;text-align:center;overflow:hidden}
.deco svg{flex:none}
.deco.tool{order:-1}
.deco.long{font-size:9.5px}
.deco.xl{font-size:9px}
.deco.xl svg{height:40px}
.decosec{grid-row:1/span 2;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;transform:rotate(180deg);padding:0 1px;font:600 11px/1 'Playfair Display',serif;letter-spacing:.05em;color:var(--sub);white-space:nowrap}
/* ---- options: a strip and a sheet of their own ---- */
/* Sound, the journal, the prayer pal, the way back to the island and Reset used to be a row of buttons under the
   game, with a paragraph of small print under that. They are in a sheet now, which opens from a strip that stays at
   the bottom of the screen (it reaches down behind the tab bar): nothing of theirs is left under the game, and the
   game window doesn't move when they're used. The end of the page builds both and puts the game's own buttons, its
   small print, its journal and its pal chooser into the sheet. */
.lwhdock{position:fixed;z-index:20;left:0;right:0;bottom:0;box-sizing:border-box;height:calc(40px + var(--lwh-bottom,0px));margin:0;padding:0 14px var(--lwh-bottom,0px);display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-top:1px solid var(--line);border-radius:0;background:#0f1730;color:#cfdcf5;font:600 13px/1 'Playfair Display',serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.lwhdock svg{display:block;flex:none}
.lwhdock:active{background:#16234a}
.lwhshade{position:fixed;z-index:29;left:0;top:0;right:0;bottom:0;display:none;background:rgba(4,7,18,.66);touch-action:none}
.lwhsheet{position:fixed;z-index:30;left:0;right:0;bottom:0;box-sizing:border-box;display:none;flex-direction:column;max-width:560px;max-height:calc(100vh - 16px);margin:0 auto;padding:0 0 calc(var(--lwh-bottom,0px) + 10px);background:#101a36;border:1px solid var(--line2);border-bottom:0;border-radius:18px 18px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.5)}
html.lwhOpts .lwhshade{display:block}
/* while the sheet is up the page behind it stays where it is */
html.lwhOpts{overflow:hidden}
html.lwhOpts .lwhsheet{display:flex;animation:lwhUp .2s ease-out}
@keyframes lwhUp{from{transform:translateY(28px);opacity:0}to{transform:none;opacity:1}}
.lwhsheet .hd{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 12px 8px 18px;touch-action:none}
.lwhsheet .hd b{font:600 19px/1.2 'Playfair Display',serif;color:var(--ink)}
.lwhsheet .hd button{flex:none;min-width:76px;min-height:38px;padding:4px 14px;border-radius:10px;border:1px solid var(--line2);background:var(--on);color:var(--ink);font:600 14px/1 'Playfair Display',serif;cursor:pointer}
.lwhsheet .hd button:active{transform:scale(.97)}
.lwhsheet .bd{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:2px 14px 4px}
.lwhsheet .hint{margin:0 4px 8px;font-size:13.5px;line-height:1.4;color:var(--lamp)}
.lwhsheet .hint:empty{display:none}
.lwhsheet .tools{flex-direction:column;flex-wrap:nowrap;gap:8px;margin:0}
.lwhsheet .tools .btn{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;box-sizing:border-box;width:100%;min-height:50px;padding:8px 16px;border:2px solid var(--line2);border-radius:12px;background:var(--navy);color:var(--ink);font-size:16px;text-align:left}
.lwhsheet #tSound{order:1}
.lwhsheet #tPal{order:2}
.lwhsheet #tJournal{order:3}
.lwhsheet #tHub{order:4}
.lwhsheet #tUnlock{order:5}
.lwhsheet #tReset{order:6;border-color:#5a3044;color:#f1c7cd}
.lwhsheet #tReset[data-arm]{background:#5a1f2e;border-color:#c25a70;color:#fff}
/* these two open something; the pal's row says who walks with you now */
.lwhsheet #tPal::after,.lwhsheet #tJournal::after{content:'';flex:none;width:9px;height:9px;margin-right:4px;border-top:2px solid #9fb6e0;border-right:2px solid #9fb6e0;transform:rotate(45deg)}
.lwhsheet #tPal .val{margin-left:auto;color:#9fb6e0;font-weight:500;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lwhsheet .note{margin:12px 4px 4px;font-size:12.5px;line-height:1.45}
/* the journal or the pal chooser is showing: it has the sheet to itself */
.lwhsheet.pan .tools,.lwhsheet.pan .note,.lwhsheet.pan .hint{display:none}
.lwhsheet .card{margin:0;padding:2px 2px 10px;border:0;border-radius:0;background:none}
/* ---- full screen, on its side ---- */
/* The app turns the page a quarter turn and hides its tab bar (see __lwhFull at the end of the page). The board
   stays put on the left at the full height of the screen. Beside it, under a strip that keeps the title and the way
   back out always in reach, go the words, the buttons and the decorate tray, which scroll when there are many, and
   under those the options strip.
   --lwh-l and --lwh-r are what the notch and the home bar take of the two short ends; --lwh-sw is how wide the board
   is (as tall as the screen allows, leaving 340px for the words) and --lwh-st how far down it starts. The page's
   script sets those two in whole pixels: whatever is pinned to the screen has to start on a whole pixel, or the phone
   spreads every dot of it over two and it looks out of focus. For the same reason nothing pinned is moved or tilted
   with a transform here. */
main{position:relative}
main>h1{max-width:calc(100% - 52px)}
.lwhfs{position:absolute;top:8px;right:14px;z-index:9;width:40px;height:40px;display:grid;place-items:center;padding:0;border-radius:10px;border:2px solid var(--frame);background:rgba(19,32,63,.85);color:#fff;cursor:pointer}
.lwhfs svg{display:block}
.lwhfs:active{transform:scale(.97)}
html.lwhFull{--lwh-sw:min(calc(100vh * 1.2 - 14px),calc(100vw - var(--lwh-l,0px) - var(--lwh-r,0px) - 340px));--lwh-col:calc(var(--lwh-l,0px) + var(--lwh-sw) + 18px)}
html.lwhFull main{max-width:none;margin:0;min-height:100vh;padding:54px calc(var(--lwh-r,0px) + 10px) 52px var(--lwh-col)}
html.lwhFull main::before{content:'';position:fixed;z-index:8;top:0;right:0;left:calc(var(--lwh-col) - 8px);height:50px;background:var(--bg)}
html.lwhFull main>h1{position:fixed;z-index:9;top:11px;left:var(--lwh-col);max-width:calc(100vw - var(--lwh-col) - var(--lwh-r,0px) - 66px);margin:0;font-size:16px;padding:3px 12px 3px 8px;border-left-width:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:none}
html.lwhFull .lwhfs{position:fixed;top:5px;right:calc(var(--lwh-r,0px) + 10px)}
html.lwhFull .stage{position:fixed;left:calc(var(--lwh-l,0px) + 8px);top:var(--lwh-st,8px);width:var(--lwh-sw)}
html.lwhFull .track{padding:7px 10px;margin-bottom:8px}
html.lwhFull .vn{margin-top:0}
html.lwhFull .vn .body{min-height:104px;padding-top:18px;padding-right:12px;padding-bottom:14px}
html.lwhFull .vn:not(.nop) .body{padding-left:94px}
html.lwhFull .vn .por{left:10px;bottom:10px;width:74px;height:93px}
html.lwhFull .vn .say{font-size:15.5px;line-height:1.42;min-height:44px}
html.lwhFull .acts.cmd .btn,html.lwhFull .acts.pick .btn{min-height:46px;font-size:15px}
html.lwhFull .acts.tray{display:flex;flex-wrap:wrap;overflow:visible;padding:4px 0 8px}
html.lwhFull .acts.tray .deco{flex:1 1 68px;max-width:92px}
html.lwhFull .decosec{flex:0 0 100%;writing-mode:horizontal-tb;transform:none;justify-content:flex-start;padding:6px 2px 0}
/* decorating: the board, what the game just said about your last tap, and as much of the tray as fits */
html.lwhFull main:has(.acts.tray) .track{display:none}
html.lwhFull main:has(.acts.tray) .vn{position:sticky;top:62px;z-index:7;margin-top:8px}
html.lwhFull main:has(.acts.tray) .vn .body{min-height:0;padding-top:16px;padding-bottom:10px}
html.lwhFull main:has(.acts.tray) .vn .say{font-size:14px;min-height:0}
/* the options strip is the foot of the words' side; the sheet opens over that side and leaves the board in view */
html.lwhFull .lwhdock{left:calc(var(--lwh-col) - 8px);height:40px;padding:0 calc(var(--lwh-r,0px) + 10px) 0 10px;border-left:1px solid var(--line)}
html.lwhFull .lwhsheet{left:calc(var(--lwh-col) - 8px);max-width:none;max-height:100vh;margin:0;padding-bottom:10px;border-right:0;border-radius:16px 0 0 0}
html.lwhFull .lwhsheet .hd{padding-right:calc(var(--lwh-r,0px) + 12px)}
html.lwhFull .lwhsheet .bd{padding-right:calc(var(--lwh-r,0px) + 14px)}
html.lwhFull .lwhsheet .tools .btn{min-height:44px}
</style>`;
swap('</head>', `${css}\n</head>`, 'end of head');

// ---------------------------------------------------------------- after the game has started
const tail = `<script>
(function(){
var B=window.__LWH||{},post=window.__lwhPost||function(){};
document.documentElement.style.setProperty('--lwh-bottom','max(env(safe-area-inset-bottom,0px),'+(+B.bottom||0)+'px)');
if(!B.dev){var u=document.getElementById('tUnlock');if(u)u.style.display='none'}
document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest)return;var b=t.closest('button');if(b?!b.disabled:!!t.closest('#vn'))post({t:'tap'})},true);
var H=document.documentElement,main=document.querySelector('main');
// Options, in a sheet of their own. Sound, the journal, the prayer pal, the way back to the island and Reset were a
// row of buttons under the game, with a paragraph of small print under that. They're the game's own buttons still,
// so each does what it always did, but they're moved into a sheet that opens from a strip at the bottom of the
// screen. The journal and the pal chooser, which the game writes into its card under the board, open in the sheet
// too. So nothing of the options is under the game any more, and the game window stays put while they're used.
var dock=null;
try{(function(){
var tools=document.querySelector('.tools'),note=document.querySelector('.note'),card=document.getElementById('card');
if(!tools||!card||!main)return;
var mk=function(tag,cls,inner){var e=document.createElement(tag);if(cls)e.className=cls;if(inner)e.innerHTML=inner;return e};
var shade=mk('div','lwhshade'),sheet=mk('div','lwhsheet'),hd=mk('div','hd','<b>Options</b>'),shut=mk('button','','Done'),bd=mk('div','bd'),hint=mk('p','hint');
shut.type='button';hd.appendChild(shut);
sheet.id='lwhSheet';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Options');hint.setAttribute('aria-live','polite');
bd.appendChild(hint);bd.appendChild(tools);if(note)bd.appendChild(note);
sheet.appendChild(hd);sheet.appendChild(bd);
var d=mk('button','lwhdock','<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 6h6M15 6h2M3 14h2M11 14h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="6" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="14" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>Options</span>');
d.type='button';d.id='lwhDock';d.setAttribute('aria-haspopup','dialog');d.setAttribute('aria-expanded','false');
document.body.appendChild(d);document.body.appendChild(shade);document.body.appendChild(sheet);
// open: the sheet is up. panel: the journal or the pal chooser has it. viaList: that was opened from the list of
// options (so closing it goes back to the list) and not from somewhere in the game (the title screen's pal button).
var open=false,panel=false,viaList=false,hintT=0;
var tip=function(t){clearTimeout(hintT);hint.textContent=t||'';if(t)hintT=setTimeout(function(){hint.textContent=''},3200)};
// the pal's row: "Prayer pal" and the name of the one you have
var who=function(){var b=document.getElementById('tPal'),n='';try{n=String(window.__lwhPalName&&window.__lwhPalName()||'')}catch(e){}
if(!b)return;b.textContent='Prayer pal';if(n){var v=mk('span','val');v.textContent=n;b.appendChild(v)}};
var show=function(){open=true;H.classList.add('lwhOpts');d.setAttribute('aria-expanded','true');
// "Back to island" has nowhere to go back from while you're standing on the island
var hub=document.getElementById('tHub');if(hub)hub.style.display=window.__lwhAtHome&&window.__lwhAtHome()?'none':'';
who();bd.scrollTop=0};
var hide=function(){open=false;viaList=false;tip('');H.classList.remove('lwhOpts');d.setAttribute('aria-expanded','false')};
// What the game has just written in its card: its journal and its pal chooser belong in the sheet; anything else
// (the end of a chapter) is part of the game and stays under the board.
var menuCard=function(){return card.style.display=='block'&&(card.classList.contains('jr')||!!card.querySelector('.palgrid'))};
var sync=function(){
if(menuCard()){if(card.parentNode!==bd){viaList=open;bd.appendChild(card);if(!open)show();bd.scrollTop=0}}
else if(card.parentNode===bd){main.appendChild(card);if(!viaList)hide();viaList=false;who()}
panel=card.parentNode===bd;sheet.classList.toggle('pan',panel);shut.textContent=panel&&viaList?'Back':'Done'};
new MutationObserver(sync).observe(card,{attributes:true,attributeFilter:['style','class'],childList:true});
// (closed with the game's own button, so the game knows it's closed)
var shutCard=function(){var b=card.querySelector('#jClose,#palDone');if(b)b.click();else card.style.display='none';sync()};
d.onclick=function(){if(open)hide();else show()};
shut.onclick=function(){if(panel)shutCard();else hide()};
shade.onclick=function(){if(panel)shutCard();hide()};
// After the game's own handler has run: sound stays up to be seen changing, Reset stays for its second tap, the
// journal and the pal chooser take the sheet over (or can't open in the middle of a scene), the rest are done.
tools.addEventListener('click',function(e){var b=e.target&&e.target.closest?e.target.closest('button'):null;if(!b)return;
if(b.id=='tJournal'||b.id=='tPal'){sync();if(!panel)tip('That opens when this scene is over.')}
else if(b.id=='tReset'){if(!b.dataset.arm)hide()}
else if(b.id!='tSound')hide()});
// on the island, picking a pal closes the chooser by itself: say who walks with you now
bd.addEventListener('click',function(e){var b=e.target&&e.target.closest?e.target.closest('.palpick'):null;if(!b)return;
var name='';for(var i=0;i<b.childNodes.length;i++)if(b.childNodes[i].nodeType==3)name+=b.childNodes[i].nodeValue;
sync();if(open&&!panel&&name.trim())tip(name.trim()+' walks with you now.')});
dock=d;window.__lwhOpts=true;
})()}catch(e){post({t:'error',m:'options: '+String(e&&e.message||e)})}
// Keep the buttons in reach. When the choices, the commands or the hand of cards end up under the options strip, the
// page slides up just enough to show them, but never so far that the top of the board leaves the screen.
var pend=0;
function reveal(){pend=0;
var a=document.getElementById('acts'),s=document.getElementById('stageWrap');
if(!a||!s||!main||!a.firstElementChild)return;
// (full screen, decorating: the tray is a long list beside the board, and scrolling it is the player's business)
if(wide&&a.classList.contains('tray'))return;
// where the page's own room ends: the top of the options strip (without one, above the room left for the tab bar)
var floor=dock?dock.getBoundingClientRect().top:window.innerHeight-Math.max(0,(parseFloat(getComputedStyle(main).paddingBottom)||0)-52);
var over=a.getBoundingClientRect().bottom-(floor-8);
if(over<=1)return;
// (full screen: the board doesn't scroll with the page; there it's the top of the buttons that stays, under the strip)
var dy=Math.min(over,wide?a.getBoundingClientRect().top-58:s.getBoundingClientRect().top-6);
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
// Full screen, on its side. The button asks the app; the app turns the page, hides its tab bar and calls __lwhFull
// with how much the notch (l) and the home bar (r) take of the two short ends. The phone itself is never told to
// turn, so nothing else in the app can end up sideways. (No button where the screen can't do it: the web.)
var wide=false,fsb=null,L=0,R=0;
// Whole pixels (see the style sheet): how wide the pinned board is and how far down it starts, worked out here and
// rounded, again whenever the screen or the board changes size.
function fit(){if(!wide)return;
var vw=window.innerWidth,vh=window.innerHeight,st=document.getElementById('stageWrap');
H.style.setProperty('--lwh-sw',Math.max(120,Math.floor(Math.min(vh*1.2-14,vw-L-R-340)))+'px');
H.style.setProperty('--lwh-st',Math.max(0,Math.round((vh-(st?st.getBoundingClientRect().height:0))/2))+'px')}
window.addEventListener('resize',fit);
try{if(window.ResizeObserver)new ResizeObserver(fit).observe(document.getElementById('stageWrap'))}catch(e){}
var fsIcon=function(d){return '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
var fsOut=fsIcon('M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5'),fsIn=fsIcon('M8 3v5H3M17 8h-5V3M12 17v-5h5M3 12h5v5');
window.__lwhFull=function(on,l,r){
wide=!!on;L=Math.ceil(+l||0);R=Math.ceil(+r||0);
H.classList.toggle('lwhFull',wide);
H.style.setProperty('--lwh-l',L+'px');H.style.setProperty('--lwh-r',R+'px');
fit();
if(fsb){fsb.innerHTML=wide?fsIn:fsOut;fsb.setAttribute('aria-label',wide?'Leave full screen':'Play full screen, sideways')}
window.scrollTo(0,0);soon()};
if(B.full&&main){
fsb=document.createElement('button');fsb.type='button';fsb.id='lwhFs';fsb.className='lwhfs';
fsb.innerHTML=fsOut;fsb.setAttribute('aria-label','Play full screen, sideways');
fsb.onclick=function(){post({t:'full',on:!wide})};
main.insertBefore(fsb,main.firstChild)}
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

// ---------------------------------------------------------------- plain ASCII, to take half the memory
// The app holds this page as one string, and on the phone a string with even one character outside ASCII takes two
// bytes a character instead of one. So each of those few characters (dashes, curly quotes, an accent) is written as
// an escape that means the same thing where it stands: \uXXXX in script, \XXXX in a style sheet, &#N; in the page.
if (html.includes('String.raw')) throw new Error('build-long-way-home: the design page uses String.raw, where an escape is not the character it stands for');
const plain = {
  script: text => text.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')),
  style: text => text.replace(/[^\x00-\x7f]/gu, c => '\\' + c.codePointAt(0).toString(16) + ' '),
  page: text => text.replace(/[^\x00-\x7f]/gu, c => '&#' + c.codePointAt(0) + ';'),
};
html = html
  .split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/gi)
  .map(part => (/^<script\b/i.test(part) ? plain.script(part) : /^<style\b/i.test(part) ? plain.style(part) : plain.page(part)))
  .join('');
if (/[^\x00-\x7f]/.test(html)) throw new Error('build-long-way-home: a character outside ASCII is left in the page');

const out = `// Made by scripts/build-long-way-home.js from design/the-long-way-home.html. Don't edit this file: change the design
// page (or the script) and run \`node scripts/build-long-way-home.js\` again.
/* eslint-disable */

/** The companions the game can draw; the app's current one is used when the player hasn't picked. */
export const LONG_WAY_HOME_PALS: readonly string[] = ${JSON.stringify(palIds)};

/** Swapped for the boot settings ({ save, bottom, dev, nook, off, full }) when the screen opens. */
export const LONG_WAY_HOME_BOOT_MARK = '"__LWH_BOOT__"';

/** The whole page. It is plain ASCII on purpose (half the memory on the phone): what's swapped in should be too. */
export const LONG_WAY_HOME_HTML: string = ${JSON.stringify(html)};
`;
fs.writeFileSync(OUT, out);
console.log(
  `Wrote ${path.relative(root, OUT)} (${(out.length / 1024).toFixed(0)} KB), companions: ${palIds.join(', ')}; ` +
    `island: ${Object.keys(island.pieces).length} nook pieces and ${island.own.length} of its own (${(island.bytes / 1024).toFixed(0)} KB)`,
);
