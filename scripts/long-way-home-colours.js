// The story game's island can change colour: Meadow (as it always was), Desert, Frost, Autumn and Blossom. The player
// picks one in the Decorate tray, and it is kept in the save with the island's decorations (SAVE.look).
//
//   const { islandColours } = require('./long-way-home-colours');
//   islandColours(swap)     // swap(from, to, what) replaces text that is in the game page exactly once
//
// A look is the ground (three shades: the two squares of the checker and the line between them), the earth and stone
// of the cliff under it, and the sea round it. Seas stay dark, because the island's sky is a night sky. Only the island
// wears a look: the chapters and the meadow behind the title screen keep the ground they were written with
// (WORLD.look is set on the island alone).
//
// Each look draws no more shapes on a tile than the meadow's grass does, so a new colour costs nothing to draw.

const LOOKS = {
  meadow: { n: 'Meadow', g: 'grass' },
  desert: { n: 'Desert', g: 'sand', e: ['#b98a56', '#9c7244'], st: ['#8c6b4d', '#74573e'], sea: '#1c3a48' },
  frost: { n: 'Frost', g: 'snow', e: ['#93b4d0', '#7a9dbc'], st: ['#5e7a99', '#4c6582'], sea: '#1b3048' },
  autumn: { n: 'Autumn', g: 'fall', sea: '#241f3a' },
  blossom: { n: 'Blossom', g: 'bloom', e: ['#7b5262', '#654150'], st: ['#5d566a', '#4c4658'], sea: '#2a2a4b' },
};

/** The grounds the looks add to the game's own (grass, sand, stone, dark). */
const GROUNDS = {
  snow: ['#dbe6f0', '#cfdcea', '#aebfd2'],
  fall: ['#bd8842', '#b07b3a', '#996a31'],
  bloom: ['#d8a2b4', '#cf96a9', '#bb8497'],
};

const runtime = `
/* ---- Prayer Island's colours, picked in the Decorate tray (made by scripts/long-way-home-colours.js) ---- */
const ISLE_LOOKS=${JSON.stringify(LOOKS)};
const isleLook=()=>ISLE_LOOKS[SAVE&&SAVE.look]||ISLE_LOOKS.meadow;
function isleLookTray(a){const t=document.createElement('div');t.className='decosec';t.textContent='Colours';a.appendChild(t);
Object.keys(ISLE_LOOKS).forEach(id=>{const l=ISLE_LOOKS[id],g=GROUNDS[l.g],e=l.e||['#6b4a34','#573a28'],b=document.createElement('button');
b.className='deco'+(isleLook()==l?' lookon':'');b.setAttribute('aria-label',l.n+' island');
b.innerHTML='<svg viewBox="-24 -17 48 40"><polygon points="-20,0 0,10 0,19 -20,9" fill="'+e[0]+'"/><polygon points="0,10 20,0 20,9 0,19" fill="'+e[1]+'"/><polygon points="0,-10 20,0 0,10 -20,0" fill="'+g[0]+'" stroke="'+g[2]+'" stroke-width=".8"/><polygon points="0,-10 10,-5 0,0 -10,-5" fill="'+g[1]+'"/><polygon points="0,0 10,5 0,10 -10,5" fill="'+g[1]+'"/></svg>'+l.n;
b.onclick=()=>{SAVE.look=id;persist();SFX.select();a.querySelectorAll('.deco.lookon').forEach(x=>x.classList.remove('lookon'));b.classList.add('lookon');WORLD.ground=l.g;drawSky();render();say('Decorate',l.n+' island.')};a.appendChild(b)})}
`;

