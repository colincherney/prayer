// Prayer Island (the hub of the story game) is bigger than the design page drew it, and has a games' side:
//
//   const { bigIsland, islandGames } = require('./long-way-home-games');
//   bigIsland(start)      the island a new player is given: the design page's own, with the new land planted
//   islandGames(swap)     swap(from, to, what) replaces text that is in the game page exactly once
//
// The island was 13 tiles by 13, with the sixteen story portals all the way round its edge. It is 19 by 19 now: three
// new tiles of land on every side, and everything that stood on it (the gate, the Magi, the pals, whatever the player
// has put down) still stands where it did, seen from the gate. The story portals are along the two edges at the back,
// in order from left to right, and the two edges at the front have a wooden portal for every game in
// src/games/list.ts, with the game's picture from src/games/art.json. Add a game there and it gets a portal here the
// next time the page is built.
//
// The page tells the app which portal was stepped through ({ t: 'game', id }), and the app tells the page which of the
// daily games are done for today (window.__lwhGames({ done: ['manna'] })). Opened with { at: 'games', game: 'manna' },
// the page skips its title screen and stands the pal beside that portal: that is how you come back from a game when
// the page had to be closed while you were away.
//
// Twice the land must not cost twice the work (see "the loop clock" in build-long-way-home.js): every move of the view
// makes the phone go over every shape on the board. So on the big board the ground is drawn once and kept, its tiles and
// the little marks on them joined into a few paths, and the tile under a finger is worked out instead of asked for. Only
// what stands on the ground is drawn again after a walk. The island has fewer shapes in it than when it was small.

/* global __dirname */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const { doorTop } = require('./long-way-home-doors');

const root = path.join(__dirname, '..');
const LIST = path.join(root, 'src', 'games', 'list.ts');
const ART = path.join(root, 'src', 'games', 'art.json');
const BOLD = path.join(root, 'node_modules', '@expo-google-fonts', 'playfair-display', '700Bold', 'PlayfairDisplay_700Bold.ttf');

/** Tiles along each side of the island, and how many of them went on at each edge when it grew. */
const SIZE = 19;
const GREW = 3;
/** The middle of it, where the gate stands. */
const MID = (SIZE - 1) / 2;

// ---------------------------------------------------------------- where the portals stand
/**
 * The story portals: along the two edges at the back, left to right as you look at the board, an even number of tiles
 * apart, and the same distance from both ends.
 */
function storyPlaces(size, count) {
  const edge = [];
  for (let r = size - 1; r > 0; r--) edge.push([r, 0]);
  for (let c = 0; c < size; c++) edge.push([0, c]);
  const apart = Math.floor((edge.length - 1) / count);
  const first = Math.floor((edge.length - 1 - apart * (count - 1)) / 2);
  return Array.from({ length: count }, (_, i) => edge[first + i * apart]);
}

/**
 * The games' portals: along the two edges at the front. The first game has the near corner, where the two edges meet,
 * and the rest take turns to its left and its right, so the first ones in the list are the ones you see first. The last
 * `friends` of them are the ones made for a room full of friends: they stand side by side at the right-hand end, where
 * the party corner is (see long-way-home-scenery.js).
 */
function gamePlaces(size, count, friends = 0) {
  const far = size - 1;
  const each = Math.ceil((count - 1) / 2); // on either side of the corner
  const apart = each ? Math.min(4, Math.floor(far / each)) : 0;
  if (each && apart < 2) throw new Error(`long-way-home-games: ${count} games are too many for the front of the island`);
  const left = i => [far, far - i * apart], right = i => [far - i * apart, far];
  const turns = Array.from({ length: count }, (_, i) => (i % 2 ? left : right)(Math.ceil(i / 2)));
  // (the two places furthest to the right are kept for them, and the others close up)
  const kept = friends ? turns.filter(p => p[1] === far && p[0] !== far).slice(-friends) : [];
  return [...turns.filter(p => !kept.includes(p)), ...kept];
}

/** Made for a room, even where you can also play it by yourself: the same ones the Games page has under "With friends". */
const forFriends = g => !g.daily && (!g.alone || g.id === 'crossroads');

/** The games in the order their portals are given out (those for friends come last), and where each of them stands. */
function gamesAndPlaces() {
  const all = gamesList(), games = [...all.filter(g => !forFriends(g)), ...all.filter(forFriends)];
  const places = gamePlaces(SIZE, games.length, all.filter(forFriends).length);
  return all.map(g => ({ game: g, place: places[games.indexOf(g)], friends: forFriends(g) }));
}

/**
 * An island from before it grew, moved over so that it is in the middle of the bigger one. (Runs in the page.)
 * The Magi used to stand on 7,7; a piece that was put on the tile he moved to goes to the one he left, as it always has.
 */
function isleGrow(island, by) {
  const was = Object.assign({}, island), now = {};
  if (was['7,9'] && !was['7,7']) {
    was['7,7'] = was['7,9'];
    delete was['7,9'];
  }
  for (const k in was) {
    const [r, c] = k.split(',').map(Number);
    if (r >= 0 && c >= 0) now[r + by + ',' + (c + by)] = was[k];
  }
  return now;
}

/** What stands on the new land of an island that has never been decorated: [row, column, piece (the design page's id)]. */
const PLANTED = [
  // behind: round the story's portals
  [0, 0, 'treeR'], [17, 0, 'cypress'], [18, 1, 'rock'], [1, 18, 'rock'],
  [2, 2, 'candles'], [12, 2, 'rose'], [2, 12, 'lily'], [6, 2, 'bench'], [2, 6, 'bench'],
  // in front: along the boards, each between two arches and never behind one
  [16, 6, 'lantern'], [16, 12, 'lantern'], [12, 16, 'lantern'],
  [16, 3, 'lily'], [3, 16, 'lily'], [16, 9, 'sunflowers'], [9, 16, 'rose'],
];
/** What the design page planted that is in the way now: the tree where the pal comes down on the games' side, and two on the party's picnic cloth. */
const CLEARED = [[14, 14], [4, 14], [5, 13]];

/**
 * The island a new player is given: the design page's, moved to the middle, with the new land planted. Its loose squares
 * of path and flagstones are left out (there is a real way round the island now, and they looked like strays beside it),
 * and so is what stands in the way of the games' side (CLEARED).
 */
function bigIsland(start) {
  const island = isleGrow(start, GREW);
  for (const k of Object.keys(island)) if (island[k] === 'path' || island[k] === 'flagstones') delete island[k];
  for (const [r, c] of CLEARED) delete island[`${r},${c}`];
  for (const [r, c, id] of PLANTED) island[`${r},${c}`] = id;
  return island;
}

