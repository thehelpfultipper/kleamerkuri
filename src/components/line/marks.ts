export type MarkName = 'house' | 'qr' | 'pages' | 'spring' | 'knot' | 'sign';

interface IMark {
  d: string;
  width: number;
  /** y of the line the mark sits on. */
  base: number;
}

// Each mark is one stroke that enters at 0,base and leaves at width,base.
// Absolute M, L and C commands only: placeMark scales the pairs directly.
export const MARKS: Record<MarkName, IMark> = {
  house: {
    width: 160,
    base: 100,
    d: 'M0,100 L30,100 L29,47 L22,52 L80,8 L138,52 L131,47 L130,100 L122,100 L122,71 L111,70 L110,100 L98,100 L98,71 L87,70 L86,100 L74,100 L74,71 L63,70 L62,100 L50,100 L50,71 L39,70 L38,100 L160,100',
  },
  qr: {
    width: 160,
    base: 100,
    d: 'M0,100 L30,100 L30,66 L64,66 L64,100 L30,100 L41,89 L41,77 L53,77 L53,89 L41,89 L30,100 L30,52 L30,18 L64,18 L64,52 L30,52 L41,41 L41,29 L53,29 L53,41 L41,41 L30,52 L78,52 L78,18 L112,18 L112,52 L78,52 L89,41 L89,29 L101,29 L101,41 L89,41 L78,52 L112,52 L112,66 L94,66 L94,80 L78,80 L78,92 L112,92 L112,100 L160,100',
  },
  // a folded page with more behind it
  pages: {
    width: 160,
    base: 100,
    d: 'M0,100 L40,100 L41,20 L84,20 L104,40 L85,40 L84,20 L104,40 L104,100 L113,100 L113,31 L93,11 L50,11 L93,11 L113,31 L113,100 L122,100 L122,22 L102,2 L59,2 L102,2 L122,22 L122,100 L160,100',
  },
  // a spinner's loops, pulled out straight
  spring: {
    width: 190,
    base: 100,
    d: 'M0,100 C34,100 66,84 66,54 C66,30 22,30 22,56 C22,86 58,100 84,98 C104,96 112,80 112,66 C112,48 80,48 80,68 C80,88 100,99 120,99 C136,99 142,88 142,80 C142,68 122,68 122,82 C122,94 140,100 156,100 L190,100',
  },
  knot: { width: 160, base: 100, d: 'M0,100 C60,100 130,20 84,18 C40,20 90,100 160,100' },
  sign: {
    width: 240,
    base: 80,
    d: 'M0,80 C20,78 40,40 44,14 C46,0 34,2 34,20 L32,82 C34,60 48,44 58,48 C68,54 52,64 42,64 C56,64 60,84 74,82 C90,78 102,40 106,16 C108,0 94,2 93,22 C92,50 92,82 104,82 C116,82 130,70 132,58 C132,46 114,46 114,64 C114,82 130,86 144,76 C152,68 160,50 176,50 C160,44 150,58 150,70 C152,86 170,84 178,54 C176,70 176,84 188,82 C200,80 214,70 240,72',
  },
};

export const placeMark = (d: string, x: number, y: number, scale: number) =>
  d.replace(
    /(-?[\d.]+),(-?[\d.]+)/g,
    (_, a: string, b: string) => `${(x + Number(a) * scale).toFixed(1)},${(y + Number(b) * scale).toFixed(1)}`,
  );
