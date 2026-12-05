// Turns the game page from Claude Design (design/the-long-way-home.html) into the copy the app plays in a web view
// (src/lib/longWayHomeHtml.ts). Run it again whenever the design page changes:
//
//   node scripts/build-long-way-home.js
//
// The design page stays untouched. Everything the phone needs is added here: the font is packed in (no network
// needed), the board takes finger drags, taps don't leave hover styles behind, and saving goes to the app instead of
// the browser. Every edit checks that the text it replaces is still there, so a changed design page fails loudly
// instead of quietly shipping a half-patched game.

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

// ---------------------------------------------------------------- a finger on the board moves the island, not the page
swap('style="display:block;touch-action:manipulation"', 'style="display:block;touch-action:none"', 'board touch-action');

// ---------------------------------------------------------------- wording that was only true in a browser
swap(
  'Prototype scaffold. Scripture is KJV.',
  'Scripture is KJV.',
  'prototype note',
);
swap(' Progress saves in this browser only.</p>', ' Your progress is saved as you go.</p>', 'browser-save note');

// ---------------------------------------------------------------- saving and sound belong to the app
// Also here: __lwhPause(true) stops everything (looping animations, the game's timers, the music) while the player is
// on another tab or the app is put away, so a game left open costs no battery.
// Runs before the game's own script. "__LWH_BOOT__" is replaced by the screen with { save, bottom, dev, close }.
const boot = `<script>
window.__LWH="__LWH_BOOT__";
(function(){
var B=window.__LWH;if(!B||typeof B!=='object')B=window.__LWH={};
var KEY='sc-longway-v1';
var post=function(m){try{var s=JSON.stringify(m);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else if(window.parent&&window.parent!==window)window.parent.postMessage(s,'*')}catch(e){}};
window.__lwhPost=post;
var mem={};if(typeof B.save==='string')mem[KEY]=B.save;
var has=function(k){return Object.prototype.hasOwnProperty.call(mem,k)};
var shim={
getItem:function(k){return has(k)?mem[k]:null},
setItem:function(k,v){mem[k]=String(v);if(k===KEY)post({t:'save',v:mem[k]})},
removeItem:function(k){delete mem[k];if(k===KEY)post({t:'save',v:null})},
clear:function(){mem={};post({t:'save',v:null})},
key:function(i){return Object.keys(mem)[i]||null}
};
Object.defineProperty(shim,'length',{get:function(){return Object.keys(mem).length}});
var ok=false;
try{Object.defineProperty(window,'localStorage',{configurable:true,value:shim});ok=window.localStorage===shim}catch(e){}
if(!ok){try{
var ls=window.localStorage;
if(typeof B.save==='string')ls.setItem(KEY,B.save);else ls.removeItem(KEY);
var set=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){set.call(this,k,v);if(k===KEY)post({t:'save',v:String(v)})};
}catch(e){}}
var ctxs=[];
['AudioContext','webkitAudioContext'].forEach(function(n){var C=window[n];if(!C)return;var W=function(o){var c=o?new C(o):new C();ctxs.push(c);return c};W.prototype=C.prototype;window[n]=W});
var paused=false;
var si=window.setInterval;
window.setInterval=function(f,ms){var a=Array.prototype.slice.call(arguments,2);return si(function(){if(!paused&&typeof f==='function')f.apply(window,a)},ms)};
try{var hd=Object.getOwnPropertyDescriptor(Document.prototype,'hidden');Object.defineProperty(document,'hidden',{configurable:true,get:function(){return paused||!!(hd&&hd.get&&hd.get.call(document))}})}catch(e){}
window.__lwhPause=function(p){paused=!!p;document.documentElement.classList.toggle('lwhPaused',paused);ctxs.forEach(function(c){try{if(paused)c.suspend();else c.resume()}catch(e){}})};
})();
</script>`;
swap('<title>The Long Way Home</title>', `<title>The Long Way Home</title>\n${boot}`, 'title tag');