// ---------------------------------------------------------------- the games
/** The list the app itself uses. (It has no imports, so it can be run as it is.) */
function gamesList() {
  const js = ts.transpileModule(fs.readFileSync(LIST, 'utf8'), {
    fileName: LIST,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, name => {
    throw new Error(`long-way-home-games: src/games/list.ts imports "${name}" now; it has to stand on its own`);
  });
  const games = mod.exports.GAMES;
  if (!Array.isArray(games) || !games.length) throw new Error('long-way-home-games: no games in src/games/list.ts');
  for (const g of games) {
    if (!/^[a-z]+$/.test(g.id) || !g.name || !g.line || !/^#[0-9a-f]{6}$/i.test(g.color)) {
      throw new Error(`long-way-home-games: a game in src/games/list.ts has no plain id, name, line or colour (${g.id})`);
    }
  }
  return games;
}

/** A game's picture, on its board of 64 by 64. A star stands in for one that hasn't been drawn. */
function picture(game, art) {
  const svg = art[game.id] || `<path d="M32 12L37.5 27L53 32L37.5 37L32 52L26.5 37L11 32L26.5 27Z" fill="${game.color}"/>`;
  if (/<script|\son\w+=/i.test(svg)) throw new Error(`long-way-home-games: the picture of ${game.id} has something other than a drawing in it`);
  // ids inside it (a gradient, a clip) can't be allowed to meet one of the game's, or of another picture's
  return svg
    .replace(/ id="([^"]+)"/g, ` id="ga-${game.id}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#ga-${game.id}-$1)`)
    .replace(/href="#([^"]+)"/g, `href="#ga-${game.id}-$1"`);
}

/** How wide a line of text is in a font, for every unit of font size: read out of the font file itself. */
function fontWidths(file) {
  const b = fs.readFileSync(file);
  const table = {};
  for (let i = 0; i < b.readUInt16BE(4); i++) table[b.toString('latin1', 12 + i * 16, 16 + i * 16)] = b.readUInt32BE(20 + i * 16);
  const em = b.readUInt16BE(table.head + 18), widths = b.readUInt16BE(table.hhea + 34);
  let map = 0; // the map from letters to drawings (every TrueType font has one in "format 4")
  for (let i = 0; i < b.readUInt16BE(table.cmap + 2); i++) {
    const at = table.cmap + b.readUInt32BE(table.cmap + 8 + i * 8);
    if (b.readUInt16BE(at) === 4) map = at;
  }
  if (!map) throw new Error(`long-way-home-games: can't read the letters of ${path.basename(file)}`);
  const parts = b.readUInt16BE(map + 6) / 2;
  const glyph = code => {
    for (let i = 0; i < parts; i++) {
      if (code > b.readUInt16BE(map + 14 + i * 2)) continue;
      const from = b.readUInt16BE(map + 16 + (parts + i) * 2), shift = b.readUInt16BE(map + 16 + (2 * parts + i) * 2);
      const list = map + 16 + (3 * parts + i) * 2, far = b.readUInt16BE(list);
      if (code < from) return 0;
      const g = far ? b.readUInt16BE(list + far + (code - from) * 2) : code;
      return g ? (g + shift) & 0xffff : 0;
    }
    return 0;
  };
  return text => [...text].reduce((sum, ch) => sum + b.readUInt16BE(table.hmtx + 4 * Math.min(glyph(ch.codePointAt(0)), widths - 1)), 0) / em;
}

const r1 = n => Math.round(n * 10) / 10;
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const escXml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The wood the shelf on the Games page is made of (src/app/games/index.tsx), a little lighter: it is night here. */
const WOOD = { top: '#f0cd98', front: '#dbb079', under: '#a8743a', dark: '#6f4727', ink: '#3a2412' };
/** Half the width of the opening, where its sides turn into the arch, and the board its picture stands on. */
const IN = 15, TURN = -28, SILL = -3, BOARD = 14;

/**
 * A game's portal, standing on (0, 0): a little wooden arch with the light on inside, bunting round the top, the
 * game's picture standing in it like a toy on a shelf, and the shelf is the board with the game's name.
 */
function stall(game, sign) {
  const pale = mix(game.color, '#fff6e6', 0.74);
  const arc = (r, foot) => `M${-r} ${foot}V${TURN}A${r} ${r} 0 0 1 ${r} ${TURN}V${foot}`;
  // seven little flags, each hung between two points of the arch
  const on = i => [IN * Math.cos(Math.PI * (1 - i / 7)), TURN - IN * Math.sin(Math.PI * (1 - i / 7))];
  const flag = i => {
    const [x0, y0] = on(i), [x1, y1] = on(i + 1);
    return `M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y1)}L${r1((x0 + x1) * 0.44)} ${r1((y0 + y1) / 2 + 5.4)}Z`;
  };
  const half = sign.wide / 2, top = doorTop(game.id);
  return [
    '<ellipse cx="0" cy="1" rx="21" ry="8.5" fill="#000" opacity=".3"/>',
    `<circle cx="0" cy="-22" r="38" fill="url(#gg-${game.id})"/>`,
    top.behind,
    `<path d="${arc(IN + 0.5, 0)}Z" fill="${pale}"/>`,
    `<path d="${arc(IN - 1, 0)}" fill="none" stroke="${game.color}" stroke-width="2" opacity=".55"/>`,
    `<use href="#ga-${game.id}" transform="translate(-14 ${r1(SILL - 27.4)}) scale(.44)"/>`,
    `<path d="${[0, 2, 4, 6].map(flag).join('')}" fill="${game.color}"/>`,
    `<path d="${[1, 3, 5].map(flag).join('')}" fill="#fffaf0"/>`,
    `<path d="${arc(IN + 2, 2)}" fill="none" stroke="${WOOD.dark}" stroke-width="5.4"/>`,
    `<path d="${arc(IN + 2, 2)}" fill="none" stroke="${WOOD.front}" stroke-width="3.4"/>`,
    `<path d="M${-IN - 3} 0V${TURN}A${IN + 3} ${IN + 3} 0 0 1 ${IN - 5} ${r1(TURN - IN)}" fill="none" stroke="${WOOD.top}" stroke-width="1.1" stroke-linecap="round"/>`,
    top.above,
    `<rect x="${r1(-half)}" y="${SILL}" width="${r1(sign.wide)}" height="${BOARD}" rx="2.6" fill="${WOOD.under}"/>`,
    `<rect x="${r1(-half)}" y="${SILL}" width="${r1(sign.wide)}" height="${BOARD - 1.8}" rx="2.6" fill="${WOOD.front}"/>`,
    `<path d="M${r1(-half + 2)} ${SILL + 1}H${r1(half - 2)}" stroke="${WOOD.top}" stroke-width="1.6" stroke-linecap="round"/>`,
    `<text x="0" y="${SILL + 10}" text-anchor="middle" textLength="${r1(sign.text)}" lengthAdjust="spacingAndGlyphs" font-family="Playfair Display,serif" font-weight="700" font-size="${sign.size}" fill="${WOOD.ink}">${escXml(game.name)}</text>`,
  ].join('');
}

