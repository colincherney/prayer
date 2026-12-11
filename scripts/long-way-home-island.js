// The story game's island is decorated with the Prayer Nook's own decorations. This works out how each nook piece
// stands on an island tile and writes the JavaScript that scripts/build-long-way-home.js puts into the game page:
//
//   const { islandKit } = require('./long-way-home-island');
//   islandKit({ catalogue, order, start }) -> { script, pieces, own, bytes }
//
// `catalogue` is every id in the design page's own catalogue, `order` the ids its tray shows and `start` the island a
// new player is given; they are only used to check that nothing in the design page has been left out.
//
// The drawings come from the app's nook code (see nook-island-art.js), so the island and the nook can't drift apart:
// the same piece is the same picture in both, under the same name, and the tray offers a piece when the nook does:
// the ones everybody has, the locked ones the player owns, and none before the day it comes out (the app hands over
// which locked pieces the player owns and which pieces aren't out yet).
//
// An island has ground but no walls and no ceiling, so:
//   - what stands on the nook's floor stands on a tile, and rugs lie flat on it (you can walk over those);
//   - what hangs on the nook's wall is put up on a wooden post;
//   - what hangs from the nook's ceiling hangs from a crook, and the long strings are strung between two poles;
//   - a few pieces are the room itself rather than a thing in it, and stay in the nook (STAYS_IN_NOOK).
//
// The island also keeps the outdoor pieces that were never nook decorations (ISLAND_OWN): its trees, flower beds,
// rocks, the well, the tent... Those are everybody's. So are its own cypress, fire pit, bench and flagstones, which
// a new island starts with: the nook has pieces of those names too, but they're locked there (two aren't even out
// yet), and an island that everybody is given must only be made of what everybody has.

const fs = require('fs');
const path = require('path');
const { nookPieces } = require('./nook-island-art');

/** The whole-wall arch, the corner cobweb, the ivy that grows up the wall, the web around the companion, the sunbeam. */
const STAYS_IN_NOOK = new Set(['glass', 'web', 'ivy', 'prayerweb', 'skylight']);
/** Floor pieces that lie flat: drawn under whoever walks over them. */
const FLAT = new Set(['bluerug', 'rug', 'roundrug', 'starrug', 'reedmat', 'flagstones', 'mossbed', 'wreath']);
/** Ceiling pieces that are one long string. */
const STRUNG = new Set(['lights', 'garland', 'flagbunting', 'driedgarland', 'canopy', 'lanterntrio', 'fairycurtain']);

/** How tall a standing piece is on the island, in board units (a tile is 48 wide and 24 deep; a person is about 30). */
const TALL = {
  treeL: 44, treeR: 44,
  lantern: 40, tallolive: 40, cypress: 40, palm: 40,
  floorlamp: 34, clock: 34, pillar: 34, birdcage: 34, ladder: 34,
  bookcase: 30, easel: 30, pilgrimlantern: 30, candelabra: 30, sunflowers: 30,
  chair: 28, rocker: 28, wheat: 28, censer: 28,
  scripture: 26, lily: 26,
  plant: 24, kneeler: 24, bookpile: 24, candletable: 24, candles: 22, jackolantern: 20,
  firepit: 20, bench: 20, hay: 18, pillowpile: 16, cushion: 12,
};
const WIDEST = { treeL: 40, treeR: 40, palm: 40 };

/**
 * The island's own pieces: [id, name, the design page's id for the drawing]. Where the design page used a nook id
 * for something that isn't that nook piece (its "rose" is a bed of roses, the nook's a rose window), or for one the
 * starting island needs but the nook keeps locked (cypress, firepit, bench, flagstones), the island's piece gets an
 * id of its own here and MOVED sends old saves and the starting island to it.
 */
