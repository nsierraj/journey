import type { Scene } from '../data/journey';
import { createScene } from './scene';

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

  let scene: ReturnType<typeof createScene> | null = null;
  let segW = 0;
  let step = 0;
  let queued = false;
  let current = -1;

  const driving = () => root.classList.contains('drive');

  function setBoard(seg: HTMLElement, after: boolean) {
    const section = seg.querySelector('.vms');
    if (!section || section.classList.contains('is-after') === after) return;
    section.classList.toggle('is-after', after);
    section.querySelectorAll<HTMLElement>('.vms-value').forEach((v) => {
      v.textContent = after ? v.dataset.after! : v.dataset.before!;
    });
  }

  function layout() {
    segW = window.innerWidth;
    step = Math.max(window.innerHeight * 0.9, 480);
    journey!.style.height = `${(N - 1) * step + window.innerHeight}px`;
    track!.style.setProperty('--seg', `${segW}px`);
    scene?.resize();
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
    scene?.draw(p, camX);

    boards.forEach((seg) => setBoard(seg, p > Number(seg.dataset.seg) - 0.15));

    const near = Math.round(p);
    if (near !== current) {
      current = near;
      railLinks.forEach((a) => {
        const on = Number(a.dataset.rail) === near || (Number(a.dataset.rail) === near - 1 && segs[near]?.dataset.type === 'vms');
        if (on) a.setAttribute('aria-current', 'step');
        else a.removeAttribute('aria-current');
      });
    }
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
    root.classList.remove('drive');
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

  // Keyboard users: tabbing into a sign that is off screen drives to it.
  segs.forEach((seg, j) =>
    seg.addEventListener('focusin', () => {
      if (driving() && j !== current) window.scrollTo({ top: scrollFor(j) });
    }),
  );

  window.addEventListener('scroll', queue, { passive: true });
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
    if (!driving() || !location.hash) return;
    const id = CSS.escape(decodeURIComponent(location.hash.slice(1)));
    const target = segs.findIndex((s) => s.querySelector(`#${id}`));
    if (target >= 0) window.scrollTo({ top: scrollFor(target) });
  };
  if (document.readyState === 'complete') goToHash();
  else window.addEventListener('load', () => requestAnimationFrame(goToHash), { once: true });
  window.addEventListener('hashchange', goToHash);
}
