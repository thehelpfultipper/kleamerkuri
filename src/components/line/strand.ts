/**
 * The loose strand of hair the line starts from. It is drawn by the pen like the rest of the line,
 * then stays a little alive: it settles when the pen pulls away, lags when the page is flung, and
 * moves when a cursor brushes it. Nothing moves on its own, and everything comes back to rest.
 */

/** The strand in the portrait's own units (viewBox 40 -4 420 516), root first. */
export const STRAND =
  'M240 336c-1.7 1.3-7 5-10 8a40 40 0 0 0-8 10c-1.8 3.7-3.3 8-3 12 .3 4 2.5 8 5 12s6.8 7.7 10 12 6.8 9 9 14a53 53 0 0 1 3 32 48.1 48.1 0 0 1-8 16 63.2 63.2 0 0 1-14 12c-5.3 3.7-12 7-18 10s-12.3 5.3-18 8c-5.7 2.7-11 5-16 8s-10 6.2-14 10-8.3 10.8-10 13';
const VIEW = { x: 40, y: -4, w: 420, h: 516 };
const SAMPLES = 36;

// Two ways for a strand held at both ends to move: one bow, and an S. Light, a little springy,
// settled within about a second and a half.
const MODES = [
  { hz: 1.45, damping: 0.2 },
  { hz: 2.6, damping: 0.26 },
];
// How far it may move, in portrait units, so it scales with the drawing.
const REACH = 6;
// Below a tenth of a pixel nobody can see it move, so it may as well stop.
const ASLEEP = 0.1;
// Where the strand comes away from her face, as a share of its length.
const LOOSE = 0.45;

interface IPoint {
  x: number;
  y: number;
}

export interface IBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const shape = (mode: number, t: number) => Math.sin((mode + 1) * Math.PI * t);

export default class Strand {
  /** On-page length, for drawing it in. */
  length = 0;

  /** Size of a portrait unit on the page. */
  scale = 1;

  private el: SVGPathElement;

  private rest: IPoint[] = [];

  private normals: IPoint[] = [];

  private amp = MODES.map(() => 0);

  private vel = MODES.map(() => 0);

  private shown = 0;

  constructor(el: SVGPathElement) {
    this.el = el;
  }

