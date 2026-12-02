import { RefObject, useCallback, useEffect, useRef } from 'react';
import { MARKS, MarkName, placeMark } from '../components/line/marks';
import Strand from '../components/line/strand';

interface ISegment {
  id: string;
  d: string;
  /** Where it sits on the page. */
  top: number;
  bottom: number;
  /** The scroll range it is drawn over, as positions of the tip. */
  start: number;
  end: number;
  /** Where it sits along the line. */
  from: number;
  to: number;
}

type IDraft = Omit<ISegment, 'from' | 'to'>;

interface IPenRefs {
  page: RefObject<HTMLElement | null>;
  path: RefObject<SVGPathElement | null>;
  strand: RefObject<SVGPathElement | null>;
}

const WIDE = 700;
// The tip follows this far down the screen, and each mark is drawn over this much scrolling.
const TIP = 0.84;
const MARK_SPAN = 0.34;
// Speeds are per second, so the line moves the same on every screen.
const EASE_MS = 110;
// About the pace of a quick hand: fast enough to keep up with scrolling, never a whip.
const FOLLOW_SPEED = 2800;
const FINISH_SPEED = 2200;
const REST_MS = 160;
const SEARCH_MS = 4000;
const HEADER = 56;
// The pen draws the strand by hand: it sets down gently and leaves the frame moving.
const STRAND_MS = 900;
const SET_DOWN = 0.35;
const strandShare = (t: number) => SET_DOWN * t + (1 - SET_DOWN) * t * t;
// The line carries on at the strand's speed and builds up to its usual pace.
const LAUNCH_MS = 700;
// The portrait says when to begin; this is only in case it never does.
const PORTRAIT_LIMIT_MS = 6000;

/**
 * One path runs from the portrait, under Eve's sentence, through every project mark to the
 * sign-off. Scroll decides how much of it is drawn, and ink stays down once it is. Positions
 * come from the layout itself, so the line can't break between sections.
 */