/** Everything about the games that the page needs: what the script is told, and the drawings for the board's <defs>. */
function gamesKit() {
  const stands = gamesAndPlaces(), games = stands.map(s => s.game), places = stands.map(s => s.place);
  const art = JSON.parse(fs.readFileSync(ART, 'utf8'));
  const widthOf = fontWidths(BOLD);
  // Neighbours are at least three tiles apart for up to thirteen games, which leaves room for the longest name at full
  // size. Closer than that, a long name is written smaller so that it stays clear of the arch beside it.
  const room = Math.abs(places[0][1] - (places[1] || places[0])[1]) >= 3 ? 96 : 58;
  const defs = [];
  const told = games.map((g, i) => {
    const em = widthOf(g.name), size = Math.min(10.5, r1((room - 12) / em));
    const sign = { size, text: em * size, wide: Math.max(44, em * size + 13) };
    defs.push(
      `<radialGradient id="gg-${g.id}"><stop offset="0" stop-color="${g.color}" stop-opacity=".8"/><stop offset=".55" stop-color="${g.color}" stop-opacity=".3"/><stop offset="1" stop-color="${g.color}" stop-opacity="0"/></radialGradient>`,
      `<g id="ga-${g.id}">${picture(g, art)}</g>`,
      `<g id="gp-${g.id}">${stall(g, sign)}</g>`,
    );
    return { id: g.id, n: g.name, line: g.line, col: g.color, r: places[i][0], c: places[i][1], w: r1(sign.wide / 2), daily: !!g.daily, alone: !!g.alone, party: !!g.party };
  });
  return { games: told, defs: defs.join('\n') };
}