// ---------------------------------------------------------------- touch manners
const css = `<style>
html,body{-webkit-text-size-adjust:100%;text-size-adjust:100%;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}
body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
main{position:relative;padding-bottom:calc(40px + var(--lwh-bottom,0px))}
main>h1{max-width:calc(100% - 52px)}
button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#lwhClose{position:absolute;top:16px;right:12px;width:40px;height:40px;border-radius:20px;border:1.5px solid rgba(159,182,224,.55);background:rgba(10,15,34,.78);display:grid;place-items:center;padding:0;cursor:pointer;z-index:8}
#lwhClose svg{width:16px;height:16px;display:block}
#lwhClose:active{transform:scale(.92)}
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
/* looked at from another tab or with the app put away, nothing moves */
html.lwhPaused *,html.lwhPaused *::before,html.lwhPaused *::after{animation-play-state:paused!important}
/* the board is its own layer, so its redraws never touch the rest of the page */
.stage{contain:layout paint;transform:translateZ(0)}
/* The island has ~160 looping animations over ~2000 shapes. Left smooth, the phone redraws the whole board 60 times a
   second, for good, and gets warm. Stepped, each one only changes a few times a second, which looks the same for slow
   glows, twinkles and breathing, and the board is redrawn a fraction as often. The twinkles step on a shared beat, so a
   hundred stars change in a few groups instead of one by one. */
.tw{animation-timing-function:steps(3)}
.glow{animation-timing-function:steps(8)}
.rip{animation-timing-function:steps(8)}
.hl{animation-timing-function:steps(5)}
.cloud{animation-timing-function:steps(120)}
.rays{animation-timing-function:steps(220)}
.swirl{animation-timing-function:steps(72)}
.ring ellipse{animation-timing-function:steps(84)}
.idle{animation-timing-function:steps(6)}
.bob{animation-timing-function:steps(3)}
.hover{animation-timing-function:steps(8)}
.mark{animation-timing-function:steps(4)}
.flame{animation-timing-function:steps(4)}
.vn .next{animation-timing-function:steps(3)}
.btn:not(:disabled):active,.card2:not(:disabled):active,.palpick:active,.stagebtns button:active{transform:scale(.97)}
</style>`;
swap('</head>', `${css}\n</head>`, 'end of head');

// ---------------------------------------------------------------- the way out, a tick under the thumb, tester tools
const tail = `<script>
(function(){
var B=window.__LWH||{},post=window.__lwhPost||function(){};
document.documentElement.style.setProperty('--lwh-bottom',(+B.bottom||0)+'px');
if(B.close){
var x=document.createElement('button');x.id='lwhClose';x.setAttribute('aria-label','Close the game');
x.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 2.5l11 11M13.5 2.5l-11 11" stroke="#cfdcf5" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
x.onclick=function(e){e.stopPropagation();post({t:'close'})};
document.querySelector('main').appendChild(x);
}
if(!B.dev){var u=document.getElementById('tUnlock');if(u)u.style.display='none'}
document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest||t.closest('#lwhClose'))return;var b=t.closest('button');if(b?!b.disabled:!!t.closest('#vn'))post({t:'tap'})},true);
})();
</script>`;
swap('</script>\n</body>', `</script>\n${tail}\n</body>`, 'end of body');

// ---------------------------------------------------------------- which companions the game knows
const pals = /const PAL_ORDER=(\[[^\]]*\]);/.exec(html);
if (!pals) throw new Error('build-long-way-home: PAL_ORDER not found in the design page');
const palIds = JSON.parse(pals[1].replace(/'/g, '"'));
if (!html.includes("const SKEY='sc-longway-v1';")) throw new Error('build-long-way-home: the save key changed in the design page');
if (html.split('"__LWH_BOOT__"').length !== 2) throw new Error('build-long-way-home: the boot marker must appear exactly once');

const out = `// Made by scripts/build-long-way-home.js from design/the-long-way-home.html. Don't edit this file: change the design
// page (or the script) and run \`node scripts/build-long-way-home.js\` again.
/* eslint-disable */

/** The companions the game can draw; the app's current one is used when the player hasn't picked. */
export const LONG_WAY_HOME_PALS: readonly string[] = ${JSON.stringify(palIds)};

/** Swapped for the boot settings ({ save, bottom, dev, close }) when the screen opens. */
export const LONG_WAY_HOME_BOOT_MARK = '"__LWH_BOOT__"';

export const LONG_WAY_HOME_HTML: string = ${JSON.stringify(html)};
`;
fs.writeFileSync(OUT, out);
console.log(`Wrote ${path.relative(root, OUT)} (${(out.length / 1024).toFixed(0)} KB), companions: ${palIds.join(', ')}`);
