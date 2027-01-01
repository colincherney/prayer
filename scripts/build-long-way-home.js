// Turns the game page from Claude Design (design/the-long-way-home.html) into the copy the app plays in a web view
// (src/lib/longWayHomeHtml.ts). Run it again whenever the design page changes:
//
//   node scripts/build-long-way-home.js
//
// The design page stays untouched. Everything the phone needs is added here: the font is packed in (no network
// needed), the layout fits a phone with a tab bar over it, the board takes finger drags, taps don't leave hover styles
// behind, saving goes to the app instead of the browser, the whole game can be paused from outside, the island is
// decorated with the Prayer Nook's own pieces and has a side for the games (src/games), the page can be played full
// screen on its side, and the options (sound, journal, prayer pal, back to the island, reset) are in a sheet that
// opens from the bottom of the screen instead of in a row under the game. Every edit checks that the text it replaces
// is still there, so a changed design page fails loudly instead of quietly shipping a half-patched game.
//
// tests/games-island.test.cjs checks that the page in src/lib is what this makes now: run it again after changing
// src/games/list.ts or src/games/art.json too.

/* global __dirname */
const fs = require('fs');
const Module = require('module');
const path = require('path');
nookWithoutThePhone();
const { islandKit } = require('./long-way-home-island');
const { islandColours } = require('./long-way-home-colours');
const { bigIsland, islandGames } = require('./long-way-home-games');
const { islandScenery } = require('./long-way-home-scenery');
const { coolPage } = require('./long-way-home-cool');

const root = path.join(__dirname, '..');
const SRC = path.join(root, 'design', 'the-long-way-home.html');
const OUT = path.join(root, 'src', 'lib', 'longWayHomeHtml.ts');
const FONT_DIR = path.join(root, 'node_modules', '@expo-google-fonts', 'playfair-display');

let html = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');

/**
 * The nook's drawing code, which nook-island-art.js runs, takes a few things from react-native since 2026-12-30
 * (LayeredSvg.tsx, and the look at whether the app is put away in anim.ts). None of it is used for a still picture,
 * but that script has no stand-in for it and stops there. So it is given one as it is loaded. (Once its STAND_INS list
 * has a line for 'react-native', this does nothing and can go.)
 */
