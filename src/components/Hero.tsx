import React, { useEffect, useRef, useState } from 'react';
import { withPrefix } from 'gatsby';
import { MARKS, placeMark } from './line/marks';

const PORTRAIT_LABEL =
  'Pen drawing of Klea Merkuri: long wavy hair, dark at the roots and silver below, looking straight at you.';
const SIGNED_LABEL = 'Klea Merkuri’s signature, in pen.';

// When the pen may pick up the strand, counted from when each version appears. The drawing's
// own timing lives in klea-portrait.svg: by 1.3s the hair contours the strand hangs from are in.
const DRAWING_MS = 1300;
const STILL_MS = 700;
const SIGN_MS = 1300;
// Past this, the first of the two images to arrive is the one shown.
const WAIT_MS = 4000;

// If neither image arrives, the pen signs where the portrait would be and leaves from the
// strand's root, so the line carries on exactly as it would have.
const SIGNED = `${placeMark(MARKS.sign.d, 130, 170, 1)} C390,244 290,300 240,336`;

// The few loose lines an illustrator lays down before inking, in the portrait's own units:
// the mass of the hair, the head, the line the eyes sit on, and the turn of the face.
const GUIDES = [
  'M132,498 C108,300 168,40 298,18 C412,4 470,190 452,476',
  'M226,120 C230,60 330,52 372,96 C410,140 404,262 372,318 C344,362 270,362 240,322 C214,284 214,190 230,128',
  'M222,166 C270,170 330,180 386,194',
  'M322,92 C318,170 310,250 300,346',
];

let firstVisit = true;

/** When the drawing first painted, which is when its own clock started. */
const drawingBegan = () => {
  const image = performance
    .getEntriesByType('resource')
    .find(({ name }) => name.includes('klea-portrait.svg')) as PerformanceResourceTiming | undefined;
  const paint = performance.getEntriesByName('first-contentful-paint')[0];
  return Math.max(image?.responseEnd ?? 0, paint?.startTime ?? 0) || performance.now();
};

/**
 * Settles on whichever image can be shown and tells the pen when it may begin. Returns whether
 * both images failed, in which case the signature stands in.
 */
const usePortrait = (frameRef: React.RefObject<HTMLSpanElement | null>) => {
  const [signed, setSigned] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    const drawing = frame?.querySelector<HTMLImageElement>('.hero__drawing');
    const still = frame?.querySelector<HTMLImageElement>('.hero__still');
    if (!frame || !drawing || !still) return undefined;
    const root = document.documentElement;
    const state = { drawing: 'waiting', still: 'waiting', late: false };
    let waiting = 0;

    const ready = (inMs: number) => {
      frame.dataset.penReady = String(performance.now() + inMs);
      frame.dispatchEvent(new Event('penready'));
    };
    const showingStill = () => root.dataset.portrait === 'still';

    const showStill = () => {
      window.clearTimeout(waiting);
      if (showingStill()) return;
      root.dataset.portrait = 'still';
      ready(state.still === 'failed' ? SIGN_MS : STILL_MS);
    };
    const onStill = (ok: boolean) => {
      state.still = ok ? 'ready' : 'failed';
      if (!ok) {
        frame.dataset.still = 'failed';
        if (showingStill()) {
          setSigned(true);
          ready(SIGN_MS);
        }
      } else if (state.late && state.drawing === 'waiting') {
        // The drawing is stuck, and the still has made it: show that.
        showStill();
      }
    };
    const onDrawing = (ok: boolean) => {
      state.drawing = ok ? 'ready' : 'failed';
      delete frame.dataset.drawing;
      if (!ok) {
        if (state.still === 'failed') setSigned(true);
        showStill();
        return;
      }
      window.clearTimeout(waiting);
      if (showingStill()) return;
      // Arriving now, or going back in on a return visit, means it starts now.
      const playing = firstVisit ? performance.now() - drawingBegan() : 0;
      ready(Math.max(0, DRAWING_MS - playing));
    };

    const watch = (img: HTMLImageElement, then: (ok: boolean) => void) => {
      if (img.complete) {
        then(img.naturalWidth > 0);
        return () => {};
      }
      const loaded = () => then(true);
      const failed = () => then(false);
      img.addEventListener('load', loaded, { once: true });
      img.addEventListener('error', failed, { once: true });
      return () => {
        img.removeEventListener('load', loaded);
        img.removeEventListener('error', failed);
      };
    };

    if (showingStill()) ready(0);
    else {
      // A slow connection still gets the drawing; only a stuck one gets the still instead.
      waiting = window.setTimeout(() => {
        state.late = true;
        if (state.still === 'ready') showStill();
      }, WAIT_MS);
    }
    // The pencil holds until there's ink to take over from it.
    if (!drawing.complete) frame.dataset.drawing = 'waiting';
    const unwatchStill = watch(still, onStill);
    const unwatchDrawing = watch(drawing, onDrawing);
    firstVisit = false;

    return () => {
      window.clearTimeout(waiting);
      unwatchStill();
      unwatchDrawing();
    };
  }, [frameRef]);

  return signed;
};

const Hero: React.FC = () => {
  const frameRef = useRef<HTMLSpanElement>(null);
  const signed = usePortrait(frameRef);

  return (
    <section
      className="hero"
      aria-labelledby="hero-title">
      <div className="hero__portrait">
        {/* One description for whichever version is showing. */}
        <span
          ref={frameRef}
          className="hero__frame"
          role="img"
          aria-label={signed ? SIGNED_LABEL : PORTRAIT_LABEL}
          data-pen-portrait>
          <img
            className="hero__drawing"
            src={withPrefix('/klea-portrait.svg')}
            width={420}
            height={516}
            alt=""
          />
          <svg
            className="hero__guides"
            viewBox="40 -4 420 516"
            preserveAspectRatio="xMidYMax meet"
            aria-hidden="true"
            focusable="false">
            {GUIDES.map((d, i) => (
              <path
                key={d}
                d={d}
                pathLength={1}
                style={{ animationDelay: `${i * 0.09}s, 1.25s` }}
              />
            ))}
          </svg>
          {/* Behind the drawing until it's needed: the portrait itself if the drawing can't come,
              or when motion is off. */}
          <img
            className="hero__still"
            src={withPrefix('/klea-portrait-still.svg')}
            width={420}
            height={516}
            alt=""
            decoding="async"
          />
          <svg
            className="hero__sign"
            viewBox="40 -4 420 516"
            preserveAspectRatio="xMidYMax meet"
            aria-hidden="true"
            focusable="false">
            <mask
              id="hero-sign-reveal"
              maskUnits="userSpaceOnUse"
              x="0"
              y="-10"
              width="520"
              height="560">
              <path
                className="hero__sign-reveal"
                d={SIGNED}
                pathLength={1}
              />
            </mask>
            <path
              className="hero__sign-ink"
              d={SIGNED}
              mask="url(#hero-sign-reveal)"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </span>
      </div>
      <div className="hero__say">
        <h1 id="hero-title">I keep building the thing that was bugging me.</h1>
        <p>
          Product engineer in Los Angeles, currently at Finance of America. I design and ship web and
          mobile products, and the tools behind them.
        </p>
      </div>
    </section>
  );
};

export default Hero;