const ISLAND_OWN = [
  ['pine', 'Pine', 'treeR'],
  ['palmtree', 'Palm', 'palm'],
  ['cypresstree', 'Cypress', 'cypress'],
  ['lilies', 'Lily bed', 'lily'],
  ['roses', 'Rose bed', 'rose'],
  ['sunbed', 'Sunflower bed', 'sunflowers'],
  ['reeds', 'Reeds', 'reeds'],
  ['rock', 'Rock', 'rock'],
  ['fountain', 'Fountain', 'fountain'],
  ['well', 'Well', 'well'],
  ['chapel', 'Chapel', 'chapel'],
  ['tent', 'Tent', 'tent'],
  ['boat', 'Boat', 'boat'],
  ['table', 'Feast table', 'table'],
  ['gardenbench', 'Bench', 'bench'],
  ['campfire', 'Fire pit', 'firepit'],
  ['crate', 'Crate', 'crate'],
  ['pavers', 'Flagstones', 'flagstones'],
  ['path', 'Path', 'path'],
];
/**
 * Islands saved before the nook's pieces came, and the island a new player is given: what each of the design page's
 * ids is now. (Its olive tree is the nook's own olive tree, which everybody has.) Every other old id is the nook
 * piece of the same id.
 */
const MOVED = {
  tallolive: 'treeR', treeR: 'pine', palm: 'palmtree', lily: 'lilies', rose: 'roses', sunflowers: 'sunbed',
  cypress: 'cypresstree', firepit: 'campfire', bench: 'gardenbench', flagstones: 'pavers',
};

const r2 = n => Math.round(n * 100) / 100;
const r4 = n => Math.round(n * 10000) / 10000;

// ---------------------------------------------------------------- the nook's four picture pieces, at island size
/** Reads the width and height out of a PNG file's header. */
function pngSize(bytes) {
  return { w: bytes.readUInt32BE(16), h: bytes.readUInt32BE(20) };
}
/**
 * A PNG made smaller: each new pixel is the average of the pixels it covers (colours weighted by how solid they are,
 * so see-through edges don't go dark). Null when it can't be done here, and the caller uses the nook's own small copy.
 */
function shrunk(file, wide) {
  let PNG;
  try {
    ({ PNG } = require('pngjs'));
  } catch {
    return null;
  }
  const src = PNG.sync.read(fs.readFileSync(file));
  if (src.width <= wide) return null;
  const w = wide, h = Math.max(1, Math.round(src.height * wide / src.width));
  const out = new PNG({ width: w, height: h });
  const sx = src.width / w, sy = src.height / h;
  for (let y = 0; y < h; y++) {
    const y0 = y * sy, y1 = (y + 1) * sy;
    for (let x = 0; x < w; x++) {
      const x0 = x * sx, x1 = (x + 1) * sx;
      let r = 0, g = 0, b = 0, a = 0, area = 0;
      for (let yy = Math.floor(y0); yy < Math.ceil(y1); yy++) {
        const hy = Math.min(y1, yy + 1) - Math.max(y0, yy);
        for (let xx = Math.floor(x0); xx < Math.ceil(x1); xx++) {
          const part = hy * (Math.min(x1, xx + 1) - Math.max(x0, xx));
          const i = (yy * src.width + xx) * 4;
          const alpha = src.data[i + 3] * part;
          r += src.data[i] * alpha;
          g += src.data[i + 1] * alpha;
          b += src.data[i + 2] * alpha;
          a += alpha;
          area += part;
        }
      }
      const o = (y * w + x) * 4;
      out.data[o] = a ? Math.round(r / a) : 0;
      out.data[o + 1] = a ? Math.round(g / a) : 0;
      out.data[o + 2] = a ? Math.round(b / a) : 0;
      out.data[o + 3] = Math.round(a / area);
    }
  }
  return PNG.sync.write(out, { deflateLevel: 9 });
}
/**
 * The picture for a piece that is `units` board units across (or tall) on the island. Zoomed all the way in on a
 * sharp phone screen a board unit is about 5 pixels, so that is as big as the picture needs to be.
 */