// ---------------------------------------------------------------- the page's side of it
/** Runs inside the game's own script, where S, sh, pos, marker, say, choose, WORLD, SAVE and the rest already exist. */
const runtime = games => String.raw`
/* ---- the bigger island and its games' side (made by scripts/long-way-home-games.js) ---- */
const ISLE_GAMES=${JSON.stringify(games)};
const MAGI={r:${7 + GREW},c:${9 + GREW}};
const isleGrow=${String(isleGrow).replace(/\r\n/g, '\n')};

/* The daily games that are done for today: the app says which (null until it has). */
let ISLE_DONE=window.__LWH&&Array.isArray(window.__LWH.done)?new Set(window.__LWH.done):null;
/* The game whose portal was last stepped through. */
let ISLE_LEFT=null;
window.__lwhGames=o=>{if(!o||!Array.isArray(o.done))return;const was=ISLE_DONE,now=ISLE_DONE=new Set(o.done);
if(was&&was.size==now.size&&o.done.every(d=>was.has(d)))return;
const show=()=>{if(MODE!='hub'||!WORLD||!WORLD.games)return;if(busy){setTimeout(show,250);return}render();
const g=ISLE_LEFT&&now.has(ISLE_LEFT)&&ISLE_GAMES.find(x=>x.id==ISLE_LEFT);if(g&&isleFree()){ISLE_LEFT=null;say(g.n,'That is today’s done. There is a new one in the morning.')}};show()};
/* Back from a game, and the page is still there: the words that saw them off make room for others. */
const ISLE_BACK='Welcome back. Tap a wooden portal to play another.';
window.__lwhWoke=()=>{if(ISLE_LEFT&&isleFree()){ISLE_LEFT=null;say('Prayer Island',ISLE_BACK)}};

/* An island from when it was 13 tiles by 13 is moved to the middle of this one, once (SAVE.isle is the size of the
   island a save was made on). It comes before everything else that reads the island. (There was a step here that made
   room on the old edge for the portals. They are further out now, and those tiles are open land.) */
function isleMoved(){if(SAVE.isle==HN)return;if(SAVE.island)SAVE.island=isleGrow(SAVE.island,${GREW});SAVE.isle=HN;SAVE.portalsEdge=true;persist()}
/* A piece under something that never moves (the portal of a game that came later, the Magi) goes to the nearest free
   tile, so nothing a player has put down is ever lost from sight. */
function isleClear(){const I=SAVE.island,still=new Set(HUB_PORTALS.concat(ISLE_GAMES.map(g=>[g.r,g.c]),[[HC,HC],[MAGI.r,MAGI.c]]).map(p=>p.join()));let moved=false;
for(const k of Object.keys(I)){if(!still.has(k))continue;const[r,c]=k.split(',').map(Number);let to=null,near=1e9;
for(let R=1;R<HN-1;R++)for(let C=1;C<HN-1;C++){const t=R+','+C,d=(R-r)*(R-r)+(C-c)*(C-c);if(d<near&&!I[t]&&!still.has(t)){near=d;to=t}}
if(to){I[to]=I[k];delete I[k];moved=true}}if(moved)persist()}
/* The pals' places, those with nothing on them first: a pal never stands on what a player has put down. */
const islePals=()=>{const on=p=>SAVE.island[p.join()]?1:0;return HUB_PALSPOTS.slice().sort((a,b)=>on(a)-on(b))};
/* Where you come out of a story: on the stones in front of its portal. */
const isleBeside=i=>{const[r,c]=HUB_PORTALS[i],R=r||1,C=c||1;return blocked(R,C)?nearFree([r,c]):{r:R,c:C}};
/* Where you start: in front of the gate, or as near to it as there is room. */
const isleStart=()=>{for(let d=0;d<HN;d++)for(let a=-d;a<=d;a++)for(let b=-d;b<=d;b++){const r=HC+5+a,c=HC+b;if(Math.max(Math.abs(a),Math.abs(b))==d&&!blocked(r,c))return{r,c}}return{r:HC+5,c:HC}};

/* ---- the ground ---- */
/* A way all round the island, one tile in from its edge: stepping stones (1) past the story's portals, boards (2) past
   the games'. */
const isleWay=(r,c)=>!WORLD.look?0:(r==N-2&&c>0&&c<N-1)||(c==N-2&&r>0&&r<N-1)?2:(c==1&&r>0&&r<N-1)||(r==1&&c>0&&c<N-1)?1:0;
const isleWayArt=(w,r,x,y,k0,k1)=>w==1?[[-9,-1],[3,-4.5],[1,4],[11,1]].map(([a,b],i)=>S('ellipse',{cx:x+a+(k0-.5)*3,cy:y+b+(k1-.5)*1.6,rx:4.9-i%2*.9,ry:2.5-i%2*.4,fill:'#b8ae98'})).join('')
:'<path d="'+[.25,.5,.75].map(t=>r==N-2?'M'+(x+24*t)+' '+(y-12+12*t)+'l-24 12':'M'+(x-24*t)+' '+(y-12+12*t)+'l24 12').join('')+'" stroke="#6f4727" stroke-width=".8" fill="none" opacity=".55"/>';
/* The ground of the big board is drawn once, and kept until its colours change. LAND.k says which ground it is. */
const LAND={k:'',s:''};
const isleLand=()=>N>7?[N,WORLD.ground,WORLD.look?SAVE.look||'':'-'].join():'';
/* All the tiles in a few shapes: one colour all over, the other on every second tile, and the lines between them. (Every
   second row and every second column, laid over each other, cancel out where they cross. What is left is a checker.) */
function isleTiles(g){const at=(r,c)=>{const q=pos(r,c);return q.x+' '+(q.y-H/2)},slab=(r,c,R,C)=>'M'+at(r,c)+'L'+at(r,C)+'L'+at(R,C)+'L'+at(R,c)+'Z';
let odd='',lines='';for(let i=0;i<=N;i++){if(i%2&&i<N)odd+=slab(i,0,i+1,N)+slab(0,i,N,i+1);lines+='M'+at(i,0)+'L'+at(i,N)+'M'+at(0,i)+'L'+at(N,i)}
return'<path d="'+slab(0,0,N,N)+'" fill="'+g[0]+'"/><path d="'+odd+'" fill="'+g[1]+'" fill-rule="evenodd"/><path d="'+lines+'" stroke="'+g[2]+'" stroke-width=".5" fill="none"/>'
+(WORLD.look?'<path d="M'+[[N-2,1],[N-2,N-2],[1,N-2],[1,N-1],[N-1,N-1],[N-1,1]].map(p=>at(p[0],p[1])).join('L')+'Z" fill="'+mixc(g[0],'#b18250',.78)+'" stroke="#6f4727" stroke-width=".8" stroke-opacity=".6"/>':'')}
/* Takes the ground as it is drawn, tile by tile, and joins it up. The cliff's faces become one shape each, the tiles are
   drawn as above, and the little marks are one path for all those of a kind in each part of the island. (In parts, and
   not one path for the whole island, so that the phone can pass over what isn't on the screen, and a twinkle only has
   the part around it painted again.) Last comes the grass that hangs over the edge. */
function isleJoin(html,g){const faces={},marks={},fringe={},loose=[];
html.replace(/<(polygon|ellipse|circle|path) ([^>]*?)\/>/g,(m,tag,text)=>{const a={};text.replace(/([\w-]+)="([^"]*)"/g,(_,k,v)=>{a[k]=v;return''});
if(a.class=='tile')return'';if(a.class||a.style||a.transform){loose.push(m);return''}
if(tag=='polygon'){(faces[a.fill]=faces[a.fill]||[]).push(...a.points.trim().split(/ +/).map(q=>q.split(',').map(Number)));return''}
let d=a.d;if(tag!='path'){const rx=+(a.rx||a.r),ry=+(a.ry||a.r);d='M'+(a.cx-rx)+' '+a.cy+'a'+rx+' '+ry+' 0 1 0 '+2*rx+' 0a'+rx+' '+ry+' 0 1 0 '+-2*rx+' 0'}
d=d.replace(/-?\d+\.\d{2,}/g,n=>''+Math.round(n*10)/10);
const at=/M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(d)||[0,0,0];
let look='';for(const k in a)if(!/^(d|cx|cy|rx|ry|r)$/.test(k))look+=' '+k+'="'+a[k]+'"';
const on=a.fill==g[0]||a.fill==g[1]?fringe:marks,key=look+'|'+Math.floor(at[1]/144)+'/'+Math.floor(at[2]/72);(on[key]=on[key]||[]).push(d);return''});
/* (a face is a row of leaning blocks: its two ends are all there is to it) */
const face=f=>{const p=faces[f],x=p.map(q=>q[0]),end=e=>p.filter(q=>q[0]==e).map(q=>q[1]),l=Math.min(...x),r=Math.max(...x),a=end(l),b=end(r);
return'<path d="M'+l+' '+Math.min(...a)+'L'+r+' '+Math.min(...b)+'V'+Math.max(...b)+'L'+l+' '+Math.max(...a)+'Z" fill="'+f+'"/>'};
const paths=o=>Object.keys(o).map(k=>'<path'+k.slice(0,k.lastIndexOf('|'))+' d="'+o[k].join('')+'"/>').join('');
return Object.keys(faces).map(face).join('')+'<g style="cursor:pointer">'+isleTiles(g)+'</g>'+paths(marks)+paths(fringe)+loose.join('')}
/* Puts the board on the screen: on the big one, what stands on the ground is drawn again and the ground stays. */
function isleShow(ground,rest){const w=$('world');if(N<=7){w.innerHTML=ground+rest;return}
const l=w.firstElementChild;if(!l||l.id!='land'||l.dataset.k!=LAND.k){w.innerHTML='<g id="land" data-k="'+LAND.k+'">'+LAND.s+'</g>'+rest;return}
while(l.nextSibling)l.nextSibling.remove();l.insertAdjacentHTML('afterend',rest)}
/* The tile under a tap. On a small board every tile is a shape of its own, and says so itself; so does a portal. On the
   big one it is worked out from where the finger was (the same sums as pinching, and pos() the other way round). */
function isleAt(e){const t=e.target;if(t&&t.dataset&&t.dataset.r!=null)return{r:+t.dataset.r,c:+t.dataset.c};if(N<=7)return null;
const b=$('board').getBoundingClientRect(),T=window.__lwhTurn,u=360/((T?b.height:b.width)||360);
const x=CAM.x+((T?e.clientY-b.top:e.clientX-b.left)*u-180)/CAM.z,y=CAM.y+((T?b.right-e.clientX:e.clientY-b.top)*u-(window.__lwhE||0)-150)/CAM.z;
const over=(x-180)/(W/2),down=(y-156)/(H/2)+N-1,r=Math.round((down-over)/2),c=Math.round((down+over)/2);return r<0||c<0||r>=N||c>=N?null:{r,c}}

/* ---- what stands where, and how to get there ---- */
/* Floods the board from where the pal is: for every tile it can walk to, the tile before it on the shortest way (-1 for
   one it can't). Tiles are numbered row by row. A walk, a piece put down and a pal's every step all ask this, and the
   board has 361 tiles now, so it counts in whole numbers and looks each tile up once. */
function isleWays(){const w=WORLD,n=N,full=new Uint8Array(n*n),by=new Int16Array(n*n).fill(-1),at=pet.r*n+pet.c,q=[at];
const on=t=>{if(t&&t.r>=0&&t.c>=0&&t.r<n&&t.c<n)full[t.r*n+t.c]=1},go=(k,from)=>{if(by[k]<0&&!full[k]){by[k]=from;q.push(k)}};
w.decor.forEach(d=>{if(!isFlat(d.a))on(d)});Object.values(w.npcs).forEach(on);w.spots.forEach(on);w.portals.forEach(on);(w.games||[]).forEach(on);on(w.gate);on(w.boss);on(w.shadow);by[at]=at;
for(let i=0;i<q.length;i++){const k=q[i],c=k%n;if(c<n-1)go(k+1,k);if(k<n*(n-1))go(k+n,k);if(c)go(k-1,k);if(k>=n)go(k-n,k)}return by}
function islePath(r,c){const by=isleWays(),n=N,at=pet.r*n+pet.c,p=[];let k=r*n+c;if(by[k]<0)return null;while(k!=at){p.unshift([(k-k%n)/n,k%n]);k=by[k]}return p}

/* ---- a game's portal ---- */
/* Where a finger counts as being on a portal: all you can see of it, and not only the tile it stands on. */
const isleHit=(p,d)=>'<path data-r="'+p.r+'" data-c="'+p.c+'" d="'+d+'" fill="none" style="pointer-events:all;cursor:pointer"/>';
const isleGame=(g,M)=>'<use href="#gp-'+g.id+'"/>'
+(g.daily&&ISLE_DONE&&ISLE_DONE.has(g.id)?S('circle',{cx:16,cy:-43,r:6.2,fill:'#e3c26a',stroke:'#3a2f1f','stroke-width':1})+'<path d="M12.9 -43l2.3 2.4l4.1 -4.7" stroke="#3a2f1f" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>':'')
+(M.has('game:'+g.id)?'<g transform="translate(0 -57) scale(.82)">'+marker(0,0)+'</g>':'')
+isleHit(g,'M-20 -48H20V-3H'+g.w+'V11H-'+g.w+'V-3H-20Z');
/* On the tile right behind one of these the pal would be out of sight: that portal turns to glass until it has gone. */
function isleVeil(r,c){(WORLD.games||[]).forEach(g=>{const e=$('game_'+g.id);if(e)e.style.opacity=g.r==r+1&&g.c==c+1?'.42':''})}
/* The tile you walk up to one from: the one on the boards, so that the pal stands beside it and not over its name. (The
   portal on the corner has two such tiles, and either will do.) */
const isleDoor=t=>{const g=(WORLD.games||[]).find(x=>x.r==t.r&&x.c==t.c);return!g||g.r==g.c?null:g.r==HN-1?{r:g.r-1,c:g.c}:{r:g.r,c:g.c-1}};
function isleGameSays(g){if(g.daily&&ISLE_DONE&&ISLE_DONE.has(g.id))say(g.n,'Done for today. There is a new one in the morning.',g.line);
else say(g.n,g.line,g.daily?'There is a new one every day.':g.party?g.alone?'On your own, or with friends':'For you and your friends':'');
choose([['Play '+g.n,()=>{ISLE_LEFT=g.id;say('Prayer Island','Have fun. The island will keep your place.');finishType();window.__lwhPost&&window.__lwhPost({t:'game',id:g.id})}],['Not yet',()=>say('Prayer Island','Take your time.'),'ghost']]);$('acts').classList.add('duo')}
/* the picture beside its words */
const isleFace=g=>PH+back(g.col)+S('circle',{cx:60,cy:96,r:58,fill:'url(#ph)',opacity:.8})+'<use href="#ga-'+g.id+'" transform="translate(4 41) scale(1.75)"/></svg>';

/* ---- from one side of the island to the other ---- */
/* The games' side is the land by the front edges. Everywhere else, the middle too, is the story's. */
const isleSide=()=>{const front=Math.min(HN-1-pet.r,HN-1-pet.c);return front<=3&&front<Math.min(pet.r,pet.c)?'games':'story'};
/* True when nothing else is going on: nobody speaking, walking or decorating, and no scene playing. */
const isleFree=()=>{const v=$('vn').dataset;return MODE=='hub'&&!busy&&!cutOn&&!DU&&!DECO.on&&v.state!='wait'&&!(v.state=='typing'&&v.after!='idle')};
const isleNext=()=>CHAPTERS.findIndex((c,i)=>!SAVE.done[c.id]&&unlocked(i));
const isleHint=()=>{const n=doneCount();return SAVE.finale?'The island is quiet now. Every stone portal stays open, so you can walk through any story again.':n==16?'Every stone portal is walked. The gate in the middle is open.':'Stone portals hold the story: '+n+' of 16 walked. The wooden ones are games.'};
/* A free tile to come down on. On the games' side: by the near corner, or beside the portal of the game given. On the
   story's: by the portal that comes next (or the gate, when that is next). Always a tile you could have walked to, and
   never one that is hidden behind a portal. */
function isleSpot(side,g){const i=isleNext(),p=i>=0?HUB_PORTALS[i]:null;
const at=g&&(isleDoor(g)||{r:g.r-1,c:g.c}),want=side=='games'?at?[at.r,at.c]:[HN-4,HN-4]:doneCount()==16&&!SAVE.finale?[HC+2,HC]:!p?[3,3]:p[1]==0?[p[0]+1,2]:[2,p[1]+1];
const by=isleWays();let to=null,near=1e9;
for(let r=0;r<HN;r++)for(let c=0;c<HN;c++){if(by[r*HN+c]<0||ISLE_GAMES.some(x=>x.r==r+1&&x.c==c+1))continue;const far=(r-want[0])*(r-want[0])+(c-want[1])*(c-want[1]);if(far<near){near=far;to={r,c}}}return to}
/* The pal hops over, in one go, with the view going along. HOP is the hop that is on (0 for none). */
let HOP=0,HOPS=0;
function isleHop(){if(!isleFree())return;const side=isleSide()=='games'?'story':'games',t=isleSpot(side);if(!t)return;
finishType();$('acts').innerHTML='';$('acts').className='acts';
const a=pos(pet.r,pet.c),b=pos(t.r,t.c),el=$('petEnt'),land=()=>{HOP=0;busy=false;pet=t;render();camOnPet();tapFx(t.r,t.c);SFX.step();
if(side=='story'&&!SAVE.intro){isleWelcome();return}
say('Prayer Island',side=='games'?'The games’ side. Tap a wooden portal to play.':isleNext()<0?isleHint():'The story’s side. Portal '+(isleNext()+1)+' is next.')};
setPetFace(b.x<a.x);SFX.whoosh();if(!el||window.__FAST||RM){land();return}
busy=true;window.__lwhHeld=false;zsort(el,99);
const me=HOP=++HOPS,low=$('land');if(low)low.insertAdjacentHTML('afterend','<ellipse id="hopShade" rx="12" ry="5" fill="#000" opacity=".3" style="pointer-events:none"/>');
const shade=$('hopShade'),cx=CAM.x,cy=CAM.y,z=CAM.z,high=Math.min(130,46+Math.hypot(b.x-a.x,b.y-a.y)*.2),t0=performance.now();
const fr=now=>{if(me!=HOP)return;const u=Math.max(0,Math.min(1,(now-t0)/720)),e=u<.5?2*u*u:1-2*(1-u)*(1-u),x=a.x+(b.x-a.x)*e,y=a.y+(b.y-a.y)*e,up=4*e*(1-e)*high;
el.setAttribute('transform','translate('+x.toFixed(2)+' '+(y-up).toFixed(2)+')');if(shade)shade.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+') scale('+(1-up/high*.45).toFixed(2)+')');
CAM.z=z+(1-z)*e;camTo(cx+(b.x-cx)*e,cy+(b.y-24-cy)*e);if(u<1)requestAnimationFrame(fr);else land()};requestAnimationFrame(fr)}
/* (the island was entered afresh in the middle of a hop: a pal was picked, or the game was reset) */
function isleStop(){if(HOP){HOP=0;busy=false}GLIDE=0}
/* The button for it says where it would take you, and rests while somebody is speaking. */
function isleBtn(){const b=$('sideBtn');if(!b)return;const to=isleSide()=='games'?'Story':'Games';if(b.textContent!=to){b.textContent=to;b.setAttribute('aria-label',to=='Games'?'Go to the games':'Go to the story')}b.style.display=DECO.on?'none':''}
try{new MutationObserver(()=>{const v=$('vn').dataset;$('sideBtn').classList.toggle('rest',v.state=='wait'||v.state=='typing'&&v.after!='idle')}).observe($('vn'),{attributes:true,attributeFilter:['data-state','data-after']})}catch(e){}

/* ---- the first time an island from before is opened at its new size: the Magi says so, and the view goes to look ---- */
let GLIDE=0,GLIDES=0;
function isleGlide(x,y,ms,done){const me=GLIDE=++GLIDES,x0=CAM.x,y0=CAM.y,t0=performance.now();if(RM||window.__FAST){camTo(x,y);done&&done();return}
const fr=now=>{if(me!=GLIDE||DRAG||busy||MODE!='hub')return;const u=Math.max(0,Math.min(1,(now-t0)/ms)),e=u<.5?2*u*u:1-2*(1-u)*(1-u);camTo(x0+(x-x0)*e,y0+(y-y0)*e);if(u<1)requestAnimationFrame(fr);else done&&done()};requestAnimationFrame(fr)}
function isleNews(){const by=pos(HN-2,HN-2);
speak([['The Magi','Look, little one. The island has grown. Everything you set down is still where you left it.']],()=>{isleGlide(by.x,by.y-60,1100);
speak([['The Magi','And wooden doors, by the water. Nothing whispers behind those. They are only for playing.']],()=>{SAVE.side=1;persist();const p=pos(pet.r,pet.c);isleGlide(p.x,p.y-24,800);say('Prayer Island',isleHint())})})}

/* ---- straight to the games' side ---- */
/* ISLE_QUIET: the island is being entered without a word. ISLE_CAME: they came for the games. */
let ISLE_QUIET=false,ISLE_CAME=false;
/* Puts the pal on the games' side, with no title screen, no welcome and no news: beside a game's portal when they come
   back from it, and by the near corner when they were sent here from somewhere else in the app. */
function isleTo(g,enter){ISLE_QUIET=ISLE_CAME=true;try{enter()}finally{ISLE_QUIET=false}
if(SAVE.intro&&!SAVE.side){SAVE.side=1;persist()}
const t=isleSpot('games',g);if(t){pet=t;render();camOnPet()}
say('Prayer Island',g?ISLE_BACK:'The games’ side. Tap a wooden portal to play.')}
/* The page was opened for the games: { at: 'games' }, and { game } when it is opened again after one. */
function isleBoot(){const b=window.__LWH||{};if(b.at!='games')return false;
/* (no music until it is allowed to play: on a page that nobody has touched yet it would all be saved up, and come at once) */
const loud=SND.on;isleTo(ISLE_GAMES.find(g=>g.id==b.game),()=>{SND.on=false;enterHub();SND.on=loud});
if(loud){const play=()=>{if(SND.on&&!SND.music&&MODE=='hub')playMusic(SND.kind,SND.shift)},a=AC();if(a&&a.state=='running')play();
window.addEventListener('pointerdown',()=>{AC();play()},{once:true,capture:true})}
return true}
/* The app asks for the games' side while the page is open. In the middle of a story nothing is thrown away: the app is
   told so, and shows its own list of games. */
window.__lwhGo=side=>{if(side!='games')return;if(MODE!='hub'){window.__lwhPost&&window.__lwhPost({t:'games'});return}
if(!$('ts').classList.contains('off')){$('ts').innerHTML='';isleTo(null,enterHub);return}
if(!isleFree()){isleTo(null,()=>leaveToIsland());return}
if(isleSide()=='games')camOnPet();else isleHop()};
`;

