export interface AvatarArt {
  id: string;
  label: string;
  palette: Record<string, string>;
  rows: string[];
}

export const AVATARS: AvatarArt[] = [
  {
    id: 'suit',
    label: 'Night Suit',
    palette: { h: '#141414', s: '#d9a27c', r: '#d91a33', d: '#8e0f22', w: '#f4f4f4', k: '#0a0a0a' },
    rows: [
      '................',
      '.....hhhhhh.....',
      '....hhhhhhhh....',
      '....hssssssh....',
      '....skkskkss....',
      '....ssssssss....',
      '....sshhhhss....',
      '.....ssssss.....',
      '......ssss......',
      '...rrrwkkwrrr...',
      '..rrrrwkkwrrrr..',
      '..rrdrrkkrrdrr..',
      '..rrdrrrrrrdrr..',
      '..rrdrrkrrrdrr..',
      '..rrdrrrrrrdrr..',
      '................',
    ],
  },
  {
    id: 'visor',
    label: 'Neon Visor',
    palette: { h: '#2b2b31', m: '#54545f', v: '#39f6ff', g: '#8ffbff', a: '#d91a33' },
    rows: [
      '................',
      '.......a........',
      '.......h........',
      '....hhhhhhhh....',
      '...hmmmmmmmmh...',
      '..hmmmmmmmmmmh..',
      '..hhhhhhhhhhhh..',
      '..hvvggvvvvvvh..',
      '..hvvvvvvvggvh..',
      '..hhhhhhhhhhhh..',
      '..hmmmmmmmmmmh..',
      '...hmmhhhhmmh...',
      '....hmmmmmmh....',
      '.....hhhhhh.....',
      '...aahhhhhhaa...',
      '................',
    ],
  },
  {
    id: 'dial',
    label: 'Dial Head',
    palette: { c: '#8a5a2b', d: '#5c3a19', s: '#f2e3b3', n: '#d91a33', k: '#1a1a1a', m: '#a0a0a8' },
    rows: [
      '...........m....',
      '..........m.....',
      '.........m......',
      '..cccccccccccc..',
      '.cddddddddddddc.',
      '.cdssssnsssssdc.',
      '.cdskskns.kskdc.',
      '.cdssssnsssssdc.',
      '.cddddddddddddc.',
      '.cdkkddddddkkdc.',
      '.cdkkdmmmmdkkdc.',
      '.cddddddddddddc.',
      '..cccccccccccc..',
      '......dddd......',
      '....dddddddd....',
      '................',
    ],
  },
  {
    id: 'wings',
    label: 'White Wings',
    palette: { w: '#f4f4f4', g: '#c9ced6', y: '#d4af37', k: '#1a1a1a' },
    rows: [
      '................',
      '......yyyy......',
      '.....y....y.....',
      '......yyyy......',
      '.ww..........ww.',
      'wwww........wwww',
      'wwwwww....wwwwww',
      'wgwwwwwwwwwwwwgw',
      'wgwgwwwkkwwwgwgw',
      '.wgwgwwwwwwgwgw.',
      '..wgwgwwwwgwgw..',
      '...w.g.ww.g.w...',
      '.......ww.......',
      '......gwwg......',
      '.....g.gg.g.....',
      '................',
    ],
  },
  {
    id: 'heart',
    label: 'Heart Ring',
    palette: { r: '#ff1e3c', d: '#8e0f22', w: '#ffd6dd' },
    rows: [
      '.....rrrrrr.....',
      '...rr......rr...',
      '..r..........r..',
      '.r..rrr..rrr..r.',
      '.r.rwwrrrrrrr.r.',
      'r..rwrrrrrrrr..r',
      'r..rrrrrrrrrr..r',
      'r..rrrrrrrrrr..r',
      'r...rrrrrrrr...r',
      'r....rrrrrr....r',
      '.r....rrrr....r.',
      '.r.....rr.....r.',
      '..r..........r..',
      '...rr......rr...',
      '.....rrrrrr.....',
      '................',
    ],
  },
];

const KEY = 'streamflix_avatar';

export function loadAvatarId(): string {
  try {
    const id = localStorage.getItem(KEY);
    return AVATARS.some((a) => a.id === id) ? id! : AVATARS[0].id;
  } catch {
    return AVATARS[0].id;
  }
}

export function saveAvatarId(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // storage disabled: the choice just won't persist
  }
}