function pictureFor(piece, units, upright) {
  const need = Math.ceil(units * 5);
  const small = fs.readFileSync(piece.thumb);
  const size = pngSize(small);
  if ((upright ? size.h : size.w) >= need) return small;
  const full = pngSize(fs.readFileSync(piece.file));
  const wide = upright ? Math.ceil(need * full.w / full.h) : need;
  return shrunk(piece.file, wide) || small;
}

// ---------------------------------------------------------------- how each piece stands on a tile
/**
 * The view box of a piece's picture in the decorate tray (which is 58 by 52): everything nkArt draws for it at
 * (0, 0), stand and shadow included, as big as it will go.
 */
function trayBox(kind, w, h) {
  const edges = {
    f: [-w / 2, w / 2, -h / 2, h / 2],
    g: [-Math.max(w / 2, 8), Math.max(w / 2, 8), 2 - h, 4],
    c: [-12, 12, -5 - h, 5],
    p: [-Math.max(w / 2, 5), Math.max(w / 2, 5), -14 - h, 3],
    h: [Math.min(-10, 3 - w / 2), 3 + w / 2, -48, 3],
    l: [-22, 22, -32, 3],
    a: [-w / 2, w / 2, -20 - h, 4],
  }[kind];
  const [x0, x1, top, bottom] = edges;
  const shape = 58 / 52;
  const wide = Math.max(x1 - x0 + 4, (bottom - top + 4) * shape);
  const tall = wide / shape;
  return [r2((x0 + x1) / 2 - wide / 2), r2((top + bottom) / 2 - tall / 2), r2(wide), r2(tall)].join(' ');
}

function placed() {
  const pieces = {};
  const drawings = {};
  for (const p of nookPieces()) {
    if (STAYS_IN_NOOK.has(p.id)) continue;
    const b = p.solid;
    // kind: g stands on the ground, f lies flat, c the cross on its stone, p on a post, h from a crook,
    // l strung between poles, a in the air (the bats)
    let kind, scale, ay, ox = 0, oy;
    if (p.slot === 'floor' || p.slot === 'left' || p.slot === 'right') {
      if (FLAT.has(p.id)) {
        kind = 'f';
        scale = Math.min(40 / b.w, 20 / b.h);
        ay = b.y + b.h / 2;
        oy = 0;
      } else {
        kind = 'g';
        const tall = TALL[p.id] || (b.h / b.w >= 1.7 ? 34 : 24);
        scale = Math.min(tall / b.h, (WIDEST[p.id] || 32) / b.w);
        ay = b.y + b.h;
        oy = 2;
      }
    } else if (p.slot === 'wall') {
      if (p.id === 'cross') {
        kind = 'c';
        scale = 28 / b.h;
        ay = b.y + b.h;
        oy = -5;
      } else {
        kind = 'p';
        scale = Math.min(24 / b.w, 24 / b.h);
        ay = b.y + b.h;
        oy = -14;
      }
    } else if (p.slot === 'hang') {
      if (p.id === 'bats') {
        kind = 'a';
        scale = 30 / b.w;
        ay = b.y + b.h;
        oy = -20;
      } else if (STRUNG.has(p.id)) {
        kind = 'l';
        scale = Math.min(40 / b.w, 22 / b.h);
        ay = b.y;
        oy = -30;
      } else {
        kind = 'h';
        scale = Math.min(22 / b.w, 30 / b.h);
        ay = b.y;
        ox = 3;
        oy = -44;
      }
    } else continue; // (anything else isn't a thing to put down)

    let art;
    if (p.file) {
      // the nook's picture, at the place the nook gives it
      const upright = b.h > b.w;
      const data = pictureFor(p, (upright ? b.h : b.w) * scale, upright).toString('base64');
      art = `<image href="data:image/png;base64,${data}" x="${p.box.x}" y="${p.box.y}" width="${p.box.w}" height="${p.box.h}" preserveAspectRatio="xMidYMid meet"/>`;
    } else {
      // Ids inside a drawing (a gradient, a clip) get a prefix so they can't meet an id of the game's, and numbers
      // lose the digits nobody can see.
      art = p.svg
        .replace(/ id="([^"]+)"/g, ' id="nk--$1"')
        .replace(/url\(#([^)]+)\)/g, 'url(#nk--$1)')
        .replace(/href="#([^"]+)"/g, 'href="#nk--$1"')
        .replace(/-?\d+\.\d{5,}/g, n => String(r4(+n)));
    }
    if (/<script|\son\w+=/i.test(art)) throw new Error(`long-way-home-island: ${p.id} has something other than a drawing in it`);
    drawings[p.id] = `<g id="nk-${p.id}">${art}</g>`;
    const cx = b.x + b.w / 2;
    const w = b.w * scale, h = b.h * scale;
    pieces[p.id] = [p.name, kind, r4(scale), r2(ox - cx * scale), r2(oy - ay * scale), r2(w), r2(h), p.locked ? 0 : 1, trayBox(kind, w, h)];
  }
  return { pieces, drawings };
}

