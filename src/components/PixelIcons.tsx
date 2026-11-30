import PixelArt from './PixelArt';

/** Hand-drawn 11×11 pixel icons for the nav and player, in currentColor. */
const ICONS = {
  search: [
    '..#####....',
    '.##...##...',
    '##.....##..',
    '#.......#..',
    '#.......#..',
    '##.....##..',
    '.##...##...',
    '..######...',
    '.......##..',
    '........##.',
    '.........##',
  ],
  watching: [
    '###########',
    '#.........#',
    '#...#.....#',
    '#...##....#',
    '#...###...#',
    '#...####..#',
    '#...###...#',
    '#...##....#',
    '#...#.....#',
    '###########',
    '..#######..',
  ],
  settings: [
    '....###....',
    '.##.###.##.',
    '.#########.',
    '..##...##..',
    '###.....###',
    '###.....###',
    '###.....###',
    '..##...##..',
    '.#########.',
    '.##.###.##.',
    '....###....',
  ],
  mark: [
    '.....#.....',
    '....###....',
    '.....#.....',
    '..##...##..',
    '.##.....##.',
    '##..#....##',
    '##..##...##',
    '##..#....##',
    '.##.....##.',
    '..##...##..',
    '....###....',
  ],
} as const;

export type PixelIconName = keyof typeof ICONS;

export default function PixelIcon({ name, size = 22, color = 'currentColor', title }: { name: PixelIconName; size?: number; color?: string; title?: string }) {
  return <PixelArt rows={ICONS[name]} palette={{ '#': color }} size={size} title={title} />;
}
