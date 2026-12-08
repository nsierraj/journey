import type { Scene } from '../data/journey';
import { createScene, hasWeather } from './scene';

// Vertical scroll drives the car horizontally along the route. Each segment
// gets a dwell so its sign rests in the middle of the screen before the road moves on.

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const ease = (f: number) => {
  const t = clamp((f - 0.2) / 0.6, 0, 1);
  return t * t * (3 - 2 * t);
};

export function startDrive() {
  const root = document.documentElement;
  const journey = document.getElementById('journey');
  const track = document.getElementById('track');
  const canvas = document.getElementById('world') as HTMLCanvasElement | null;
  if (!journey || !track || !canvas) return;

  const segs = [...track.querySelectorAll<HTMLElement>('.seg')];
  const railLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-rail]')];
  const boards = segs.filter((s) => s.dataset.type === 'vms');
  const N = segs.length;
  const scenes = segs.map((s) => s.dataset.scene as Scene);
  // Message boards and project signs have no rail marker; they light up the stop before them.
  const railOf: number[] = [];
  segs.forEach((s, i) => railOf.push(s.dataset.type === 'vms' || s.dataset.type === 'project' ? railOf[i - 1] : i));

  // HUD: months on the road at each segment, and the skills picked up at each one.
  const months = segs.map((s) => Number(s.dataset.months ?? 0));
  const packs = segs.map((s): string[] => (s.dataset.pack ? JSON.parse(s.dataset.pack) : []));
  const hudTime = document.querySelector<HTMLElement>('[data-hud-time]');
  const hudCount = document.querySelector<HTMLElement>('[data-hud-count]');
  const hudItems = document.querySelector<HTMLElement>('[data-hud-items]');
  const notes = segs.map((s) => s.dataset.note ?? '');
  const hudNote = document.querySelector<HTMLElement>('[data-hud-note]');
  let shownNote: string | null = null;
  const hudToast = document.querySelector<HTMLElement>('[data-hud-toast]');
  let shownToast = -2;
  let shownMonth = -1;
  let shownCount = -1;

  let scene: ReturnType<typeof createScene> | null = null;
  let segW = 0;
  let step = 0;
  let queued = false;
  let current = -1;
  // Where the last scroll left the camera, for the weather loop to redraw between scrolls.
  let lastP = 0;
  let lastCam = 0;
  let looping = false;

  const driving = () => root.classList.contains('drive');

  function setBoard(seg: HTMLElement, after: boolean) {
    const section = seg.querySelector('.vms');
    if (!section || section.classList.contains('is-after') === after) return;
    section.classList.toggle('is-after', after);
    section.querySelectorAll<HTMLElement>('.vms-value').forEach((v) => {
      v.textContent = after ? v.dataset.after! : v.dataset.before!;
    });
  }

  function updateHud(p: number) {
    const i = Math.min(Math.floor(p), N - 2);
    const f = p - i;
    const m = Math.floor(N > 1 ? months[i] + (months[i + 1] - months[i]) * f : months[0]);
    if (m !== shownMonth && hudTime) {
      shownMonth = m;
      hudTime.textContent = `${Math.floor(m / 12)}y ${m % 12}m`;
    }

    // A stop's clock aside shows while its sign is on screen.
    const near = Math.round(p);
    const note = Math.abs(p - near) < 0.4 ? notes[near] : '';
    if (note !== shownNote && hudNote) {
      shownNote = note;
      hudNote.textContent = note;
      hudNote.hidden = !note;
    }

    // Same threshold as the message boards: a stop's items go in the bag as its sign arrives.
    const bag = packs.flatMap((items, j) => (p > j - 0.15 ? items : []));
    if (bag.length !== shownCount && hudCount && hudItems) {
      shownCount = bag.length;
      hudCount.textContent = String(bag.length);
      hudItems.replaceChildren(
        ...bag.slice(-3).map((name) => {
          const li = document.createElement('li');
          li.textContent = name;
          return li;
        }),
      );
    }

    // ...and a toast names them while that sign is on screen.
    const j = packs.findIndex((items, k) => items.length > 0 && p > k - 0.15 && p < k + 0.45);
    if (j !== shownToast && hudToast) {
      shownToast = j;
      hudToast.hidden = j < 0;
      if (j >= 0) {
        hudToast.textContent = `+ ${packs[j].join(' · ')}`;
        // Restart the pickup animation for each new stop.
        hudToast.style.animation = 'none';
        void hudToast.offsetWidth;
        hudToast.style.animation = '';
      }
    }
  }

  function layout() {
    segW = window.innerWidth;
    step = Math.max(window.innerHeight * 0.9, 480);
    journey!.style.height = `${(N - 1) * step + window.innerHeight}px`;
    track!.style.setProperty('--seg', `${segW}px`);
    scene?.resize();
  }

  /** The segment holding the element a hash like "#workshop" points at, or -1. */
  function segIndex(hash: string) {
    if (!hash) return -1;
    const id = CSS.escape(decodeURIComponent(hash.slice(1)));
    return segs.findIndex((s) => s.querySelector(`#${id}`));
  }

  function scrollFor(i: number) {
    return journey!.offsetTop + i * step;
  }

  function render() {
    queued = false;
    if (!driving()) return;
    const raw = clamp((window.scrollY - journey!.offsetTop) / step, 0, N - 1);
    const i = Math.floor(raw);
    const p = Math.min(i + ease(raw - i), N - 1);
    const camX = p * segW;

    track!.style.transform = `translate3d(${-camX}px, 0, 0)`;
    lastP = p;
    lastCam = camX;
    scene?.draw(p, camX, performance.now());
    if (weatherNear() && !looping) {
      looping = true;
      requestAnimationFrame(tick);
    }

    boards.forEach((seg) => setBoard(seg, p > Number(seg.dataset.seg) - 0.15));
    root.classList.toggle('at-map', segs[Math.round(p)]?.dataset.type === 'map');
    updateHud(p);

    const near = Math.round(p);
    if (near !== current) {
      current = near;
      railLinks.forEach((a) => {
        const on = Number(a.dataset.rail) === railOf[near];
        if (on) a.setAttribute('aria-current', 'step');
        else a.removeAttribute('aria-current');
      });
    }
  }

  /** Snow, rain or heat shimmer on screen: the scene needs frames even when nobody scrolls. */
  function weatherNear() {
    return hasWeather(scenes[Math.floor(lastP)]) || hasWeather(scenes[Math.ceil(lastP)]);
  }

  // Runs only while weather is on screen, the tab is visible and the drive is on
  // (the drive is already off under reduced motion). Scrolling redraws on its own.
  function tick(now: number) {
    if (!driving() || document.hidden || !weatherNear()) {
      looping = false;
      return;
    }
    scene?.draw(lastP, lastCam, now);
    requestAnimationFrame(tick);
  }

  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(render);
    }
  };

  function enable() {
    root.classList.add('drive');
    scene ??= createScene(canvas!, scenes);
    layout();
    current = -1;
    render();
  }

  function disable() {
    root.classList.remove('drive', 'at-map');
    journey!.style.height = '';
    track!.style.transform = '';
    boards.forEach((seg) => {
      const section = seg.querySelector('.vms');
      section?.classList.remove('is-after');
      section?.querySelectorAll<HTMLElement>('.vms-value').forEach((v) => {
        v.textContent = `${v.dataset.before} → ${v.dataset.after}`;
      });
    });
  }

  railLinks.forEach((a) =>
    a.addEventListener('click', (e) => {
      if (!driving()) return;
      e.preventDefault();
      const i = Number(a.dataset.rail);
      window.scrollTo({ top: scrollFor(i), behavior: 'smooth' });
      history.replaceState(null, '', a.hash);
    }),
  );

  // Other in-page links to a stop (the header's Projects chip) drive there too.
  document.querySelectorAll<HTMLAnchorElement>('a[data-drive-to]').forEach((a) =>
    a.addEventListener('click', (e) => {
      if (!driving()) return;
      const i = segIndex(a.hash);
      if (i < 0) return;
      e.preventDefault();
      window.scrollTo({ top: scrollFor(i), behavior: 'smooth' });
      history.replaceState(null, '', a.hash);
    }),
  );

  // Keyboard users: tabbing into a sign that is off screen drives to it.
  segs.forEach((seg, j) =>
    seg.addEventListener('focusin', () => {
      if (driving() && j !== current) window.scrollTo({ top: scrollFor(j) });
    }),
  );

  window.addEventListener('scroll', queue, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) queue();
  });
  window.addEventListener('resize', () => {
    if (!driving()) return;
    const raw = (window.scrollY - journey!.offsetTop) / step;
    layout();
    window.scrollTo({ top: journey!.offsetTop + raw * step });
    queue();
  });

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', () => (motion.matches ? disable() : enable()));

  if (motion.matches) {
    disable();
    return;
  }
  enable();

  // Honor a deep link like /journey/#lennar-2022. The browser's own jump to the
  // fragment happens after this script runs, so drive there once the page has loaded.
  const goToHash = () => {
    if (!driving()) return;
    const target = segIndex(location.hash);
    if (target >= 0) window.scrollTo({ top: scrollFor(target) });
  };
  if (document.readyState === 'complete') goToHash();
  else window.addEventListener('load', () => requestAnimationFrame(goToHash), { once: true });
  window.addEventListener('hashchange', goToHash);
}