/**
 * The code for inside the game's own script, straight after its decArt and isFlat. There S (a tag), sh (a shadow on
 * the ground), box (a little block), $ (an element by id), CAT (the design page's catalogue) already exist, and
 * SAVE, persist, DECO and decoTray will by the time any of this is called.
 *
 *   ISLE[id]         { n: name, art: (x, y) => svg, flat, nook, free, vb: the view box of its tray picture }
 *   isleArt(id)      its drawing function, or undefined for an id this island doesn't know
 *   isleMigrate()    turns an island saved before the nook's pieces came into one of these (once)
 *   isleTray(mk)     fills the decorate tray: the nook pieces you have, then the island's own
 *   __lwhNook(ids, off)   the app says which locked nook pieces the player owns (['*'] for all of them) and which
 *                         nook pieces aren't out yet (the page is given both when it opens, too: nook and off)
 */
function runtime(pieces, drawings) {
  return `
/* ---- Prayer Island is decorated with the Prayer Nook's own pieces (made by scripts/long-way-home-island.js) ---- */
const NK=${JSON.stringify(pieces)};
const NKD=${JSON.stringify(drawings)};
const NKIN={};
const nkNeed=id=>{if(NKIN[id])return;const d=$('nkdefs');if(!d)return;NKIN[id]=1;d.insertAdjacentHTML('beforeend',NKD[id])};
const nkArt=id=>{const p=NK[id],k=p[1],w=p[5],h=p[6];return(x,y)=>{nkNeed(id);
const u='<use href="#nk-'+id+'" transform="translate('+(x+p[3]).toFixed(2)+' '+(y+p[4]).toFixed(2)+') scale('+p[2]+')"/>';
if(k=='f')return u;
if(k=='g')return sh(x,y+1,Math.max(5,Math.min(15,w*.45)))+u;
if(k=='c')return sh(x,y+1,11)+box(x,y,9,4.5,5,'#9a948a','#7f7a72')+u;
if(k=='p')return sh(x,y,6)+S('rect',{x:x-1.3,y:(y-14-h/2).toFixed(2),width:2.6,height:(14+h/2).toFixed(2),fill:'#6b4a34'})+S('rect',{x:x-4,y:y-1.5,width:8,height:2.4,rx:1.2,fill:'#5a3d2a'})+u;
if(k=='h')return sh(x-6,y,5)+'<path d="M'+(x-6)+' '+y+' V'+(y-40)+' Q'+(x-6)+' '+(y-47)+' '+(x-1)+' '+(y-47)+' Q'+(x+3)+' '+(y-47)+' '+(x+3)+' '+(y-43.5)+'" stroke="#3b2f2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>'+S('rect',{x:x-9,y:y-1.5,width:6,height:2.4,rx:1.2,fill:'#3b2f2a'})+u;
if(k=='l')return sh(x-20,y,4)+sh(x+20,y,4)+S('rect',{x:x-21,y:y-32,width:2,height:32,fill:'#6b4a34'})+S('rect',{x:x+19,y:y-32,width:2,height:32,fill:'#6b4a34'})+u;
return sh(x,y,Math.max(5,w*.3))+u}};
const ISLE={},ISLE_ORDER=[];
Object.keys(NK).forEach(id=>{const p=NK[id];ISLE[id]={n:p[0],art:nkArt(id),flat:p[1]=='f',nook:1,free:!!p[7],vb:p[8]};ISLE_ORDER.push(id)});
${JSON.stringify(ISLAND_OWN)}.forEach(([id,n,from])=>{const c=CAT[from];ISLE[id]={n,art:c.art,flat:!!c.flat,vb:'-24 -46 48 54'};ISLE_ORDER.push(id)});
const isleArt=a=>ISLE[a]&&ISLE[a].art;
let NKOWN=new Set(window.__LWH&&Array.isArray(window.__LWH.nook)?window.__LWH.nook:[]);
let NKOFF=new Set(window.__LWH&&Array.isArray(window.__LWH.off)?window.__LWH.off:[]);
window.__lwhNook=(ids,off)=>{NKOWN=new Set(Array.isArray(ids)?ids:[]);if(Array.isArray(off))NKOFF=new Set(off);try{if(DECO.on)decoTray()}catch(e){}};
function isleMigrate(){if(SAVE.nk)return;const mv=${JSON.stringify(MOVED)};for(const k in SAVE.island){const a=SAVE.island[k];if(mv[a])SAVE.island[k]=mv[a]}SAVE.nk=1;persist()}
/* A nook piece is offered when the nook would offer it: it's out (NKOFF lists the ones that aren't yet), and it's
   one everybody has or the player owns it. A piece that is standing on the island already stays the player's to
   move about, whatever happens later (SAVE.kept). */
function isleTray(mk){const a=$('acts'),here=new Set(Object.values(SAVE.island||{}));if(!SAVE.kept)SAVE.kept={};
const all=NKOWN.has('*');
const mine=ISLE_ORDER.filter(id=>{const c=ISLE[id];if(!c.nook)return false;if(!NKOFF.has(id)&&(c.free||all||NKOWN.has(id)))return true;if(here.has(id))SAVE.kept[id]=1;return !!SAVE.kept[id]});
const own=ISLE_ORDER.filter(id=>!ISLE[id].nook);
if(DECO.sel!='remove'&&!mine.includes(DECO.sel)&&!own.includes(DECO.sel))DECO.sel=mine[0]||own[0];
const sec=t=>{const d=document.createElement('div');d.className='decosec';d.textContent=t;a.appendChild(d)};
const put=id=>{const c=ISLE[id];mk(id,c.n,'<svg viewBox="'+c.vb+'">'+c.art(0,0)+'</svg>');if(c.n.length>12)a.lastElementChild.classList.add(c.n.length>18?'xl':'long')};
sec('Your nook');mine.forEach(put);sec('The island');own.forEach(put)}
`;
}