  /** Where the strand sits for a portrait frame, given in page coordinates. */
  place(frame: IBox) {
    // The image is fitted inside its frame, centred and sitting on the bottom (xMidYMax meet).
    const s = Math.min(frame.w / VIEW.w, frame.h / VIEW.h);
    const left = frame.x + (frame.w - VIEW.w * s) / 2 - VIEW.x * s;
    const top = frame.y + frame.h - VIEW.h * s - VIEW.y * s;
    const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    ruler.setAttribute('d', STRAND);
    const total = ruler.getTotalLength();
    this.scale = s;
    this.length = total * s;
    this.rest = Array.from({ length: SAMPLES + 1 }, (_, i) => {
      const p = ruler.getPointAtLength((total * i) / SAMPLES);
      return { x: left + p.x * s, y: top + p.y * s };
    });
    this.normals = this.rest.map((_, i) => {
      const a = this.rest[Math.max(0, i - 1)];
      const b = this.rest[Math.min(SAMPLES, i + 1)];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: -(b.y - a.y) / d, y: (b.x - a.x) / d };
    });
    this.render();
    this.reveal(this.shown);
  }

  /** Where the line carries on from. */
  get end() {
    return this.rest[SAMPLES] ?? { x: 0, y: 0 };
  }

  /** Shows the first share of the strand, as the pen draws it. */
  reveal(share: number) {
    this.shown = Math.max(0, Math.min(1, share));
    if (this.shown >= 1) {
      this.el.style.strokeDasharray = '';
      this.el.style.strokeDashoffset = '';
    } else {
      this.el.style.strokeDasharray = `${this.length} ${this.length}`;
      this.el.style.strokeDashoffset = String(this.length * (1 - this.shown));
    }
  }

  /** Which way the strand bows at rest: +1 along its normals, -1 against. */
  private get bow() {
    const mid = this.rest[SAMPLES / 2];
    const a = this.rest[0];
    const b = this.rest[SAMPLES];
    const n = this.normals[SAMPLES / 2];
    if (!mid || !n) return 1;
    return Math.sign((mid.x - (a.x + b.x) / 2) * n.x + (mid.y - (a.y + b.y) / 2) * n.y) || 1;
  }

  /** The pen pulls away and the strand draws taut for a moment, then lets go. */
  tug() {
    this.vel[0] -= this.bow * 44 * this.scale;
    this.vel[1] += this.bow * 14 * this.scale;
  }

  /**
   * The page sped up or slowed down by `acceleration` (px/s², downward positive) over `ms`.
   * Held at both ends, the strand bends with the lag: a flick down deepens its curve, stopping
   * lets it swing back. A real strand would take the whole push; a drawn one takes a hint of it.
   */
  sway(acceleration: number, ms: number) {
    const dt = Math.min(ms, 32) / 1000;
    const most = 26 * this.scale;
    const kick = Math.max(-most, Math.min(most, acceleration * dt * 0.02 * this.scale));
    this.vel[0] += this.bow * kick;
    this.vel[1] -= this.bow * kick * 0.35;
  }

  /**
   * A cursor moving past at velocity (vx, vy), in px per second. Only the loose lower half answers,
   * and only a little: it's her hair, so a passing cursor stirs it rather than plays with it.
   * Returns whether it touched.
   */
  brush(x: number, y: number, vx: number, vy: number) {
    const radius = 26 * this.scale;
    let nearest = -1;
    let distance = radius;
    this.points().forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < distance) {
        distance = d;
        nearest = i;
      }
    });
    // The upper half lies against her face, and the end is held by the line.
    if (nearest < SAMPLES * LOOSE || nearest >= SAMPLES) return false;
    const n = this.normals[nearest];
    // However fast the cursor, a stir is about 3px.
    const most = 26 * this.scale;
    const push = Math.max(
      -most,
      Math.min(most, (vx * n.x + vy * n.y) * (1 - distance / radius) ** 2 * 0.024),
    );
    MODES.forEach((_, k) => {
      this.vel[k] += push * shape(k, nearest / SAMPLES);
    });
    return true;
  }

  /** Moves on by `ms`. Returns whether it is still moving. */
  step(ms: number) {
    const dt = Math.min(ms, 32) / 1000;
    const limit = REACH * this.scale * 1.6;
    MODES.forEach(({ hz, damping }, k) => {
      const w = 2 * Math.PI * hz;
      this.vel[k] += (-w * w * this.amp[k] - 2 * damping * w * this.vel[k]) * dt;
      this.amp[k] = Math.max(-limit, Math.min(limit, this.amp[k] + this.vel[k] * dt));
    });
    const moving = this.amp.some((a, k) => Math.abs(a) > ASLEEP || Math.abs(this.vel[k]) > ASLEEP * 10);
    if (!moving) this.still();
    this.render();
    return moving;
  }

  /** Back to rest at once. */
  still() {
    this.amp.fill(0);
    this.vel.fill(0);
  }

  private points() {
    const reach = REACH * this.scale;
    return this.rest.map((p, i) => {
      const t = i / SAMPLES;
      // Softly limited, so a hard flick bends it rather than snapping it to a wall.
      const raw = this.amp.reduce((sum, a, k) => sum + a * shape(k, t), 0);
      // Before the page has a size the portrait measures 0, and so does its reach: 0/0 is NaN.
      const off = reach > 0 ? reach * Math.tanh(raw / reach) : 0;
      return { x: p.x + this.normals[i].x * off, y: p.y + this.normals[i].y * off };
    });
  }

  private render() {
    const p = this.points();
    if (!p.length) return;
    // A smooth curve through every sample (Catmull-Rom as cubic Béziers).
    let d = `M${p[0].x.toFixed(2)},${p[0].y.toFixed(2)}`;
    for (let i = 0; i < p.length - 1; i += 1) {
      const a = p[Math.max(0, i - 1)];
      const b = p[i];
      const c = p[i + 1];
      const e = p[Math.min(p.length - 1, i + 2)];
      d += ` C${(b.x + (c.x - a.x) / 6).toFixed(2)},${(b.y + (c.y - a.y) / 6).toFixed(2)} ${(c.x - (e.x - b.x) / 6).toFixed(2)},${(c.y - (e.y - b.y) / 6).toFixed(2)} ${c.x.toFixed(2)},${c.y.toFixed(2)}`;
    }
    this.el.setAttribute('d', d);
  }
}