function nookWithoutThePhone() {
  const file = path.join(__dirname, 'nook-island-art.js');
  const code = fs.readFileSync(file, 'utf8');
  const list = /const STAND_INS = \{\r?\n/;
  if (require.cache[file] || /^\s*'react-native':/m.test(code)) return;
  if (!list.test(code)) throw new Error('build-long-way-home: the list of stand-ins is gone from nook-island-art.js');
  const phone = "  'react-native': { __esModule: true, AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) }, Platform: { OS: 'ios', select: o => o.ios }, StyleSheet: { create: s => s }, View: 'g' },\n";
  const mod = new Module(file, module);
  mod.filename = file;
  mod.paths = module.paths;
  require.cache[file] = mod;
  mod._compile(code.replace(list, m => m + phone), file);
  mod.loaded = true;
}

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
  "$('board').addEventListener('pointerdown',e=>{if((N<=7&&!window.__lwhE)||e.isPrimary===false)return;",
  'drag start',
);
swap(
  "window.addEventListener('pointermove',e=>{if(!DRAG)return;",
  "window.addEventListener('pointermove',e=>{if(!DRAG||e.isPrimary===false)return;",
  'drag move',
);
// Full screen on an upright phone turns the page a quarter turn inside itself (see "full screen" in the style sheet),
// so a finger moving down the glass is moving along the page: the drag is turned to match, and the board is measured
// along the side that is its width on the page.
swap(
  "const r=$('board').getBoundingClientRect(),k=360/r.width/CAM.z,dx=(e.clientX-DRAG.x)*k,dy=(e.clientY-DRAG.y)*k;",
  "const r=$('board').getBoundingClientRect(),T=window.__lwhTurn,k=360/(T?r.height:r.width)/CAM.z,dx=(T?e.clientY-DRAG.y:e.clientX-DRAG.x)*k,dy=(T?DRAG.x-e.clientX:e.clientY-DRAG.y)*k;",
  'drag direction',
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
// The testers' switch ("Tester: unlock all portals") is kept in the save. Where the testers' tools don't show, its
// button is hidden, so a save that had it switched on could never be switched back: there it counts as off, and the
// next save writes it off.
swap(
  'if(v)SAVE=Object.assign(SAVE,v)}catch(e){}',
  'if(v)SAVE=Object.assign(SAVE,v)}catch(e){}if(!(window.__LWH&&window.__LWH.dev))SAVE.unlockAll=false;',
  'save read (testers\' switch)',
);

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
// (the island is bigger than the design page's, and the new land is planted: see long-way-home-games.js)
const start = bigIsland(JSON.parse(started[1].replace(/'/g, '"')));
const island = islandKit({ catalogue, order: JSON.parse(listed[1].replace(/'/g, '"')), start });
swap(started[0], `const DEFAULT_ISLAND=${JSON.stringify(start)};`, 'the island a new player is given');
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
// The island's colours (Meadow, Desert, Frost, Autumn, Blossom), picked at the head of the same tray.
islandColours(swap);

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
// ---------------------------------------------------------------- easy, normal, hard
// The duels had one tuning for everybody. Now the options sheet has a three-way switch, kept in the save (and through
// Reset). Normal is the game as designed. Easy gives the pal more hope, and the voices less to wear down and a softer
// hit; Hard is the other way. It is read when a duel is set up, so a change counts from the next duel (or the next
// "Rise again"). The last duel, against your own shadow, is not a fight and is left alone.
swap(
  'const persist=()=>{try{window.__lwhStore.setItem(SKEY,JSON.stringify(SAVE))}catch(e){}};',
  'const persist=()=>{try{window.__lwhStore.setItem(SKEY,JSON.stringify(SAVE))}catch(e){}};' +
    'const LWH_DIFF={easy:{hope:10,foe:.8,hit:-2},normal:{hope:0,foe:1,hit:0},hard:{hope:-6,foe:1.25,hit:2}};' +
    'const lwhDiff=()=>LWH_DIFF[SAVE.diff]||LWH_DIFF.normal;' +
    "window.__lwhDiff=v=>{if(v&&LWH_DIFF[v]&&v!=SAVE.diff){SAVE.diff=v;persist()}return LWH_DIFF[SAVE.diff]?SAVE.diff:'normal'};" +
    // Vibration, on unless it has been turned off in the options sheet (kept in the save, and through Reset)
    'window.__lwhFeel=v=>{if(v===true||v===false){SAVE.feel=v;persist()}return SAVE.feel!==false};',
  'saving (difficulty)',
);
swap('mx=40+2*Math.min(t,16)+(cfg.grace||0);', 'mx=40+2*Math.min(t,16)+(cfg.grace||0)+lwhDiff().hope;', "the pal's hope in a duel");
swap(
  'foe:{hp:cfg.hp,max:cfg.hp,pips:1}',
  "foe:(h=>({hp:h,max:h,pips:1}))(cfg.mode=='shadow'?cfg.hp:Math.max(1,Math.round(cfg.hp*lwhDiff().foe)))",
  "the voice's strength in a duel",
);
swap(
  'bonus:cfg.bonus!=null?cfg.bonus:Math.floor(t/6),',
  'bonus:(cfg.bonus!=null?cfg.bonus:Math.floor(t/6))+lwhDiff().hit,',
  'how hard the voice hits',
);
swap(
  '(now ${40+2*Math.min(cfg.tier||0,16)+(cfg.grace||0)+10})',
  '(now ${40+2*Math.min(cfg.tier||0,16)+(cfg.grace||0)+10+lwhDiff().hope})',
  'the hope "Let someone carry you" promises',
);
swap('sound:SND.on,pal:SAVE.pal}', 'sound:SND.on,pal:SAVE.pal,diff:SAVE.diff,feel:SAVE.feel}', 'what Reset keeps');
// ---------------------------------------------------------------- no interlude
// The design page has an interlude, "The Brothers" (after Dostoevsky), in a tavern that opens on the island after four
// portals. It is taken out of the game here: the tavern is not on the island, nothing points to it, the Magi doesn't
// send you there, and it isn't in the journal. Its text is still in the design page, with no way left to reach it.
// (A save that had finished it keeps that fact, unused, so nothing has to be changed in anybody's save.)
swap(",tavern:{r:TAVERN.r,c:TAVERN.c,kind:'tavern',name:'The Metropolis'}", '', 'the tavern on the island');
// (the marker over the gate, when all sixteen portals are done, used to wait behind the tavern's)
swap("if(tavernOpen()&&!SAVE.done.brothers)m.add('npc:tavern');else if(doneCount()==16", 'if(doneCount()==16', "the tavern's marker");
swap(
  "n<8?(SAVE.done.brothers?'You sat with the brothers. Good. Ivan is not wrong to weep; he is only wrong to weep alone.':'There is a lamp lit in the tavern now. Go and listen to the brothers. Listen especially to the one who is angry.'):n<16?",
  'n<16?',
  'what the Magi says about the tavern',
);
swap('CHAPTERS.concat([BROTHERS]).filter(c=>SAVE.done[c.id])', 'CHAPTERS.filter(c=>SAVE.done[c.id])', 'the interlude in the journal');
if (html.split('startChapter(-1,BROTHERS)').length !== 2) throw new Error('build-long-way-home: the interlude starts from somewhere new in the design page');
// ---------------------------------------------------------------- pinch to zoom
// The island could only be zoomed with the + and - buttons. Now two fingers on the board zoom it, between the same
// limits as the buttons, and what is under the fingers stays under them (so two fingers also slide the view). A tap
// can't come out of a pinch: the board ignores the fingers until they have all lifted. The small chapter boards have
// no camera and are not zoomed. (__lwhE is how much taller than usual the board is drawn: see full screen, below.)
swap(
  "$('zOut').onclick=()=>{CAM.z=Math.max(.42,CAM.z-.15);camApply()};",
  "$('zOut').onclick=()=>{CAM.z=Math.max(.42,CAM.z-.15);camApply()};\n" +
    [
      "(function(){const P=new Map(),bd=$('board');let PZ=null;",
      'const mid=()=>{const[a,b]=[...P.values()],r=bd.getBoundingClientRect(),T=window.__lwhTurn,u=360/((T?r.height:r.width)||360),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;',
      ' return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,sx:(T?my-r.top:mx-r.left)*u-180,sy:(T?r.right-mx:my-r.top)*u-(window.__lwhE||0)-150}};',
      "bd.addEventListener('pointerdown',e=>{if(e.pointerType=='mouse')return;if(e.isPrimary)P.clear();P.set(e.pointerId,{x:e.clientX,y:e.clientY});",
      ' if(P.size==2&&(N>7||window.__lwhE)){const m=mid();PZ={d:m.d,z:CAM.z,wx:CAM.x+m.sx/CAM.z,wy:CAM.y+m.sy/CAM.z};DRAG=null;DRAGGED=true;window.__lwhHeld=N>7}});',
      "window.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;if(!PZ||P.size<2)return;",
      ' const m=mid();const lo=N>7?.42:1,hi=N>7?1.4:1.8,z0=CAM.z;CAM.z=Math.max(lo,Math.min(hi,PZ.z*m.d/PZ.d));if(CAM.z!=z0&&(CAM.z==lo||CAM.z==hi))lwhHap("press");else if(Math.round(CAM.z*10)!=Math.round(z0*10))lwhHap("tick");camTo(PZ.wx-m.sx/CAM.z,PZ.wy-m.sy/CAM.z)});',
      'const up=e=>{if(!P.delete(e.pointerId))return;if(PZ){PZ=null;if(P.size)setTimeout(()=>{DRAGGED=true},0)}};',
      "window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);",
      // (for the end of the page: a chapter's board is put at this zoom, at the top of its picture)
      'window.__lwhZoom=z=>{if(N>7)return;CAM.z=z;CAM.x=180;CAM.y=-1e4;camApply()}})();',
    ].join('\n'),
  'zoom buttons (pinch)',
);
// In full screen the island's board is drawn taller than 300 units (see "a taller island" at the end of the page):
// the camera has to know, so the view still stops at the island's edges.
swap('hw=180/CAM.z,hh=150/CAM.z;', 'hw=180/CAM.z,hh=(150+(window.__lwhE||0))/CAM.z;', "the camera's reach");
// A chapter's little board had no camera at all: it was drawn once, to fit. In full screen, where the board is taller,
// it gets the island's camera: it starts zoomed in (__lwhZ, set at the end of the page) with the view following the
// pal, and it can be dragged and pinched like the island (never smaller than fitting). The view may run on past the
// foot of the board, into open water, so the board can sit high, clear of the words and the buttons that come up.
swap("if(N<=7){el.removeAttribute('transform');return}", "if(N<=7&&!window.__lwhE){el.removeAttribute('transform');return}", 'the camera on a small board');
swap('Bm=pos(N-1,N-1).y+H+D+20,', 'Bm=pos(N-1,N-1).y+H+D+20+(N<=7?2*(window.__lwhE||0):0),', "the camera's floor");
swap("function startChapter(i,obj){MODE='chapter';N=7;", "function startChapter(i,obj){MODE='chapter';N=7;window.__lwhHeld=false;CAM.z=window.__lwhE?window.__lwhZ||1:1;CAM.x=180;CAM.y=-1e4;", 'a chapter starts zoomed');
// ---------------------------------------------------------------- the title screen has words under it
// Until Begin was pressed, the box under the board (where the story's words go) was an empty blue slab. It holds a
// verse now, set in the game's own scripture style, already written out (not typed, so nothing ticks or sounds before
// the player has touched anything).
swap(
  "$('tsPal').onclick=openPalPicker;say('','','');",
  "$('tsPal').onclick=openPalPicker;say('Scripture','Fear thou not; for I am with thee: be not dismayed; for I am thy God.','Isaiah 41:10');finishType();",
  'the words under the title screen',
);
if (!html.includes('function finishType(')) throw new Error('build-long-way-home: finishType is gone from the design page (the title screen verse uses it)');
// ---------------------------------------------------------------- party mode
// The rooms where friends play together (src/app/games/party.tsx) are for everybody, and nobody found them: they were
// behind a button in one of the games. So the way in is on the page itself now. On the title screen it stands beside
// Begin; on the island it has half of the strip at the bottom (see the end of the page). In the middle of a chapter
// there is none, so that nobody walks out of a duel with a slip of the thumb. The app opens the rooms ({ t: 'party' })
// over this page, which waits as it was.
const PARTY_ICON =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3.5 20.5 8.2 8.4l7.4 7.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12.5 7.5c.2-2 1.4-3.6 3.5-4M16.5 11.5c2-.2 3.6-1.4 4-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="11" cy="3.4" r="1.4" fill="currentColor"/><circle cx="20.6" cy="13" r="1.4" fill="currentColor"/><circle cx="18" cy="6" r="1.4" fill="currentColor"/></svg>';
swap('<button class="go" id="tsGo">', '<div class="lwhways"><button class="go" id="tsGo">', 'the two ways in');
swap(
  "'Begin'}</button><button class=\"pal2\" id=\"tsPal\">",
  `'Begin'}</button><button class="go lwhpm" id="tsParty">${PARTY_ICON}Party mode</button></div><button class="pal2" id="tsPal">`,
  'party mode on the title screen',
);
swap("$('tsPal').onclick=openPalPicker;", "$('tsPal').onclick=openPalPicker;$('tsParty').onclick=()=>{window.__lwhPost&&window.__lwhPost({t:'party'})};", 'party mode on the title screen (pressed)');
// ---------------------------------------------------------------- music as loud as the app's
// The game's own music was far quieter than the music the rest of the app plays (the user, 2026-12-08): three times
// the level, as a first guess (not measured: tune this number by ear). Sound effects are left as they were.
swap(
  "bus.gain.linearRampToValueAtTime(kind=='boss'?.06:.05,a.currentTime+2.5)",
  "bus.gain.linearRampToValueAtTime(kind=='boss'?.18:.16,a.currentTime+2.5)",
  'the music level',
);
// ---------------------------------------------------------------- haptics
// The game is felt as well as heard. Its sounds are its moments, so each sound also tells the app (a "hap" message),
// which answers with a tap the hand can feel, whether or not the sound is on (unless Vibration is off in the options): a blow landing, a hurt, a guard going
// up, something picked up, a prayer, a win, every tile walked, every choice, the words as they are typed. So do the
// things that have no sound of their own: anything that shakes, a number flying off a hit, a card being cast, a tile
// tapped, the zoom as it is pinched. The small ones (ticks, steps, numbers, typing) give way to a big one that has
// just gone off, so a hit reads as one hit and not as a rattle, and typing ticks at most eight times a second.
swap(
  'noise(1.2,.05,3000,0,.5,8000)}};',
  'noise(1.2,.05,3000,0,.5,8000)}};\n' +
    [
      "const lwhHap=(()=>{const small={tick:70,step:70,num:70,type:125};let last=0;",
      " return k=>{try{if(window.__lwhFeel&&!window.__lwhFeel())return;const now=performance.now(),gap=small[k];if(gap&&now-last<gap)return;last=now;window.__lwhPost&&window.__lwhPost({t:'hap',k})}catch(e){}}})();",
      'window.__lwhHap=lwhHap;',
      "(function(){const K={hit:'hit',hurt:'hurt',flash:'big',guard:'guard',whoosh:'soft',open:'open',collect:'press',pray:'pray',chime:'success',victory:'win',step:'step',select:'tick',blip:'type'};",
      "Object.keys(K).forEach(n=>{const f=SFX[n];if(typeof f!='function')return;SFX[n]=function(){lwhHap(K[n]);return f.apply(this,arguments)}});",
      // the effects that have no sound of their own
      "try{const s0=shake;shake=function(){lwhHap('shake');return s0.apply(this,arguments)}}catch(e){}",
      "try{const n0=numFx;numFx=function(){lwhHap('num');return n0.apply(this,arguments)}}catch(e){}",
      "try{const c0=showCast;showCast=function(){lwhHap('cast');return c0.apply(this,arguments)}}catch(e){}",
      "try{const t0=tapFx;tapFx=function(){lwhHap('press');return t0.apply(this,arguments)}}catch(e){}})();",
    ].join('\n'),
  'the sound effects (haptics)',
);
if (['shake', 'numFx', 'showCast', 'tapFx'].some(name => !html.includes('function ' + name + '('))) {
  throw new Error('build-long-way-home: an effect the haptics hang on (shake, numFx, showCast, tapFx) is gone from the design page');
}
// ---------------------------------------------------------------- the Magi stands beside the gate, not in front of it
// He stood on the tile straight in front of the gate in the middle of the island (7,7 with the gate on 6,6), so on the
// board he was drawn over it. He's two tiles along now (7,9): still by the gate, with the gate in full view. (A piece
// somebody had already put on his new tile goes to his old one when their island is brought up to size: see isleGrow
// in long-way-home-games.js. So do these two tiles, on the bigger island.)
swap("elder:{r:7,c:7,kind:'elder',name:'The Magi'}", "elder:{r:7,c:9,kind:'elder',name:'The Magi'}", 'where the Magi stands');
swap("['7,7',TAVERN.r+','+TAVERN.c,", "['7,9',TAVERN.r+','+TAVERN.c,", "the Magi's tile is kept clear");
// ---------------------------------------------------------------- walking, tile to tile
// The pal crossed each tile as a move of its own: a hop, a stop, a hop. Every tile started from a standstill one frame
// late (so the pal sat still for a frame at each tile), each hop was a sharp little bounce five or six times a second,
// and the pal was taken out of the board and put back twice a tile, which starts its own breathing and blinking over
// again. All of that read as jitter. Now a whole path is one glide: it eases away from the first tile, keeps one even
// pace across the rest and eases onto the last, with a low, soft bob for each tile instead of a hop, and the pal is
// only moved in the board's drawing order when its place there really changes.
const WALK_MS = 210; // one tile at full pace (it was 175)
const WALK_BOB = 1.3; // how high the bob is, in board units (it was 2.6)
const walkStep =
  " const step=()=>{const[r,c]=path.shift(),from=pos(pet.r,pet.c),to=pos(r,c),el=$('petEnt');setPetFace((c-pet.c)-(r-pet.r)<0);SFX.step();\n";
swap(
  walkStep,
  [
    " const lwhEl=$('petEnt');",
    ' if(lwhEl&&!window.__FAST&&!RM){const n=path.length,pts=[pos(pet.r,pet.c)].concat(path.map(([r,c])=>pos(r,c))),k=Math.min(.3,.35/n),T=n*' + WALK_MS + '/(1-k),t0=performance.now();',
    '  const raf=window.requestAnimationFrame?f=>window.requestAnimationFrame(f):f=>setTimeout(()=>f(performance.now()),16);',
    '  const enter=j=>{const[r,c]=path[j];if(j>0){const[a,b]=path[j-1];pet={r:a,c:b}}setPetFace((c-pet.c)-(r-pet.r)<0);SFX.step();zsort(lwhEl,Math.max(pet.r+pet.c,r+c)+.1)};',
    '  let at=-1;',
    '  const fr=now=>{const u=Math.max(0,Math.min(1,(now-t0)/T)),s=n*(u<k?u*u/(2*k):u<=1-k?u-k/2:1-k-(1-u)*(1-u)/(2*k))/(1-k),i=Math.min(n-1,Math.floor(s)),f=Math.min(1,s-i);',
    '   while(at<i)enter(++at);',
    '   const a=pts[i],b=pts[i+1],x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;',
    "   lwhEl.setAttribute('transform','translate('+x.toFixed(2)+' '+(y-Math.sin(f*Math.PI)*" + WALK_BOB + ").toFixed(2)+')');if(N>7&&!DECO.on)camTo(x,y-24);",
    '   if(u<1){raf(fr);return}',
    '   const[r,c]=path[n-1];pet={r,c};zsort(lwhEl,r+c+.1);busy=false;render();done&&done()};',
    '  raf(fr);return}',
    '',
  ].join('\n') + walkStep,
  'walking',
);
swap('par.insertBefore(el,nx)}', 'if(el.nextElementSibling!==nx)par.insertBefore(el,nx)}', 'drawing order');
// ---------------------------------------------------------------- the view stays where you put it
// The island's view followed the pal on every walk, so a view you had dragged somewhere else snapped back to the pal
// the moment it took a step. Now a view you have dragged is held: walking leaves it alone. It goes back to following
// when the game itself frames the pal again (coming back to the island, leaving Decorate).
swap('if(DRAGGED)camTo(DRAG.cx-dx,DRAG.cy-dy)', 'if(DRAGGED){window.__lwhHeld=N>7;camTo(DRAG.cx-dx,DRAG.cy-dy)}', 'a dragged view');
swap('function camOnPet(){const p=', 'function camOnPet(){window.__lwhHeld=false;const p=', 'framing the pal');
{
  const follow = 'if(N>7&&!DECO.on)camTo(x,y-24)';
  // (twice: the glide above, and the design page's own step-by-step walk, kept for reduced motion)
  if (html.split(follow).length !== 3) throw new Error('build-long-way-home: the view following a walk changed in the design page');
  html = html.split(follow).join('if((N>7||window.__lwhE)&&!DECO.on&&!window.__lwhHeld)camTo(x,y-24)');
}
// ---------------------------------------------------------------- a bigger island, with a side for the games
// The island is 19 tiles by 19 (it was 13), the story's sixteen portals are along the two edges at the back, and the
// two at the front have a portal for each game in src/games/list.ts.
islandGames(swap);
// What makes the land worth walking about on: a lane, a party corner, a beach, things in the water, something to find.
islandScenery(swap);
if (!html.includes('.ring ellipse{animation:rg 7s linear infinite}')) {
  throw new Error('build-long-way-home: the ring under a duel changed in the design page (its pace is set in the style sheet below)');
}
if (!html.includes('<div class="tools">') || !html.includes('<p class="note">') || !html.includes('<div class="card" id="card"></div>')) {
  throw new Error('build-long-way-home: the options row, the small print or the card changed in the design page (the options sheet is made of them)');
}

// ---------------------------------------------------------------- the app's side of the page
// Runs before the game's own script. "__LWH_BOOT__" is replaced by the screen with { save, bottom, dev, nook, off, full,
// theme, done, at, game }: the save, the room to leave for the tab bar, whether testers' tools show, the locked nook
// pieces the player owns (['*'] for all of them), the nook pieces that aren't out yet, whether this screen can turn the
// page on its side, the app's colours, the daily games that are done for today, and (at: 'games') that the player is
// coming back from a game, and which.
//   __lwhStore        the save (see above)
//   __lwhPost(msg)    a message to the app: save, tap (a tick under the thumb), ready, error, full (asks the app to
//                     go into or out of full screen), game (a game's portal was stepped through), party (Party mode
//                     was pressed)
//   __lwhPause(bool)  nobody is looking (true), or somebody is again (false): see "asleep", below.
//
// Asleep. A page that nobody is looking at does nothing at all: it draws nothing, counts nothing and makes no sound, so
// a game left open behind another tab, or with the app put away, costs no battery. It learns of it in two ways. The app
// says so (__lwhPause) when another tab or another screen comes in front of this one, or another app in front of ours.
// And the page sees it for itself, when the phone calls it hidden, in case the app's word comes late or not at all.
// Whatever the game has waiting then (the loop clock, the typing of the words, a walk, the next blow in a duel) is taken
// off the phone, not only passed over, and it is put back when somebody looks again, with the time it still had to wait.
// A finger on the glass is somebody looking, whatever was said. On waking, the game is told (__lwhWoke). (Everything in the page that waits has to do so with
// setTimeout, setInterval or requestAnimationFrame: these three are what is held here. What only moves is held by the
// style sheet, under html.lwhPaused.)
const sleeper = `var W=window,jobs={},ids=0,told=false,asleep=false,hd=null;
var clock=function(){return performance.now()},sT=W.setTimeout,cT=W.clearTimeout,sI=W.setInterval,rF=W.requestAnimationFrame,cF=W.cancelAnimationFrame;
function put(id){var j=jobs[id];j.at=clock();
if(j.k==='frame')j.on=rF.call(W,function(t){delete jobs[id];j.f(t)});
else if(j.k==='every'&&j.left===j.ms)j.on=sI.call(W,function(){j.at=clock();j.f()},j.ms);
else j.on=sT.call(W,function(){if(j.k==='every'){j.left=j.ms;put(id)}else delete jobs[id];j.f()},j.left)}
function take(id){var j=jobs[id];if(j.k==='frame'){cF.call(W,j.on);return}cT.call(W,j.on);j.left=Math.max(0,j.left-(clock()-j.at))}
function job(k){return function(f,ms){if(typeof f!=='function')return 0;var a=Array.prototype.slice.call(arguments,2),id=++ids;ms=Math.max(0,+ms||0);
jobs[id]={k:k,ms:ms,left:ms,f:k==='frame'?f:function(){f.apply(W,a)}};if(!asleep)put(id);return id}}
W.setTimeout=job('once');W.setInterval=job('every');W.requestAnimationFrame=job('frame');
W.clearTimeout=W.clearInterval=W.cancelAnimationFrame=function(id){var j=jobs[id];if(!j)return;delete jobs[id];if(!asleep)(j.k==='frame'?cF:cT).call(W,j.on)};
try{hd=Object.getOwnPropertyDescriptor(Document.prototype,'hidden');Object.defineProperty(document,'hidden',{configurable:true,get:function(){return asleep||hidden()}})}catch(e){}
function hidden(){try{return!!(hd&&hd.get&&hd.get.call(document))}catch(e){return false}}
function look(){var s=told||hidden(),was=asleep;if(s!==was){asleep=s;document.documentElement.classList.toggle('lwhPaused',s);Object.keys(jobs).forEach(s?take:put)}
ctxs.forEach(function(c){try{if(s)c.suspend();else if(c.state!=='closed')c.resume()}catch(e){}});
if(was&&!s&&W.__lwhWoke)W.__lwhWoke()}
W.__lwhPause=function(p){told=!!p;look()};
document.addEventListener('visibilitychange',look);
W.addEventListener('pointerdown',function(){if(!asleep)return;told=false;if(hidden())hd=null;look()},true);`;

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
if(rain&&!rainOnly&&!off)setTimeout(function(){if(!off)run(true)},gap/2);
}
setInterval(function(){if(!off)run(false)},gap);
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
${sleeper}
// The app's colours (the prayer room's wallpaper, or the chosen theme): the page's frame, panels and buttons take them.
// The scenes themselves are paintings and keep their own colours.
window.__lwhTheme=function(t){if(!t||typeof t!=='object')return;var s=document.documentElement.style;
['bg','card','line','on','navy','line2','ui','ui2','frame'].forEach(function(k){if(typeof t[k]==='string'&&/^#[0-9a-f]{6}$/i.test(t[k]))s.setProperty('--'+k,t[k])})};
window.__lwhTheme(B.theme);
${loopClock}
look();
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
/* The dashed ring on the floor of a duel went round once in 7 seconds, which pulled the eye off the cards. It takes
   26 now (and moves on every tick of the loop clock, so the slower turn is still even). */
.ring ellipse{animation-duration:26s;animation-timing-function:steps(390)}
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
.lwhdock{position:fixed;z-index:20;left:0;right:0;bottom:0;box-sizing:border-box;height:calc(40px + var(--lwh-bottom,0px));margin:0;padding:0 14px var(--lwh-bottom,0px);display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-top:1px solid var(--line);border-radius:0;background:var(--navy);color:#cfdcf5;font:600 13px/1 'Playfair Display',serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.lwhdock svg{display:block;flex:none}
.lwhdock:active{background:var(--card)}
.lwhways{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 10px}
.ts .lwhpm{display:flex;align-items:center;gap:8px;padding:0 20px 0 16px;background:var(--frame);color:#1b2340;border-color:#fff;box-shadow:0 4px 0 var(--ui2)}
/* (a picture on the title screen fills it: this one is only an icon) */
.ts .lwhpm svg{position:static;display:block;flex:none;width:20px;height:20px}
/* (two rows of them on the narrowest phone leave no room for everything) */
@media (max-width:345px){.ts .in{padding-bottom:13px}.ts .t{margin:7px 0 4px}.ts .s{margin-bottom:9px}.ts .lwhways{gap:9px 8px}.ts .lwhways .go{min-height:42px;padding:0 16px;font-size:16px}.ts .pal2{margin-top:9px;min-height:36px}.ts .tap{display:none}}
/* on the island the strip is shared: party mode on the left, the options on the right */
.lwhparty{display:none;left:0;right:50%;border-right:1px solid var(--line);background:linear-gradient(var(--on),var(--on)) top/100% 40px no-repeat var(--navy);color:var(--ink)}
html.lwhHome:not(.lwhFull) .lwhparty{display:flex}
html.lwhHome:not(.lwhFull) #lwhDock{left:50%}
.jr .themes{background:var(--navy)}
.track{background:var(--navy)}
.acts.cmd .btn:not(:disabled):hover,.acts.pick .btn:hover{background:var(--card)}
.ts .go{box-shadow:0 4px 0 var(--ui2)}
.lwhshade{position:fixed;z-index:29;left:0;top:0;right:0;bottom:0;display:none;background:rgba(4,7,18,.66);touch-action:none}
.lwhsheet{position:fixed;z-index:30;left:0;right:0;bottom:0;box-sizing:border-box;display:none;flex-direction:column;max-width:560px;max-height:calc(100vh - 16px);margin:0 auto;padding:0 0 calc(var(--lwh-bottom,0px) + 10px);background:var(--navy);border:1px solid var(--line2);border-bottom:0;border-radius:18px 18px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.5)}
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
.lwhsheet #lwhFeel{order:1}
/* easy, normal, hard: a row of its own under Sound */
.lwhsheet .lwhdiff{order:1;display:flex;align-items:center;justify-content:space-between;gap:10px;box-sizing:border-box;width:100%;min-height:50px;padding:5px 6px 5px 16px;border:2px solid var(--line2);border-radius:12px;background:var(--navy);color:var(--ink);font:600 16px/1.2 'Playfair Display',serif}
.lwhdiff .seg{display:flex;gap:4px}
.lwhdf{min-width:58px;min-height:38px;margin:0;padding:4px 8px;border-radius:9px;border:1px solid var(--line2);background:transparent;color:#9fb6e0;font:600 14px/1 'Playfair Display',serif;cursor:pointer}
.lwhdf[aria-pressed=true]{background:var(--on);border-color:#9fb6e0;color:var(--ink)}
.lwhdf:active{transform:scale(.97)}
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
/* ---- the banner that sweeps in before a fight ---- */
/* "Inner voice / The Hiding / what it says": on a phone what it says runs to two lines, and the second fell out of the
   dark band onto the pale stripe under it, where it couldn't be read. The dark band is taller now and starts higher,
   the words start higher in it and are set a little tighter, so two lines (and three) stay on the dark. */
.cut .b1{top:20%;height:58%}
.cut .b2{top:26%;height:45%}
.cut .b3{top:69%}
.cut .tx{top:29%}
.cut .t{font-size:clamp(26px,8vw,40px);margin:5px 0 4px}
.cut .s{font-size:14px;line-height:1.3;max-width:96%;text-wrap:balance}
/* ---- a steady screen ---- */
/* The page used to be one long scroll: when words grew or buttons and cards came out under the board, the whole page
   slid up to show them and slid back afterwards, and the board went with it. Now the page itself never scrolls. It
   is exactly as tall as the screen: where you are and the board stay put at the top, and everything under the board
   (the bars, the words, the buttons, the cards) is in a part of its own, .lwhlow, which takes the room that is left
   and scrolls inside itself when it has to. (It starts 24px up, over the bottom edge of the board, because the words
   overlap the board a little and their name tag sticks up above them; it lets touches through to the board there.)
   The banner with the title is gone: the line under it already says where you are, and the board gets its room. */
html:not(.lwhFull),html:not(.lwhFull) body{height:100%;overflow:hidden}
html:not(.lwhFull) main{box-sizing:border-box;height:100vh;display:flex;flex-direction:column}
html:not(.lwhFull) main>*{flex:none}
html:not(.lwhFull) main>h1{display:none}
html.lwhHasFs:not(.lwhFull) .track{margin-right:50px}
html:not(.lwhFull) .lwhlow{position:relative;z-index:2;flex:1 1 0;min-height:0;margin:-24px -14px 0;padding:24px 14px 6px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;pointer-events:none}
html:not(.lwhFull) .lwhlow>*{pointer-events:auto}
html:not(.lwhFull) .bars{margin:8px 0 16px}
html.lwhFull .lwhlow{display:contents}
/* A taller board (full screen, see the end of the page): the board runs down to where the words begin, and the words
   and buttons are pinned to the bottom of the screen instead of following the board. When buttons come out, that
   part grows upwards over the foot of the board; the board itself doesn't move or change size. */
html.lwhTall .duLeave{bottom:auto;top:var(--lwh-dl,60px)}
html.lwhTall:not(.lwhFull) .lwhlow{position:absolute;left:0;right:0;bottom:calc(52px + var(--lwh-bottom,0px));flex:none;margin:0;max-height:72%}
/* ---- full screen, on its side ---- */
/* The app hides its tab bar and the page lies on its side (see __lwhFull at the end of the page). The board
   stays put in the middle, with the words in a band under it like subtitles; the title, where you are and the options
   are on its left, and the buttons and the decorate tray on its right, where they scroll when there are many.
   --lwh-l and --lwh-r are what the notch and the home bar take of the two short ends; --lwh-band is how tall the
   band of words is, --lwh-sw how wide the board is (as tall as the screen allows above the band), --lwh-sl and
   --lwh-st where it starts, and --lwh-vl how far in from each end the band of words is. The page's
   script sets those in whole pixels: whatever is pinned to the screen has to start on a whole pixel, or the phone
   spreads every dot of it over two and it looks out of focus. For the same reason nothing pinned is moved or tilted
   with a transform here. */
main{position:relative}
main>h1{max-width:calc(100% - 52px)}
.lwhfs{position:absolute;top:8px;right:14px;z-index:9;width:40px;height:40px;display:grid;place-items:center;padding:0;border-radius:10px;border:2px solid var(--frame);background:rgba(19,32,63,.85);color:#fff;cursor:pointer}
.lwhfs svg{display:block}
.lwhfs:active{transform:scale(.97)}
/* --lwh-vw and --lwh-vh are the sideways page's width and height: the screen's own when the screen is wide, and the
   other way about on an upright phone, where the page is turned (below). */
html.lwhFull{--lwh-vw:100vw;--lwh-vh:100vh;--lwh-band:90px;--lwh-sw:min(calc((var(--lwh-vh) - var(--lwh-band) - 12px) * 1.2),calc(var(--lwh-vw) - var(--lwh-l,0px) - var(--lwh-r,0px) - 320px));--lwh-sl:calc((var(--lwh-vw) - var(--lwh-sw)) / 2);--lwh-col:calc(var(--lwh-sl) + var(--lwh-sw) + 10px)}
html.lwhFull.lwhTurn{--lwh-vw:100vh;--lwh-vh:100vw}
/* Nothing here is position:fixed, and that is on purpose. iOS 26 lays a soft blur ("scroll edge effect") over the page
   wherever something fixed touches the top or bottom edge of a scrolling page, as deep as that thing is tall. The
   board was fixed and nearly as tall as the screen, so the top two thirds of the game were blurred. Now the page
   itself doesn't scroll in full screen: main does, inside it, and what stays put is position:absolute against the
   screen (main is not their containing block, so they don't move with what scrolls in it). */
html.lwhFull{height:100vh;margin:0;overflow:hidden}
html.lwhFull body{box-sizing:border-box;width:var(--lwh-vw);height:var(--lwh-vh);margin:0;overflow:hidden}
/* An upright phone: the page turns itself a quarter turn, top to the right, and the app's web view stays upright.
   (The app used to turn the web view instead. On iOS 26 the phone lays its own soft blur along the edges of a
   scrolling view where the bars are, and for a view lying on its side it gets the edges wrong and blurs half the game.
   An upright web view is the one that has always been sharp, so that is what full screen uses now.) The turn is about
   the corner and the slide is a whole number of pixels, so every dot still lands on a dot. Everything pinned
   (position:absolute, above and below) is pinned to the turned body. */
html.lwhFull.lwhTurn body{position:absolute;left:0;top:0;transform-origin:0 0;transform:translateX(100vw) rotate(90deg)}
html.lwhFull .lwhdock,html.lwhFull .lwhshade,html.lwhFull .lwhsheet{position:absolute}
/* Three parts across. In the middle the board, with the words in a band right under it, the way subtitles sit under
   a picture: you read without looking away from the game. (They used to be in a column beside the board, and the eye
   had to go back and forth.) On the left, small: the way out, the title, where you are, the options. On the right:
   the buttons, which scroll when there are many. main is that right-hand part; the rest is pinned around it. */
html.lwhFull main{position:static;box-sizing:border-box;height:calc(var(--lwh-vh) - var(--lwh-band));overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;max-width:none;margin:0;min-height:0;padding:8px calc(var(--lwh-r,0px) + 8px) 10px var(--lwh-col)}
/* the left side */
html.lwhFull .lwhfs{position:absolute;top:6px;left:calc(var(--lwh-l,0px) + 8px);right:auto}
html.lwhFull main>h1{position:absolute;z-index:9;top:12px;left:calc(var(--lwh-l,0px) + 56px);max-width:calc(var(--lwh-sl) - var(--lwh-l,0px) - 64px);margin:0;font-size:14px;padding:3px 8px 3px 7px;border-left-width:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:none}
html.lwhFull .track{position:absolute;left:calc(var(--lwh-l,0px) + 8px);top:54px;box-sizing:border-box;width:calc(var(--lwh-sl) - var(--lwh-l,0px) - 16px);margin:0;padding:7px 8px;gap:8px}
html.lwhFull .track span{font-size:13.5px}
html.lwhFull .lwhdock{left:calc(var(--lwh-l,0px) + 8px);right:auto;bottom:calc(var(--lwh-band) + 8px);width:calc(var(--lwh-sl) - var(--lwh-l,0px) - 16px);height:40px;padding:0 10px;border:1px solid var(--line);border-radius:10px}
/* the middle: the board, and the words under it (a fixed height, so the board never jumps as the words change;
   a very long passage scrolls inside its band) */
html.lwhFull .stage{position:absolute;left:var(--lwh-sl);top:var(--lwh-st,6px);width:var(--lwh-sw)}
html.lwhFull .vn{position:absolute;z-index:6;left:var(--lwh-vl,8px);right:var(--lwh-vl,8px);bottom:6px;height:calc(var(--lwh-band) - 8px);margin:0}
html.lwhFull .vn .edge{border-radius:12px}
html.lwhFull .vn .body{box-sizing:border-box;height:calc(100% - 6px);min-height:0;overflow-y:auto;padding:13px 26px 5px 16px;border-radius:10px}
html.lwhFull .vn:not(.nop) .body{padding-left:70px}
html.lwhFull .vn .por{left:8px;bottom:8px;width:52px;height:65px;border-radius:8px}
html.lwhFull .vn .tag{top:-11px;left:70px;font-size:13px;padding:3px 10px}
html.lwhFull .vn.nop .tag{left:16px}
html.lwhFull .vn .say,html.lwhFull .vn.scr .say{font-size:14.5px;line-height:1.33;min-height:0}
html.lwhFull .vn .ref{font-size:12px;margin-top:2px}
html.lwhFull .vn .next{right:10px;bottom:8px}
/* the right side: one button to a row, the cards three across */
html.lwhFull .bars{margin:0 0 8px}
html.lwhFull .acts{margin-top:0}
html.lwhFull .acts .btn{flex:1 1 100%}
html.lwhFull .acts.cmd{grid-template-columns:minmax(0,1fr)}
html.lwhFull .acts.cmd .btn,html.lwhFull .acts.pick .btn{min-height:44px;font-size:14.5px;padding:6px 8px 6px 22px}
html.lwhFull .acts.hand{flex-wrap:wrap;overflow:visible;padding:8px 2px 8px 6px}
html.lwhFull .acts.hand .card2{flex:1 1 30%;min-width:50px}
html.lwhFull .acts.hand .passbtn{flex:1 1 100%;min-height:38px}
html.lwhFull .acts.tray{display:flex;flex-wrap:wrap;overflow:visible;padding:0 0 8px}
html.lwhFull .acts.tray .deco{flex:1 1 68px;max-width:92px}
html.lwhFull .decosec{flex:0 0 100%;writing-mode:horizontal-tb;transform:none;justify-content:flex-start;padding:6px 2px 0}
/* the options sheet opens over the right-hand side and leaves the board in view */
html.lwhFull .lwhsheet{left:auto;right:0;width:min(430px,100%);max-width:none;max-height:var(--lwh-vh);margin:0;padding-bottom:10px;border-right:0;border-radius:16px 0 0 0}
html.lwhFull .lwhsheet .hd{padding-right:calc(var(--lwh-r,0px) + 12px)}
html.lwhFull .lwhsheet .bd{padding-right:calc(var(--lwh-r,0px) + 14px)}
html.lwhFull .lwhsheet .tools .btn{min-height:44px}
</style>`;
swap('</head>', `${css}\n</head>`, 'end of head');

// ---------------------------------------------------------------- after the game has started
const tail = `<script>
(function(){
var B=window.__LWH||{},post=window.__lwhPost||function(){};
var roomBelow='max(env(safe-area-inset-bottom,0px),'+(+B.bottom||0)+'px)';
document.documentElement.style.setProperty('--lwh-bottom',roomBelow);
if(!B.dev){var u=document.getElementById('tUnlock');if(u)u.style.display='none'}
document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest)return;var b=t.closest('button');if(window.__lwhFeel&&!window.__lwhFeel())return;if(b?!b.disabled:!!(t.closest('#vn')||t.closest('#board')))post({t:'tap'})},true);
var H=document.documentElement,main=document.querySelector('main');
// Options, in a sheet of their own. Sound, the journal, the prayer pal, the way back to the island and Reset were a
// row of buttons under the game, with a paragraph of small print under that. They're the game's own buttons still,
// so each does what it always did, but they're moved into a sheet that opens from a strip at the bottom of the
// screen. The journal and the pal chooser, which the game writes into its card under the board, open in the sheet
// too. So nothing of the options is under the game any more, and the game window stays put while they're used.
// A steady screen (see the style sheet): everything under the board goes into a part of its own that scrolls.
var low=null;
try{(function(){var first=document.getElementById('bars');if(!main||!first||first.parentNode!==main)return;
var w=document.createElement('div');w.className='lwhlow';w.id='lwhLow';main.insertBefore(w,first);
['bars','vn','acts','card'].forEach(function(id){var e=document.getElementById(id);if(e&&e.parentNode===main)w.appendChild(e)});low=w})()}catch(e){}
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
// party mode, beside it while you are on the island (not under the title screen, which has a button of its own)
var pm=mk('button','lwhdock lwhparty',${JSON.stringify(PARTY_ICON)}+'<span>Party mode</span>');
pm.type='button';pm.id='lwhParty';pm.onclick=function(){post({t:'party'})};
var sbs=document.getElementById('stagebtns'),tsc=document.getElementById('ts');
var home=function(){H.classList.toggle('lwhHome',!!(sbs&&sbs.classList.contains('on')&&(!tsc||tsc.classList.contains('off'))))};
[sbs,tsc].forEach(function(e){if(e)new MutationObserver(home).observe(e,{attributes:true,attributeFilter:['class']})});home();
document.body.appendChild(pm);document.body.appendChild(d);document.body.appendChild(shade);document.body.appendChild(sheet);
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
else if(card.parentNode===bd){(low||main).appendChild(card);if(!viaList)hide();viaList=false;who()}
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
if(b.classList.contains('lwhdf'))return;
if(b.id=='tJournal'||b.id=='tPal'){sync();if(!panel)tip('That opens when this scene is over.')}
else if(b.id=='tReset'){if(!b.dataset.arm)hide()}
else if(b.id!='tSound'&&b.id!='lwhFeel')hide()});
// on the island, picking a pal closes the chooser by itself: say who walks with you now
bd.addEventListener('click',function(e){var b=e.target&&e.target.closest?e.target.closest('.palpick'):null;if(!b)return;
var name='';for(var i=0;i<b.childNodes.length;i++)if(b.childNodes[i].nodeType==3)name+=b.childNodes[i].nodeValue;
sync();if(open&&!panel&&name.trim())tip(name.trim()+' walks with you now.')});
// Vibration: on or off, a row like Sound's (the game keeps it in the save: see __lwhFeel)
if(window.__lwhFeel){
var fb=mk('button','btn small ghost');fb.type='button';fb.id='lwhFeel';
var feelSay=function(){var on=window.__lwhFeel();fb.textContent='Vibration: '+(on?'on':'off');fb.setAttribute('aria-pressed',on?'true':'false')};
fb.onclick=function(){var on=!window.__lwhFeel();window.__lwhFeel(on);feelSay();if(on)post({t:'tap'})};
tools.appendChild(fb);feelSay();d.addEventListener('click',feelSay)}
// Easy, Normal, Hard (the game keeps it in the save and reads it when a duel starts: see __lwhDiff)
if(window.__lwhDiff){
var said={easy:'Easy: the voices hit softer and tire sooner.',normal:'Normal: the story as it was written.',hard:'Hard: the voices hit harder and last longer.'};
var row=mk('div','lwhdiff','<span>Difficulty</span>'),seg=mk('div','seg'),dfs=[];
row.setAttribute('role','group');row.setAttribute('aria-label','Difficulty');
var mark=function(){var now=window.__lwhDiff();dfs.forEach(function(x){x.setAttribute('aria-pressed',x.dataset.d==now?'true':'false')})};
[['easy','Easy'],['normal','Normal'],['hard','Hard']].forEach(function(o){var x=mk('button','lwhdf',o[1]);x.type='button';x.dataset.d=o[0];
x.onclick=function(){var was=window.__lwhDiff();window.__lwhDiff(o[0]);mark();tip(said[o[0]]+(was!=o[0]?' It starts with your next duel.':''))};
dfs.push(x);seg.appendChild(x)});
row.appendChild(seg);tools.appendChild(row);mark();
// (Reset keeps the choice, but a save from before this had none: show what is true each time the sheet opens)
d.addEventListener('click',mark)}
dock=d;window.__lwhOpts=true;
})()}catch(e){post({t:'error',m:'options: '+String(e&&e.message||e)})}
// Keep the buttons in reach. When the choices, the commands or the hand of cards don't fit under the words, the part
// under the board scrolls just enough to show them (and back to its top when they have gone). The board and the page
// don't move. (Sideways full screen, which has its own layout, still scrolls its column of buttons.)
var pend=0;
// where something starts and ends down the page (on a turned page, down the page is across the glass)
function edge(el){var r=el.getBoundingClientRect();return turn?{top:window.innerWidth-r.right,bottom:window.innerWidth-r.left}:r}
function reveal(){pend=0;
var a=document.getElementById('acts'),s=document.getElementById('stageWrap');
if(low&&!wide){if(!a)return;
if(!a.firstElementChild){if(low.scrollTop>0)low.scrollTo({top:0,behavior:'smooth'});return}
var gap=a.getBoundingClientRect().bottom-(low.getBoundingClientRect().bottom-6);
if(gap>1)low.scrollBy({top:gap,behavior:'smooth'});return}
if(!a||!s||!main||!a.firstElementChild)return;
// (full screen, decorating: the tray is a long list beside the board, and scrolling it is the player's business)
if(wide&&a.classList.contains('tray'))return;
// where the page's own room ends: the top of the options strip (without one, above the room left for the tab bar);
// in full screen, the top of the band of words under the board
var floor=wide?edge(document.getElementById('vn')).top:dock?edge(dock).top:window.innerHeight-Math.max(0,(parseFloat(getComputedStyle(main).paddingBottom)||0)-52);
var over=edge(a).bottom-(floor-8);
if(over<=1)return;
// (full screen: the board doesn't scroll with the page; there it's the top of the buttons that stays in view)
var dy=Math.min(over,wide?edge(a).top-8:edge(s).top-6);
if(dy>1)(wide?main:window).scrollBy({top:dy,behavior:'smooth'})}
function soon(){if(!pend)pend=setTimeout(reveal,180)}
try{
var acts=document.getElementById('acts'),vn=document.getElementById('vn');
new MutationObserver(soon).observe(acts,{childList:true});
if(window.ResizeObserver){var ro=new ResizeObserver(soon);ro.observe(acts);ro.observe(vn)}
}catch(e){}
// The big island has a camera (a transform on #cam); the small boards don't.
try{
var cam=document.getElementById('cam');
var pan=function(){var on=cam.hasAttribute('transform');if(on!==H.classList.contains('lwhPan')){H.classList.toggle('lwhPan',on);tall()}};
new MutationObserver(pan).observe(cam,{attributes:true,attributeFilter:['transform']});pan();
}catch(e){}
// A taller board. Full screen (upright) used to give the game the whole screen and then leave the bottom of it
// empty: the board kept its everyday shape. Now the board grows downwards to take the room that is left over the
// options strip. Its picture is drawn taller, not stretched: board units are added above and below, and the sky
// behind is scaled up to cover them. On the island they are added evenly (__lwhE each side, which the camera and the
// pinch know about), so more of the island is in view. A chapter's little board is zoomed in to fill more of the
// taller picture and sits at the top of it, and a fight keeps its size at the top (what is added goes underneath, as
// floor), because the foot of the board is where the buttons and the cards come up. The room is worked out when something big changes
// (full screen, the island or a chapter, the decorate tray, the screen's size) and not as the words or the buttons
// change, so the board doesn't jump about. Only the title screen keeps its everyday shape.
var tallOn=false,tallKey='0/0',EB=0;
// the fight's backdrop is one rectangle the size of the old picture: it is made to cover the taller one
function tallDuel(){var bg=document.getElementById('duBg'),r=bg&&bg.querySelector('rect');
if(r&&r.getAttribute('height')!==String(300+EB))r.setAttribute('height',300+EB)}
function tall(){
var bd=document.getElementById('board'),st=document.getElementById('stageWrap'),ds=document.getElementById('duSvg'),ts=document.getElementById('ts'),a=document.getElementById('acts'),want=0,w=0;
if(!bd||!st)return;
var sb=document.getElementById('stagebtns'),isle=!!(sb&&sb.classList.contains('on'));
if(tallOn&&(!ts||ts.classList.contains('off'))){
w=bd.getBoundingClientRect().width;var top=st.getBoundingClientRect().top,mr=main.getBoundingClientRect();
// under the board: the words (124px, of which 10 lie over the board) and a little air; main's padding is the room
// for the options strip. Buttons come up over the foot of the board (see the style sheet). The decorate tray is two
// rows that stay out, and you need the whole island to decorate it, so while it is out the board leaves it room.
var room=mr.bottom-(parseFloat(getComputedStyle(main).paddingBottom)||0)-top-114-10-(isle&&a&&a.classList.contains('tray')?200:0);
if(w>0){var nat=w*300/360,h=Math.max(nat,Math.min(Math.floor(room),nat*1.6));want=Math.round((h/w*360-300)/2);if(want<4)want=0}}
var key=want+'/'+(isle?1:0);
if(key===tallKey)return;
tallKey=key;EB=2*want;window.__lwhE=want;H.classList.toggle('lwhTall',want>0);
var k=(300+2*want)/300;window.__lwhZ=Math.min(1.45,k);
bd.setAttribute('viewBox','0 '+(-want)+' 360 '+(300+2*want));if(ds)ds.setAttribute('viewBox','0 0 360 '+(300+2*want));
var t=want?'translate(180 150) scale('+k.toFixed(4)+') translate(-180 -150)':'';
['sky','atmo'].forEach(function(id){var g=document.getElementById(id);if(!g)return;if(t)g.setAttribute('transform',t);else g.removeAttribute('transform')});
// (the fight's Leave button sat at the foot of the picture, which is where the words and cards come up now: it goes
// under your own bar at the top instead, this many pixels down)
H.style.setProperty('--lwh-dl',Math.round(58*w/360)+'px');
tallDuel();
try{if(!isle&&window.__lwhZoom)window.__lwhZoom(want?window.__lwhZ:1);camApply()}catch(e){}
soon()}
try{
var seen=function(id){var el=document.getElementById(id);if(el)new MutationObserver(tall).observe(el,{attributes:true,attributeFilter:['class']})};
seen('ts');seen('acts');seen('stagebtns');
var dbg=document.getElementById('duBg');if(dbg)new MutationObserver(tallDuel).observe(dbg,{childList:true});
window.addEventListener('resize',tall);
}catch(e){}
// Full screen, on its side. The button asks the app; the app hides its tab bar and calls __lwhFull with how much the
// notch (l) and the home bar (r) take of the two short ends, and whether the screen is upright (t), in which case the
// page turns itself a quarter turn (see the style sheet). The phone itself is never told to turn, so nothing else in
// the app can end up sideways. (No button where the screen can't do it: the web.)
var wide=false,turn=false,big=false,fsb=null,L=0,R=0;
// Whole pixels (see the style sheet): how wide the pinned board is and how far down it starts, worked out here and
// rounded, again whenever the screen or the board changes size.
function fit(){if(!wide)return;
var vw=turn?window.innerHeight:window.innerWidth,vh=turn?window.innerWidth:window.innerHeight,st=document.getElementById('stageWrap');
var band=90,sw=Math.max(120,Math.floor(Math.min((vh-band-12)*1.2,vw-L-R-320)));
H.style.setProperty('--lwh-band',band+'px');
H.style.setProperty('--lwh-sw',sw+'px');
H.style.setProperty('--lwh-sl',Math.floor((vw-sw)/2)+'px');
// the words: a band about as wide as a comfortable line, in the middle, under the board
H.style.setProperty('--lwh-vl',Math.max(Math.max(L,R)+8,Math.floor((vw-680)/2))+'px');
H.style.setProperty('--lwh-st',Math.max(4,Math.round((vh-band-(st?st.offsetHeight:0))/2))+'px')}
window.addEventListener('resize',fit);
try{if(window.ResizeObserver)new ResizeObserver(fit).observe(document.getElementById('stageWrap'))}catch(e){}
var fsIcon=function(d){return '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
var fsOut=fsIcon('M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5'),fsIn=fsIcon('M8 3v5H3M17 8h-5V3M12 17v-5h5M3 12h5v5');
// (u: full screen stays upright. The page keeps its everyday layout; the app has only taken its tab bar and the
// status bar away, so the page reaches the bottom of the screen and leaves no room for a bar there.)
window.__lwhFull=function(on,l,r,t,u){
big=!!on;wide=big&&!u;turn=wide&&!!t;
H.style.setProperty('--lwh-bottom',big&&u?'0px':roomBelow);L=Math.ceil(+l||0);R=Math.ceil(+r||0);
window.__lwhTurn=turn;
H.classList.toggle('lwhFull',wide);H.classList.toggle('lwhTurn',turn);
H.style.setProperty('--lwh-l',L+'px');H.style.setProperty('--lwh-r',R+'px');
fit();
tallOn=big&&!!u;window.scrollTo(0,0);if(low)low.scrollTop=0;tall();
if(fsb){fsb.innerHTML=big?fsIn:fsOut;fsb.setAttribute('aria-label',big?'Leave full screen':'Play full screen')}
window.scrollTo(0,0);if(main)main.scrollTop=0;soon()};
if(B.full&&main){
fsb=document.createElement('button');fsb.type='button';fsb.id='lwhFs';fsb.className='lwhfs';
fsb.innerHTML=fsOut;fsb.setAttribute('aria-label','Play full screen');
fsb.onclick=function(){post({t:'full',on:!big})};
main.insertBefore(fsb,main.firstChild);H.classList.add('lwhHasFs')}
// The app is told when the title screen is up and when it goes (Begin): it plays its own music over the title screen,
// which is silent, and stops it when the game's music takes over.
try{(function(){var t=document.getElementById('ts');if(!t)return;var was=null;
var tell=function(){var on=!t.classList.contains('off');if(on!==was){was=on;post({t:'title',on:on})}};
new MutationObserver(tell).observe(t,{attributes:true,attributeFilter:['class']});tell()})()}catch(e){}
// ok: the game got as far as drawing its title screen, or went straight past it (opened for the games: see isleBoot)
// and drew the island. (It is past the title before it draws anything, so that alone says nothing.)
// If it didn't, the app says so instead of showing a blank page.
var ts=document.getElementById('ts');
post({t:'ready',ok:!!(ts&&(ts.firstElementChild||(ts.classList.contains('off')&&document.getElementById('world').firstElementChild)))});
})();
</script>`;
swap('</script>\n</body>', `</script>\n${tail}\n</body>`, 'end of body');
// last of all, so that the phone stays cool: the board in layers, and one beat in place of the loop clock (slower when calm)
coolPage(swap);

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

/** Swapped for the boot settings ({ save, bottom, dev, nook, off, full, theme, done, at, game }) when the screen opens. */
export const LONG_WAY_HOME_BOOT_MARK = '"__LWH_BOOT__"';

/** The whole page. It is plain ASCII on purpose (half the memory on the phone): what's swapped in should be too. */
export const LONG_WAY_HOME_HTML: string = ${JSON.stringify(html)};
`;
// (a test takes the page from here, to see that the one in src/lib is the same)
module.exports = { html, out };
if (require.main === module) {
  fs.writeFileSync(OUT, out);
  console.log(
    `Wrote ${path.relative(root, OUT)} (${(out.length / 1024).toFixed(0)} KB), companions: ${palIds.join(', ')}; ` +
      `island: ${Object.keys(island.pieces).length} nook pieces and ${island.own.length} of its own (${(island.bytes / 1024).toFixed(0)} KB)`,
  );
}