function islandColours(swap) {
  // the new grounds, and the looks themselves
  swap(
    "dark:['#2a2538','#25213a','#1d1a2c']};",
    "dark:['#2a2538','#25213a','#1d1a2c']," +
      Object.entries(GROUNDS)
        .map(([id, c]) => `${id}:${JSON.stringify(c).replace(/"/g, "'")}`)
        .join(',') +
      '};' +
      runtime,
    'ground colours',
  );
  // the island wears the look it was left in
  swap(
    "WORLD={sky:'hub',ground:'grass',decor:Object.entries(SAVE.island)",
    "WORLD={sky:'hub',ground:isleLook().g,look:1,decor:Object.entries(SAVE.island)",
    "the island's ground",
  );
  swap(
    "function render(){const w=WORLD,g=GROUNDS[w.ground];let s='';",
    "function render(){const w=WORLD,g=GROUNDS[w.ground]||GROUNDS.grass,lk=w.look?isleLook():null;let s='';",
    'render start',
  );
  // the cliff: earth above, stone below, and the pebbles and roots in it
  swap("fill:w.ground=='dark'?'#1d1826':'#6b4a34'", "fill:w.ground=='dark'?'#1d1826':lk&&lk.e?lk.e[0]:'#6b4a34'", 'left cliff');
  swap("fill:w.ground=='dark'?'#17131f':'#573a28'", "fill:w.ground=='dark'?'#17131f':lk&&lk.e?lk.e[1]:'#573a28'", 'right cliff');
  swap("fill:'#3d3a46'})", "fill:lk&&lk.st?lk.st[0]:'#3d3a46'})", 'left stone');
  swap("fill:'#33303c'})", "fill:lk&&lk.st?lk.st[1]:'#33303c'})", 'right stone');
  swap("rx:3.2,ry:2,fill:'#4a3324'", "rx:3.2,ry:2,fill:lk&&lk.st?lk.st[1]:'#4a3324'", 'left pebble');
  swap("rx:3,ry:1.8,fill:'#3d2a1c'", "rx:3,ry:1.8,fill:lk&&lk.st?lk.st[1]:'#3d2a1c'", 'right pebble');
  swap('q-2 6 1 10" stroke="#3d2a1c"', 'q-2 6 1 10" stroke="${lk&&lk.st?lk.st[1]:\'#3d2a1c\'}"', 'root');
  // what lies on a tile: drifts on snow, fallen leaves in autumn, petals in blossom
  swap(
    "let dt='';\nif(w.ground=='grass')dt=",
    "let dt='';\n" +
      'if(w.ground==\'snow\')dt=`<path d="M${x-9+k0*6} ${y-1+k1*3} q4 -2.4 8 0" stroke="${g[2]}" stroke-width="1" fill="none" stroke-linecap="round"/>`+(k1>.45?`<path d="M${x+2+k1*5} ${y+3-k0*3} q3 -1.8 6 0" stroke="#f4f9fd" stroke-width="1" fill="none" stroke-linecap="round"/>`:\'\')+(k0>.8?S(\'circle\',{cx:x-4+k1*8,cy:y+1,r:1.1,fill:\'#ffffff\'}):\'\');\n' +
      'else if(w.ground==\'fall\')dt=`<path d="M${x-10+k0*8} ${y-1+k1*4} l2 -4 l1 4 l2 -3 l1 3" stroke="${g[2]}" stroke-width="1" fill="none"/>`+S(\'ellipse\',{cx:x+3+k1*7,cy:y+2-k0*4,rx:2,ry:1.1,fill:k0>.5?\'#d9642e\':\'#e8c05a\'})+(k0>.7?S(\'ellipse\',{cx:x-5+k1*4,cy:y+3,rx:1.8,ry:1,fill:\'#a8402a\'}):\'\');\n' +
      'else if(w.ground==\'bloom\')dt=`<path d="M${x-10+k0*8} ${y-1+k1*4} l2 -4 l1 4 l2 -3 l1 3" stroke="${g[2]}" stroke-width="1" fill="none"/>`+S(\'circle\',{cx:x+3+k1*7,cy:y+2-k0*4,r:1.2,fill:\'#fbe9ee\'})+(k0>.7?S(\'circle\',{cx:x-5+k1*4,cy:y+3,r:1.3,fill:\'#f3d36b\'}):\'\');\n' +
      "else if(w.ground=='grass')dt=",
    'what lies on a tile',
  );
  // the sea round the island takes the look's colour
  swap(
    "function drawSky(){const k=SKIES[WORLD.sky];",
    "function drawSky(){const kS=SKIES[WORLD.sky],k=WORLD.look&&isleLook().sea?Object.assign({},kS,{sea:isleLook().sea}):kS;",
    'the sea',
  );
  // the tray: colours first, then the pieces
  swap('isleTray(mk);', 'isleLookTray(a);isleTray(mk);', 'tray colours');
  swap(
    '.deco.on{border-color:var(--frame);box-shadow:0 0 0 2px var(--ui)}',
    '.deco.on,.deco.lookon{border-color:var(--frame);box-shadow:0 0 0 2px var(--ui)}',
    'the picked colour',
  );
}

module.exports = { islandColours, LOOKS, GROUNDS };