function islandKit({ catalogue, order, start }) {
  const { pieces, drawings } = placed();
  const known = new Set(catalogue);
  for (const [id, , from] of ISLAND_OWN) {
    if (pieces[id]) throw new Error(`long-way-home-island: the island's own "${id}" has the same id as a nook piece`);
    if (!known.has(from)) throw new Error(`long-way-home-island: the design page no longer has "${from}" (the island's own ${id})`);
  }
  const own = new Set(ISLAND_OWN.map(o => o[0]));
  const now = id => MOVED[id] || id;
  // Everything the design page lets you put down, and everything a new island starts with, has to be something this
  // island knows: a new piece in the design page must be given a place here, not dropped without a word.
  for (const id of [...order, ...Object.values(start)]) {
    if (!pieces[now(id)] && !own.has(now(id))) {
      throw new Error(`long-way-home-island: the design page has an island piece "${id}" that is neither a nook piece nor in ISLAND_OWN`);
    }
  }
  for (const [from, to] of Object.entries(MOVED)) {
    if (!known.has(from)) throw new Error(`long-way-home-island: MOVED sends "${from}" on, but the design page never had it`);
    if (!pieces[to] && !own.has(to)) throw new Error(`long-way-home-island: MOVED sends "${from}" to "${to}", which isn't a piece`);
  }
  // The island every new player is given may only be made of what every player has: the island's own pieces and the
  // nook pieces nobody has to buy. (A locked piece standing there would be handed out free, before its day if it
  // isn't out yet.) Give such a piece an island version of its own in ISLAND_OWN and MOVED.
  for (const id of new Set(Object.values(start).map(now))) {
    if (!own.has(id) && !pieces[id][7]) {
      throw new Error(`long-way-home-island: the starting island has "${id}", a nook piece that is locked in the nook`);
    }
  }
  const script = runtime(pieces, drawings);
  return { script, pieces, own: [...own], bytes: script.length };
}