const usePen = ({ page, path, strand }: IPenRefs, reduced: boolean, layoutKey: string) => {
  const segments = useRef<ISegment[]>([]);
  const total = useRef(0);
  const sentenceEnd = useRef(0);
  const drawn = useRef(0);
  const ink = useRef(0);
  const held = useRef(false);
  const searchStart = useRef(0);
  const started = useRef(false);
  const snap = useRef(false);
  const finishing = useRef(false);
  const frame = useRef(0);
  const lastTick = useRef(0);
  const restTimer = useRef(0);
  const builtFor = useRef(layoutKey);
  const launch = useRef({ at: 0, speed: 0 });
  const hair = useRef<Strand | null>(null);
  // When the pen began the strand; the line itself has started once the strand is done.
  const strandAt = useRef(0);
  const swaying = useRef(false);
  const scroll = useRef({ y: 0, speed: 0 });
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const apply = useCallback(
    (length: number) => {
      drawn.current = Math.max(0, Math.min(total.current, length));
      if (path.current) path.current.style.strokeDashoffset = String(total.current - drawn.current);
    },
    [path],
  );

  /** A length as a place on the line, so it survives the layout changing around it. */
  const placeOf = useCallback((length: number) => {
    const segment = segments.current.find((s) => length <= s.to);
    if (!segment) return null;
    return { id: segment.id, share: (length - segment.from) / (segment.to - segment.from || 1) };
  }, []);

  const lengthOf = useCallback((place: { id: string; share: number } | null, fallback: number) => {
    if (!place) return fallback;
    const segment = segments.current.find((s) => s.id === place.id);
    return segment ? segment.from + (segment.to - segment.from) * place.share : fallback;
  }, []);

  const build = useCallback(() => {
    const root = page.current;
    const line = path.current;
    const portrait = root?.querySelector('[data-pen-portrait]');
    const sentence = root?.querySelector('[data-pen-sentence]');
    if (!root || !line || !portrait || !sentence) return;

    const origin = root.getBoundingClientRect();
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - origin.left,
        y: r.top - origin.top,
        w: r.width,
        h: r.height,
        bottom: r.bottom - origin.top,
      };
    };

    const screen = window.innerHeight;
    const wide = window.innerWidth >= WIDE;
    const face = box(portrait);
    const form = box(sentence);
    const underline = form.bottom + 2;
    const column = root.querySelector('[data-pen-mark]');
    const rail = wide && column ? box(column).x + 20 : 22;
    const list: IDraft[] = [];
    let cursor = 0;
    const push = (id: string, d: string, top: number, bottom: number, end: number) => {
      list.push({ id, d, top, bottom, start: cursor, end: Math.max(end, cursor + 1) });
      cursor = Math.max(end, cursor + 1);
    };

    if (!hair.current && strand.current) hair.current = new Strand(strand.current);
    hair.current?.place(face);
    let x = hair.current?.end.x ?? face.x + face.w / 4;
    let y = hair.current?.end.y ?? face.bottom;
    cursor = y;
    const down = (id: string, to: number, end: number) => {
      if (to <= y) return;
      push(id, `M${x},${y} L${x},${to}`, y, to, end);
      y = to;
    };

    if (wide) {
      const end = form.x + 4;
      push(
        'face',
        `M${x},${y} C${x - 30},${y + 40} ${x},${underline - 60} ${x - 40},${underline - 12} C${x - 60},${underline + 4} ${x - 120},${underline} ${x - 200},${underline} L${end},${underline + 1}`,
        y,
        underline,
        underline,
      );
      push(
        'underline',
        `M${end},${underline + 1} C${end - 10},${underline + 8} ${end + 30},${underline + 9} ${end + 80},${underline + 8} L${rail - 60},${underline + 7} C${rail - 10},${underline + 7} ${rail},${underline + 30} ${rail},${underline + 70}`,
        underline,
        underline + 70,
        underline + 70,
      );
      x = rail;
      y = underline + 70;
    } else {
      push(
        'face',
        `M${x},${y} C${x - 16},${y + 21} ${rail + 6},${y + 4} ${rail},${y + 44}`,
        y,
        y + 44,
        y + 44,
      );
      x = rail;
      y += 44;
      down('side', underline - 46, underline - 46);
      const end = form.x + form.w - 70;
      push(
        'reach',
        `M${x},${y} C${x},${underline - 14} ${x + 8},${underline} ${x + 40},${underline} L${end},${underline + 1}`,
        y,
        underline,
        underline,
      );
      push(
        'underline',
        `M${end},${underline + 1} C${end + 14},${underline + 3} ${end},${underline + 9} ${end - 40},${underline + 8} L${x + 30},${underline + 7} C${x + 6},${underline + 8} ${x},${underline + 24} ${x},${underline + 54}`,
        underline,
        underline + 54,
        underline + 54,
      );
      y = underline + 54;
    }

    const sentenceSegments = list.length;

    const places = Array.from(root.querySelectorAll<HTMLElement>('[data-pen-mark]')).map((el) => {
      const name = el.dataset.penMark as MarkName;
      const mark = MARKS[name];
      const r = box(el);
      const available = r.x + r.w - x;
      const scale = Math.min((r.h - 24) / (mark.base + 14), (available - 40) / mark.width);
      return {
        name,
        mark,
        scale,
        right: r.x + r.w,
        baseline: r.bottom - 16 - (name === 'sign' ? 10 * scale : 0),
        start: x + Math.max(28, (available - mark.width * scale) * (wide ? 0.35 : 0.6)),
      };
    });

    // As far as the tip can ever be scrolled.
    const lastTip =
      document.documentElement.scrollHeight - screen * (1 - TIP) - (origin.top + window.scrollY);

    places.forEach(({ name, mark, scale, right, baseline, start }, index) => {
      const next = places[index + 1];
      const isSign = name === 'sign';
      let span = screen * MARK_SPAN;
      // Leave room to travel to the next mark.
      if (next) span = Math.max(60, Math.min(span, next.baseline - baseline - 160));
      let begin = baseline;
      if (isSign) {
        // Early enough to finish before the page does, but not before it's on screen.
        begin = Math.max(baseline - screen * 0.12, Math.min(baseline, lastTip - 12 - span));
        begin = Math.max(cursor + 60, begin);
        span = Math.max(1, Math.min(span, lastTip - 12 - begin));
      }

      down(`rail-${index}`, baseline - 40, begin - 40);
      push(
        `in-${index}`,
        `M${x},${y} C${x},${baseline - 8} ${x + 6},${baseline} ${x + 28},${baseline} L${start},${baseline}`,
        y,
        baseline,
        begin,
      );
      push(
        `mark-${index}`,
        placeMark(mark.d, start, baseline - mark.base * scale, scale),
        baseline - mark.base * scale,
        baseline,
        begin + span,
      );
      if (isSign) return;

      const exit = start + mark.width * scale;
      push(
        `out-${index}`,
        `M${exit},${baseline} L${right - 16},${baseline} C${right},${baseline} ${right},${baseline + 9} ${right - 18},${baseline + 9} L${x + 26},${baseline + 8} C${x + 6},${baseline + 8} ${x},${baseline + 22} ${x},${baseline + 46}`,
        baseline,
        baseline + 46,
        cursor + 50,
      );
      y = baseline + 46;
    });

    const drawnAt = placeOf(drawn.current);
    const inkAt = placeOf(ink.current);

    const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let length = 0;
    let d = '';
    segments.current = list.map((segment) => {
      ruler.setAttribute('d', segment.d);
      const from = length;
      length += ruler.getTotalLength();
      d += d ? segment.d.replace(/^M/, 'L') : segment.d;
      return { ...segment, from, to: length };
    });
    sentenceEnd.current = segments.current[sentenceSegments - 1].to;
    line.setAttribute('d', d);
    total.current = line.getTotalLength();
    line.style.strokeDasharray = `${total.current} ${total.current}`;

    if (reducedRef.current && started.current) {
      apply(total.current);
      return;
    }
    ink.current = lengthOf(inkAt, Math.min(ink.current, total.current));
    apply(lengthOf(drawnAt, drawn.current));
  }, [apply, lengthOf, page, path, placeOf, strand]);

  const tipPosition = useCallback(
    () => window.innerHeight * TIP - (page.current?.getBoundingClientRect().top ?? 0),
    [page],
  );

  const scrollTarget = useCallback(() => {
    if (!started.current) return 0;
    if (reducedRef.current) return total.current;
    let length = 0;
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
      length = total.current;
    } else {
      const tip = tipPosition();
      segments.current.some((s) => {
        if (tip >= s.end) {
          length = s.to;
          return false;
        }
        if (tip > s.start) length = s.from + ((s.to - s.from) * (tip - s.start)) / (s.end - s.start);
        return true;
      });
    }
    ink.current = Math.max(ink.current, length, sentenceEnd.current);
    return ink.current;
  }, [tipPosition]);

  const tick = useCallback(
    (now: number) => {
      frame.current = 0;
      const waking = !lastTick.current;
      const elapsed = Math.min(64, waking ? 16.7 : now - lastTick.current);
      lastTick.current = now;

      const pen = hair.current;
      const drawingStrand = Boolean(pen && strandAt.current && !started.current);
      if (pen && drawingStrand) {
        const t = Math.max(0, Math.min(1, (now - strandAt.current) / STRAND_MS));
        pen.reveal(strandShare(t));
        if (t >= 1) {
          // Hand over to the line at the speed the strand left at, and let the strand feel it.
          started.current = true;
          launch.current = {
            at: now,
            speed: (pen.length * (2 - SET_DOWN) * 1000) / STRAND_MS,
          };
          if (!reducedRef.current) {
            pen.tug();
            swaying.current = true;
          }
        }
      }

      // The page's own movement, felt by the strand while it's on screen.
      if (pen && started.current && !reducedRef.current) {
        const y = window.scrollY;
        if (waking) scroll.current = { y, speed: 0 };
        const speed = ((y - scroll.current.y) * 1000) / elapsed;
        let smooth = scroll.current.speed + (speed - scroll.current.speed) * 0.5;
        if (Math.abs(smooth) < 4) smooth = 0;
        const acceleration = ((smooth - scroll.current.speed) * 1000) / elapsed;
        scroll.current = { y, speed: smooth };
        const top = page.current?.getBoundingClientRect().top ?? 0;
        const onScreen = pen.end.y + top > 0 && pen.end.y - pen.length + top < window.innerHeight;
        if (onScreen && Math.abs(acceleration) > 400) {
          pen.sway(acceleration, elapsed);
          swaying.current = true;
        }
        if (swaying.current) swaying.current = pen.step(elapsed);
      }

      let target = scrollTarget();
      if (held.current) {
        const searching = performance.now() - searchStart.current;
        if (searchStart.current && searching > SEARCH_MS) searchStart.current = 0;
        const wander =
          searchStart.current && !reducedRef.current ? Math.sin(searching / 230) * 90 + 90 : 0;
        target = reducedRef.current ? total.current : sentenceEnd.current + wander;
      }

      if (reducedRef.current || snap.current) {
        snap.current = false;
        apply(target);
      } else {
        // Only what's on screen is worth watching; the rest is simply there, or gone.
        const origin = page.current?.getBoundingClientRect().top ?? 0;
        const top = HEADER - origin;
        const bottom = window.innerHeight - origin;
        let from = drawn.current;
        segments.current.forEach((s) => {
          if (s.bottom < top) from = Math.max(from, Math.min(s.to, target));
        });
        if (from > target) {
          const below = segments.current.find((s) => s.top > bottom);
          if (below) from = Math.max(target, Math.min(from, below.from));
        }
        const eased = (target - from) * (1 - Math.exp(-elapsed / EASE_MS));
        let speed = finishing.current ? FINISH_SPEED : FOLLOW_SPEED;
        const since = now - launch.current.at;
        if (since < LAUNCH_MS) {
          const t = since / LAUNCH_MS;
          speed = launch.current.speed + (speed - launch.current.speed) * t * t;
        }
        const limit = (speed * elapsed) / 1000;
        const next = from + Math.max(-limit, Math.min(limit, eased));
        apply(Math.abs(target - next) < 0.6 ? target : next);
      }

      const searching = held.current && searchStart.current > 0 && !reducedRef.current;
      const settling = drawingStrand || swaying.current || scroll.current.speed !== 0;
      if (searching || settling || drawn.current !== target) {
        frame.current = requestAnimationFrame(tick);
      }
      else {
        lastTick.current = 0;
        finishing.current = false;
      }
    },
    [apply, page, scrollTarget],
  );

  const wake = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  }, [tick]);

  /** Scrolling stopped with a mark in view: finish it. */
  const finishMark = useCallback(() => {
    if (!started.current || held.current || reducedRef.current) return;
    const reach = tipPosition() + window.innerHeight * (0.9 - TIP);
    const mark = segments.current
      .filter((s) => s.id.startsWith('mark-') && s.bottom <= reach)
      .pop();
    if (!mark || ink.current >= mark.to) return;
    ink.current = mark.to;
    finishing.current = true;
    wake();
  }, [tipPosition, wake]);

  useEffect(() => {
    const root = page.current;
    if (!root) return undefined;
    document.documentElement.dataset.pen = 'on';
    build();

    let timer = 0;
    const limit = window.setTimeout(() => start(false), PORTRAIT_LIMIT_MS);
    const start = (instantly: boolean) => {
      if (started.current || (strandAt.current && !instantly)) return;
      window.clearTimeout(timer);
      window.clearTimeout(limit);
      if (instantly) {
        started.current = true;
        snap.current = true;
        hair.current?.reveal(1);
      } else {
        // The pen picks up the strand where it leaves the hair; the line follows from it.
        strandAt.current = performance.now();
      }
      wake();
    };
    const pastPortrait = () => window.scrollY > window.innerHeight * 0.35;

    const portrait = root.querySelector<HTMLElement>('[data-pen-portrait]');
    /** The portrait has said when the pen may begin: from then on, it's trusted. */
    const onReady = () => {
      if (started.current || strandAt.current) return;
      window.clearTimeout(timer);
      window.clearTimeout(limit);
      const at = Number(portrait?.dataset.penReady);
      timer = window.setTimeout(() => start(false), Math.max(0, at - performance.now()));
    };
    const isReduced = document.documentElement.dataset.motion === 'reduced';
    if (!portrait || isReduced || pastPortrait()) start(true);
    else if (portrait.dataset.penReady) onReady();
    portrait?.addEventListener('penready', onReady);

    const onScroll = () => {
      // Already past the portrait, by reload, link or impatience: don't make anyone wait for it.
      if (!started.current && pastPortrait()) start(true);
      finishing.current = false;
      window.clearTimeout(restTimer.current);
      restTimer.current = window.setTimeout(finishMark, REST_MS);
      wake();
    };
    const observer = new ResizeObserver(() => {
      build();
      wake();
    });
    observer.observe(root);
    window.addEventListener('scroll', onScroll, { passive: true });

    // A cursor brushing past the strand moves it. Touch scrolls the page instead, which it feels.
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    let last: { x: number; y: number; at: number } | null = null;
    const onPointer = (event: PointerEvent) => {
      const pen = hair.current;
      if (!pen || event.pointerType === 'touch' || !fine.matches || reducedRef.current) {
        last = null;
        return;
      }
      const at = event.timeStamp;
      const seconds = last ? (at - last.at) / 1000 : 0;
      if (last && started.current && seconds > 0 && seconds < 0.1) {
        const origin = root.getBoundingClientRect();
        const vx = (event.clientX - last.x) / seconds;
        const vy = (event.clientY - last.y) / seconds;
        if (pen.brush(event.clientX - origin.left, event.clientY - origin.top, vx, vy)) {
          swaying.current = true;
          wake();
        }
      }
      last = { x: event.clientX, y: event.clientY, at };
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    return () => {
      delete document.documentElement.dataset.pen;
      window.clearTimeout(timer);
      window.clearTimeout(limit);
      window.clearTimeout(restTimer.current);
      portrait?.removeEventListener('penready', onReady);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointer);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [build, finishMark, page, wake]);

  // Rows moved or motion changed: measure again.
  useEffect(() => {
    // No drawing to wait for: show the whole line at once, and the strand at rest.
    if (reduced) {
      started.current = true;
      hair.current?.reveal(1);
      hair.current?.still();
      swaying.current = false;
    }
    build();
    if (builtFor.current !== layoutKey) {
      // A different page gets fresh ink.
      builtFor.current = layoutKey;
      ink.current = sentenceEnd.current;
      if (!reduced) apply(sentenceEnd.current);
    }
    window.clearTimeout(restTimer.current);
    restTimer.current = window.setTimeout(finishMark, REST_MS);
    wake();
  }, [apply, build, finishMark, wake, layoutKey, reduced]);

  /** Pull the line back to Eve's sentence and let it look around for a moment. */
  const search = useCallback(() => {
    held.current = true;
    searchStart.current = performance.now();
    wake();
  }, [wake]);

  /** Give the line back to the scroll position. */
  const release = useCallback(() => {
    held.current = false;
    searchStart.current = 0;
    wake();
  }, [wake]);

  return { search, release };
};

export default usePen;
