// ===== Arenas (temas visuais + layouts) =====
let COLS = 15, ROWS = 13;
// formato da arena: quadrada (clássica) ou larga para TV 16:9 (sempre ímpar x ímpar)
const BOARD_FORMATS = [['Quadrada', 15, 13], ['Larga 16:9', 21, 11]];
function setBoardFormat(i) {
  const f = BOARD_FORMATS[i] || BOARD_FORMATS[0];
  COLS = f[1]; ROWS = f[2];
  SPAWNS = [[1, 1], [COLS - 2, ROWS - 2], [COLS - 2, 1], [1, ROWS - 2], [COLS >> 1, ROWS >> 1]];
  if (typeof buildRing === 'function') RING = buildRing();
}
let SPAWNS = [[1, 1], [13, 11], [13, 1], [1, 11], [7, 6]]; // 4 cantos + centro (J5)

const ARENAS = [
  { id:'jardim', name:'Jardim Ensolarado', bg:['#1f6b3a', '#123d24'],
    floorA:'#7ccf6a', floorB:'#6fc35f', wallTop:'#9aa4b8', wallSide:'#5b6378', wallEdge:'#c9d2e6',
    softA:'#c98a4b', softB:'#8f5a2b', softDeco:'#e0a96a', soft:'crate', accent:'#ffe16b', density:0.78, layout:'classic' },
  { id:'gelo', name:'Pico Gelado', bg:['#2b5d9e', '#122a52'],
    floorA:'#dff3ff', floorB:'#cbe9fb', wallTop:'#7fb4e6', wallSide:'#3f6ea6', wallEdge:'#c6e6ff',
    softA:'#a5e3ff', softB:'#5aa9d6', softDeco:'#ffffff', soft:'ice', accent:'#9ff0ff', density:0.72, layout:'cross' },
  { id:'vulcao', name:'Vulcão Borbulhante', bg:['#5a1414', '#1c0707'],
    floorA:'#4a3a3a', floorB:'#3f3131', wallTop:'#6b5a5a', wallSide:'#2e2222', wallEdge:'#8d7878',
    softA:'#d9662a', softB:'#7a2a12', softDeco:'#ffb347', soft:'rock', accent:'#ff7b2e', density:0.75, layout:'pillars2', lava:true },
  { id:'neon', name:'Cidade Neon', bg:['#2a1050', '#0a0418'],
    floorA:'#24234a', floorB:'#1d1c3d', wallTop:'#3b3a78', wallSide:'#17163a', wallEdge:'#ff4fd8',
    softA:'#21d4fd', softB:'#1060a0', softDeco:'#b5f5ff', soft:'box', accent:'#ff4fd8', density:0.8, layout:'rooms' },
  { id:'praia', name:'Praia Tropical', bg:['#f0d090', '#1f8fbf'],
    floorA:'#f3dba0', floorB:'#ecd292', wallTop:'#9fb0bc', wallSide:'#5f7080', wallEdge:'#d8e4ec',
    softA:'#f3d48c', softB:'#c99a52', softDeco:'#fff0c0', soft:'castle', accent:'#2fc8e0', density:0.74, layout:'diamond' },
  { id:'doces', name:'Terra dos Doces', bg:['#ffc8e6', '#bff3e0'],
    floorA:'#ffd6ea', floorB:'#ffe6f2', wallTop:'#8a5430', wallSide:'#5a321a', wallEdge:'#b47a4e',
    softA:'#ffb3d1', softB:'#c9864a', softDeco:'#fff4f8', soft:'cake', accent:'#ff5aa8', density:0.76, layout:'ring' },
  { id:'castelo', name:'Castelo Assombrado', bg:['#2a1f48', '#140f26'],
    floorA:'#4a4562', floorB:'#423d59', wallTop:'#6c6888', wallSide:'#34304a', wallEdge:'#9a96b8',
    softA:'#f88a26', softB:'#c8560f', softDeco:'#ffd080', soft:'pumpkin', accent:'#b98cff', density:0.76, layout:'classic' },
];

function buildMap(arena, nSpawns = 4) {
  const spawns = SPAWNS.slice(0, nSpawns); // o centro (J5) só abre espaço quando alguém começa lá
  const m = [];
  for (let y = 0; y < ROWS; y++) {
    m[y] = [];
    for (let x = 0; x < COLS; x++) {
      const border = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1;
      let hard = border || (x % 2 === 0 && y % 2 === 0);
      if (!border) {
        if (arena.layout === 'cross' && x % 2 === 0 && y % 2 === 0 && (x === (COLS >> 1) || y === (ROWS >> 1))) hard = false;
        if (arena.layout === 'pillars2' && ((x === ((COLS >> 1) | 1) - 2 || x === ((COLS >> 1) | 1) + 2) && (y === 3 || y === ROWS - 4))) hard = true;
        if (arena.layout === 'rooms' && x % 2 === 0 && y % 2 === 0 && ((x + y) % 8 === 0)) hard = false;
        if (arena.layout === 'diamond' && x % 2 === 0 && y % 2 === 0 && (Math.abs(x - (COLS >> 1)) + Math.abs(y - (ROWS >> 1))) % 6 === 3) hard = false;
        if (arena.layout === 'ring' && x % 2 === 0 && y % 2 === 0 && (x === 2 || y === 2 || x === COLS - 3 || y === ROWS - 3)) hard = false;
      }
      m[y][x] = hard ? 1 : 0;
    }
  }
  // espaço livre perto dos pontos de início
  const safe = new Set();
  for (const [sx, sy] of spawns) {
    for (const [dx, dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]]) safe.add((sx + dx) + ',' + (sy + dy));
  }
  for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
    if (m[y][x] === 0 && !safe.has(x + ',' + y) && Math.random() < arena.density) m[y][x] = 2;
  }
  // garante a saída de cada canto
  for (const [sx, sy] of spawns) for (const [dx, dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
    const x = sx + dx, y = sy + dy;
    if (x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1 && m[y][x] === 2) m[y][x] = 0;
  }
  return m;
}