module.exports = { islandKit, STAYS_IN_NOOK, ISLAND_OWN, MOVED };

// node scripts/long-way-home-island.js <file.html>  writes a sheet of every nook piece on a tile, to look them over.
if (require.main === module) {
  const out = process.argv[2];
  if (!out) throw new Error('give a file to write the sheet to');
  const { pieces, drawings } = placed();
  const code = runtime(pieces, drawings).split('const ISLE={}')[0];
  fs.writeFileSync(out, `<!doctype html><meta charset="utf-8"><title>island pieces</title>
<body style="margin:0;background:#0c1328"><svg id="sheet" xmlns="http://www.w3.org/2000/svg"><defs id="nkdefs"></defs></svg><script>
const $=id=>document.getElementById(id);
const S=(t,a)=>'<'+t+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>';
const sh=(x,y,rx=10)=>S('ellipse',{cx:x,cy:y,rx,ry:rx/2.2,fill:'rgba(0,0,0,.3)'});
const box=(x,y,a,b,h,l,r)=>S('polygon',{points:(x-a)+','+y+' '+x+','+(y+b)+' '+x+','+(y+b-h)+' '+(x-a)+','+(y-h),fill:l})+S('polygon',{points:x+','+(y+b)+' '+(x+a)+','+y+' '+(x+a)+','+(y-h)+' '+x+','+(y+b-h),fill:r});
${code}
const ids=Object.keys(NK),cols=10,CW=64,CH=74,Z=3;let s='';
ids.forEach((id,i)=>{const x=(i%cols)*CW+CW/2,y=Math.floor(i/cols)*CH+56;
s+=S('polygon',{points:x+','+(y-12)+' '+(x+24)+','+y+' '+x+','+(y+12)+' '+(x-24)+','+y,fill:(i+Math.floor(i/cols))%2?'#5d9a55':'#6aa860'})
+nkArt(id)(x,y)+'<text x="'+x+'" y="'+(y+17)+'" text-anchor="middle" font-family="sans-serif" font-size="4.6" fill="#fff">'+id+' ('+NK[id][1]+')</text>'});
const el=$('sheet');el.setAttribute('viewBox','0 0 '+cols*CW+' '+Math.ceil(ids.length/cols)*CH);el.setAttribute('width',cols*CW*Z);el.setAttribute('height',Math.ceil(ids.length/cols)*CH*Z);
el.insertAdjacentHTML('beforeend','<rect width="100%" height="100%" fill="#2c4a7a"/>'+s);
</script>`);
  console.log(`wrote ${path.basename(out)}: ${Object.keys(pieces).length} pieces, ${(JSON.stringify(drawings).length / 1024).toFixed(0)} KB of drawings`);
}
