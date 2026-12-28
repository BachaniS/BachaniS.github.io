import raw from '../data/cato-sprites.txt?raw';

/** Cato's sprites, straight from the Android app: rows of characters, 24×20, facing right. */
const frames = new Map<string, string[]>();
{
  let rows: string[] = [];
  for (const line of raw.split('\n')) {
    if (line.startsWith('@')) frames.set(line.slice(1).trim(), (rows = []));
    else if (line && !line.startsWith('#')) rows.push(line);
  }
}

const parse = (spec: string) =>
  Object.fromEntries(spec.split(' ').map((p) => [p[0], `#${p.slice(2)}`])) as Record<string, string>;

/** The "ginger" coat preset, with the pattern layers folded in the way Coat.kt does it. */
const ginger = parse(
  'o=4a2c2a f=f6b26b s=e08e45 c=d9772e w=fff6ea p=ff9db0 e=2b1d2e b=ffb3c1 h=ffffff d=4a3546 t=ff6f91 g=b7a6d9 y=ffd75e q=6fb7e8 l=d4f0ff x=ff9ebb z=e0607e m=c98b5e u=8e5b3f a=fff4e0 n=7cc47f r=e8805f R=ff3b4e v=a07fd6 ' +
    'k=f6b26b K=f6b26b j=f6b26b A=f6b26b B=f6b26b C=d9772e D=d9772e G=d9772e H=d9772e I=d9772e W=fff6ea J=fff6ea',
);

/** A pixel portrait: curls, aviators, beard, black jumper, white collar. Same grid as the cat. */
const somesh = parse('H=17131b h=332b38 S=c98d63 s=ad7350 G=e0bb62 L=d8cffa l=ffffff B=221920 M=8f4d3f W=f6f3ec K=1c1b24 k=34323f');
const portrait = [
  '......HHH.HHHH........',
  '....HHhHHHHhHHHH......',
  '...HHHHHhHHHHHhHHH....',
  '..HHhHHHHHHhHHHHHHH...',
  '..HHHHSSHHSSSSHHhHH...',
  '..HHHSSSSSSSSSSHHHH...',
  '..HHSSSSSSSSSSSSHHH...',
  '...HGGGGGSSGGGGGSH....',
  '...SGlHLGGGGlHLGSS....',
  '..SSGLHLGSSGLHLGSSS...',
  '...SGGGGSSSSGGGGSS....',
  '...BSSSSSssSSSSSSB....',
  '...BBSSSSssSSSSSBB....',
  '...BBBSBBBBBBBSBBB....',
  '....BBBBMMMMMBBBB.....',
  '....BBBBBBBBBBBBB.....',
  '.....BBBBBBBBBBB......',
  '.......ssSSSss........',
  '....WWWSSSSSSSWWW.....',
  '...WWWWWSSSSSWWWWW....',
  '.KKKWWWWWKKKWWWWWKKK..',
  'KKKKKWWWKKKKKWWWKKKKK.',
  'KKkKKKKKKKKKKKKKKKkKK.',
  'KKkKKKKKKKKKKKKKKKkKK.',
];

const cache = new Map<string, HTMLCanvasElement>();

function bake(key: string, rows: string[], colors: Record<string, string>) {
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = Math.max(...rows.map((r) => r.length));
  c.height = rows.length;
  const g = c.getContext('2d')!;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = colors[row[x]];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  });
  cache.set(key, c);
  return c;
}

export const cat = (frame: string) => bake(`cat/${frame}`, frames.get(frame) ?? frames.get('sit')!, ginger);
export const me = () => bake('me', portrait, somesh);

export function draw(
  g: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  flip = false,
) {
  if (!flip) return g.drawImage(sprite, x, y);
  g.save();
  g.translate(x + sprite.width, y);
  g.scale(-1, 1);
  g.drawImage(sprite, 0, 0);
  g.restore();
}