const css = `
/* a portal that has turned to glass (see isleVeil) */
[id^=game_]{transition:opacity .18s}
/* a game's two buttons stand side by side. On a short phone (an iPhone SE) the words above them make themselves small,
   leave out the picture that is on the portal anyway, and may reach a little further up over the foot of the board: so
   with the buttons out, everything there is to read is in sight without scrolling */
.acts.pick.duo{flex-direction:row;flex-wrap:nowrap}
.acts.pick.duo .btn{flex:1 1 0;width:auto;min-width:0}
.acts.pick.duo .ghost{flex:0 0 auto;padding:8px 18px}
@media (max-height:720px){
html:not(.lwhTall) .lwhlow:has(.duo){margin-top:-78px;padding-top:78px}
.lwhlow:has(.duo) .vn .body{min-height:0;padding:16px 16px 8px 20px}
.lwhlow:has(.duo) .vn .tag{left:18px}
.lwhlow:has(.duo) .vn .say{min-height:0;font-size:15px;line-height:1.35}
.lwhlow:has(.duo) .vn .por,.lwhlow:has(.duo) .vn .ref{display:none}
.acts.pick.duo{margin-top:6px}
.acts.pick.duo .btn{min-height:44px}
}
/* the way across rests while somebody is speaking, and all four buttons fit on the narrowest phone */
#sideBtn{transition:opacity .2s}
#sideBtn.rest{opacity:.5}
@media (max-width:345px){.stagebtns{gap:5px}.stagebtns #decoBtn,.stagebtns #sideBtn{padding:0 8px;font-size:14px}}
`;

/** Puts the bigger island and its games' side into the page. It goes after every other change to the island's code. */
function islandGames(swap) {
  const { games, defs } = gamesKit();
  const over = spots => JSON.stringify(spots.map(([r, c]) => [r + GREW, c + GREW]));

  // ---- the size; and everything that stood on the old island, the same few tiles over
  swap('const HN=13,HC=6;', `const HN=${SIZE},HC=${MID};`, "the island's size");
  swap(
    '/* hub geometry: 16 portals around the very edge of the island, every third tile, so the middle is free to decorate */\n' +
      'const HUB_PORTALS=[[0,3],[0,6],[0,9],[0,12],[3,12],[6,12],[9,12],[12,12],[12,9],[12,6],[12,3],[12,0],[9,0],[6,0],[3,0],[0,0]];',
    "/* hub geometry: the 16 story portals along the two edges at the back, from left to right. The games have the front. */\n" +
      `const HUB_PORTALS=${JSON.stringify(storyPlaces(SIZE, 16))};`,
    'where the story portals stand',
  );
  // (the first of them was right behind the gate, so the dove sat on top of it: it is the last to be used now)
  swap('const HUB_PALSPOTS=[[4,4],[4,6],[4,8],[6,4],[6,8],[8,4],[8,8]];', `const HUB_PALSPOTS=${over([[4, 6], [4, 8], [6, 4], [6, 8], [8, 4], [8, 8], [4, 4]])};`, "the pals' places");
  swap(
    "const HUB_EXTRA=[['winterlord',3,3,46],['swampking',9,3,46],['beloved',3,9,44]];",
    `const HUB_EXTRA=[['winterlord',${3 + GREW},${3 + GREW},46],['swampking',${9 + GREW},${3 + GREW},46],['beloved',${3 + GREW},${9 + GREW},44]];`,
    "the event pals' places",
  );
  swap('const TAVERN={r:8,c:6};', `const TAVERN={r:${8 + GREW},c:${6 + GREW}};`, "the tavern's place");
  swap("elder:{r:7,c:9,kind:'elder',name:'The Magi'}", "elder:{r:MAGI.r,c:MAGI.c,kind:'elder',name:'The Magi'}", 'where the Magi stands now');
  swap(
    "HUB_PALSPOTS.map(p=>p.join(',')),['7,9',TAVERN.r+','+TAVERN.c,HC+','+HC,'11,'+HC])",
    "HUB_PALSPOTS.map(p=>p.join(',')),ISLE_GAMES.map(g=>g.r+','+g.c),[MAGI.r+','+MAGI.c,TAVERN.r+','+TAVERN.c,HC+','+HC,(HC+5)+','+HC])",
    'the tiles the event pals leave alone',
  );
  swap('const[r,c]=HUB_PALSPOTS[i];return', 'const[r,c]=islePals()[i];return', 'where a pal stands');
  swap('pet=from!=null?nearFree(HUB_PORTALS[from]):{r:11,c:HC};', 'pet=from!=null?isleBeside(from):isleStart();', 'where you start, or come out of a story');
  swap('if(!blocked(R,C))return{r:R,c:C}}return{r:11,c:HC}}', 'if(!blocked(R,C))return{r:R,c:C}}return isleStart()}', 'when there is no room there');

  // ---- an island from before
  swap(
    'N=HN;if(!SAVE.island){SAVE.island=Object.assign({},DEFAULT_ISLAND);SAVE.nk=0}isleMigrate();\n' +
      "if(!SAVE.portalsEdge){HUB_PORTALS.forEach(([r,c],i)=>{const k=r+','+c,a=SAVE.island[k];if(a){delete SAVE.island[k];const[or,oc]=OLD_PORTALS[i],ok=or+','+oc;if(!SAVE.island[ok])SAVE.island[ok]=a}});SAVE.portalsEdge=true;persist()}",
    'isleStop();N=HN;isleMoved();if(!SAVE.island){SAVE.island=Object.assign({},DEFAULT_ISLAND);SAVE.nk=0}isleMigrate();isleClear();',
    'an island from before',
  );
  // the games are part of the island's world, beside the story's portals
  swap(
    "gate:{r:HC,c:HC,open:doneCount()==16||SAVE.unlockAll,lit:!!SAVE.finale},boss:null,shadow:null};",
    "games:ISLE_GAMES,gate:{r:HC,c:HC,open:doneCount()==16||SAVE.unlockAll,lit:!!SAVE.finale},boss:null,shadow:null};",
    "the games' portals on the island",
  );
  swap(
    "if(w.gate&&w.gate.r==r&&w.gate.c==c)return{type:'gate'};",
    "const gi=(w.games||[]).findIndex(p=>p.r==r&&p.c==c);if(gi>=0)return{type:'game',id:gi};\nif(w.gate&&w.gate.r==r&&w.gate.c==c)return{type:'gate'};",
    'what stands on a tile',
  );
  swap('if(w.portals.some(p=>p.r==r&&p.c==c))return true;', 'if(w.portals.concat(w.games||[]).some(p=>p.r==r&&p.c==c))return true;', 'where no piece can go');

  // ---- drawing it
  swap('<g id="nkdefs"></g>', `<g id="nkdefs"></g>\n${defs}`, "the games' drawings");
  swap(
    "lk=w.look?isleLook():null;let s='';\nfor(let r=0;r<N;r++)for(let c=0;c<N;c++){",
    "lk=w.look?isleLook():null,land=isleLand();let s='';\nif(!land||LAND.k!=land){for(let r=0;r<N;r++)for(let c=0;c<N;c++){",
    'the ground is drawn once (start)',
  );
  swap(
    's+=`<g style="pointer-events:none">${dt}</g>`}\nw.decor.filter(d=>isFlat(d.a))',
    's+=`<g style="pointer-events:none">${dt}</g>`}\nif(land){LAND.k=land;LAND.s=isleJoin(s,g);s=\'\'}}\nconst ground=s;s=\'\';\nw.decor.filter(d=>isFlat(d.a))',
    'the ground is drawn once (end)',
  );
  swap("$('world').innerHTML=s;hit=false;", "isleShow(ground,s);hit=false;if(w.games){isleVeil(pet.r,pet.c);isleBtn()}", 'putting the board on the screen');
  swap("let dt='';\nif(w.ground=='snow')dt=", "let dt='';const way=N>7?isleWay(r,c):0;\nif(way)dt=isleWayArt(way,r,x,y,k0,k1);\nelse if(w.ground=='snow')dt=", 'the way round the island');
  // (the dark island of the finale twinkles; twice the tiles may not mean twice the twinkles)
  swap("else dt=k0>.55?S('circle',{class:'tw'", "else dt=k0>(N>7?.8:.55)?S('circle',{class:'tw'", 'twinkles in the dark');
  swap(
    "(M.has('portal:'+i)?marker(x,y-56):'')}));",
    "(M.has('portal:'+i)?marker(x,y-56):'')+(w.games?isleHit(p,'M-13 3V-42H13V3Z'):'')}));\n" +
      "(w.games||[]).forEach(p=>E.push({id:'game_'+p.id,r:p.r,c:p.c,g:()=>isleGame(p,M)}));",
    'the portals on the board',
  );
  // something new at the first daily game, once the story has been begun
  swap(
    "if(!SAVE.intro)m.add('npc:elder')}",
    "if(!SAVE.intro)m.add('npc:elder');if(SAVE.intro||ISLE_CAME){const d=ISLE_GAMES.find(g=>g.daily);if(d&&ISLE_DONE&&!ISLE_DONE.has(d.id))m.add('game:'+d.id)}}",
    'what is new today',
  );

  // ---- getting about
  swap('function pathTo(r,c,maxSteps){', 'function pathTo(r,c,maxSteps){if(N>7)return islePath(r,c);', 'finding the way');
  swap(
    "function islandReachable(){const{d}=bfs(pet);d[key(pet.r,pet.c)]=0;const ok=t=>[[0,1],[1,0],[0,-1],[-1,0]].some(([a,b])=>key(t.r+a,t.c+b) in d)||adj(pet,t);\n" +
      ' return WORLD.portals.every(ok)&&ok(WORLD.gate)&&Object.values(WORLD.npcs).every(ok)}',
    "function islandReachable(){const by=isleWays(),n=N,ok=t=>[[0,1],[1,0],[0,-1],[-1,0]].some(([a,b])=>{const r=t.r+a,c=t.c+b;return r>=0&&c>=0&&r<n&&c<n&&by[r*n+c]>=0});\n" +
      ' return WORLD.portals.every(ok)&&(WORLD.games||[]).every(ok)&&ok(WORLD.gate)&&Object.values(WORLD.npcs).every(ok)}',
    'what can be walked up to',
  );
  swap(
    'function approach(t,done){if(adj(pet,t)){',
    'function approach(t,done){const door=isleDoor(t),way=door&&(door.r==pet.r&&door.c==pet.c?[]:pathTo(door.r,door.c));\n' +
      'if(way){walk(way,()=>{setPetFace((t.c-pet.c)-(t.r-pet.r)<0);done()});return}\nif(adj(pet,t)){',
    "walking up to a game's portal",
  );
  // A tap while words were being written only finished the words. On the island, where nobody is speaking but the island
  // itself, it finishes them and still does what it was for.
  swap(
    "if($('vn').dataset.state!='idle'){advanceVN();return}",
    "if($('vn').dataset.state!='idle'){const v=$('vn').dataset;if(MODE=='hub'&&v.state=='typing'&&v.after=='idle')finishType();else{advanceVN();return}}",
    'a tap while the island is saying something',
  );
  swap('const t=e.target;if(t.dataset.r==null)return;const r=+t.dataset.r,c=+t.dataset.c;', 'const t=isleAt(e);if(!t)return;const{r,c}=t;', 'the tile under a tap');
  swap('zsort(lwhEl,Math.max(pet.r+pet.c,r+c)+.1)};', 'zsort(lwhEl,Math.max(pet.r+pet.c,r+c)+.1);isleVeil(r,c)};', 'walking behind a portal');
  // the pals keep to the middle, where the old island was
  swap('&&Math.abs(p.r-HUB_PALSPOTS[0][0])<12);', '&&Math.abs(p.r-HC)<6&&Math.abs(p.c-HC)<6);', 'how far a pal wanders');
  swap('<button id="decoBtn">Decorate</button></div>', '<button id="decoBtn">Decorate</button><button id="sideBtn">Games</button></div>', 'the button to the other side');
  swap("$('decoBtn').onclick=toggleDeco;", "$('decoBtn').onclick=toggleDeco;\n$('sideBtn').onclick=isleHop;", 'the button to the other side (pressed)');

  // ---- the view: out far enough to see all of it; and decorating starts where you are, not in the middle
  swap('CAM.z=Math.max(.42,CAM.z-.15)', 'CAM.z=Math.max(.36,CAM.z-.15)', 'how far the button zooms out');
  swap('const lo=N>7?.42:1,', 'const lo=N>7?.36:1,', 'how far a pinch zooms out');
  swap('CAM.z=.62;camTo(pos(HC,HC).x,pos(HC,HC).y);', 'CAM.z=.62;window.__lwhHeld=false;camTo(pos(pet.r,pet.c).x,pos(pet.r,pet.c).y);', 'the view while decorating');
  swap("$('decoBtn').textContent=DECO.on?'Done':'Decorate';", "$('decoBtn').textContent=DECO.on?'Done':'Decorate';isleBtn();", 'no hopping while decorating');

  // ---- a game's portal, tapped
  swap(
    'function hubInteract(s){\n',
    "function hubInteract(s){\nif(s.type=='game'){isleGameSays(ISLE_GAMES[s.id]);return}\nif((s.type=='portal'||s.type=='gate')&&!SAVE.intro){isleWelcome();return}\n",
    "a tap on a game's portal",
  );
  swap(
    "if(base=='The gate')return{svg:P.gate()};",
    "if(base=='The gate')return{svg:P.gate()};\n {const g=MODE=='hub'&&ISLE_GAMES.find(x=>x.n==base);if(g)return{svg:isleFace(g)}}",
    "a game's picture beside its words",
  );

  // ---- what is said on the island, where it was only true of the story's portals
  swap(
    "['The Magi','Every portal here opens onto a place where fear once spoke louder than love. Sixteen of them. I have walked through all of them myself, and I was afraid in every one.'],['The Magi','And in the middle, a gate. Something waits behind it that has been whispering to you your whole life.'],",
    "['The Magi','Every stone portal here opens onto a place where fear once spoke louder than love. Sixteen of them. I have walked through all of them myself, and I was afraid in every one.'],['The Magi','And in the middle, a gate. Something waits behind it that has been whispering to you your whole life.'],['The Magi','The wooden doors by the water are only for playing. A long road needs that, too.'],",
    'the Magi tells a new player about the two sides',
  );
  swap(
    "()=>{SAVE.intro=true;persist();render();say('Prayer Island','Tap a tile to walk. Tap a portal to step through.')}));\nelse say('Prayer Island',SAVE.finale?'The island is quiet now. Every portal stays open, so you can walk through any story again.':`Tap a portal to step through. ${doneCount()} of 16 complete.`)}",
    "()=>{SAVE.intro=true;SAVE.side=1;persist();render();say('Prayer Island','Tap a tile to walk. Stone portals hold the story. The wooden ones are games.')}))}",
    'what the island says when the Magi has done',
  );
  // (his welcome was the end of enterHub. It is a piece of its own now: somebody who comes for the games gets it when
  // they first turn to the story)
  swap(
    "if(!SAVE.intro)cutIn({kick:'Prayer Island',",
    "if(ISLE_QUIET)return;if(!SAVE.intro)isleWelcome();else if(!SAVE.side)isleNews();else say('Prayer Island',isleHint())}\nfunction isleWelcome(){cutIn({kick:'Prayer Island',",
    "the Magi's welcome",
  );
  swap(
    "speak([['The Magi','Welcome home, little one. Every portal is a place where fear spoke louder than love. Start with the first.']],()=>{SAVE.intro=true;persist();render()});",
    "speak([['The Magi','Welcome home, little one. Every stone portal is a place where fear spoke louder than love. Start with the first.']],()=>{SAVE.intro=true;SAVE.side=1;persist();render()});",
    'the Magi, if he is asked first',
  );
  swap("SAVE.finale?'You came home. Every portal is open.'", "SAVE.finale?'You came home. Every stone portal is open.'", 'the line at the top, at the end');
  swap(':`Portals walked: ${n} of 16`;', ':`Stone portals walked: ${n} of 16`;', 'the line at the top');

  // ---- the finale is on the same board, with the story's portals in an arc behind it: the view takes them in
  swap('CAM.z=.9;camTo(pos(HC+1,HC).x,pos(HC+1,HC).y-40);', 'CAM.z=.9;camTo(pos(HC,HC).x,pos(HC,HC).y-88);', 'the view in the finale');
  swap(
    'SAVE.evolved=true;persist();drawSky();render();\ncutIn(',
    'SAVE.evolved=true;persist();drawSky();render();CAM.z=.48;camTo(pos(HC,HC).x,pos(HC,HC).y-30);\ncutIn(',
    'every portal lights up',
  );

  // ---- and straight here, for the games
  swap('drawSky();showTitle();\n}', 'drawSky();isleBoot()||showTitle();\n}', 'opened for the games');
  swap('function enterHub(from){', `${runtime(games)}\nfunction enterHub(from){`, "the games' side");
  swap('</head>', `<style>${css}</style>\n</head>`, "the games' side (style)");
}

module.exports = { SIZE, GREW, storyPlaces, gamePlaces, gamesAndPlaces, isleGrow, bigIsland, gamesList, gamesKit, islandGames };
