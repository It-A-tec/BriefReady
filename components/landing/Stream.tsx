'use client';
import { useEffect, useRef } from 'react';

/** One line of light down the whole landing page, lit as far as the visitor has read. */
export function Stream() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = svg.current!;
    const host = el.parentElement!;
    const paths = [...el.querySelectorAll('path')];
    const [base] = paths;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let length = 0, frame = 0;

    const light = () => {
      frame = 0;
      if (!length) return;
      const target = calm ? Infinity : window.innerHeight * 0.75 - host.getBoundingClientRect().top;
      let low = 0, high = length;
      for (let i = 0; i < 18; i++) {
        const middle = (low + high) / 2;
        if (base.getPointAtLength(middle).y < target) low = middle; else high = middle;
      }
      paths.slice(1, 4).forEach((p) => { p.style.strokeDasharray = `${low} ${length}`; });
      paths[4].style.strokeDasharray = '2 190 '.repeat(Math.floor(low / 192)) + `0 ${length}`;
    };
    const build = () => {
      const width = host.clientWidth, height = host.clientHeight;
      if (!width || !height) { length = 0; return; }
      el.setAttribute('viewBox', `0 0 ${width} ${height}`);
      const points = [[width * 0.99, 0]];
      host.querySelectorAll<HTMLElement>(':scope > div > section').forEach((section, i) => {
        const x = width < 700 ? (i % 2 ? 6 : width - 6) : i % 2 ? width * 0.025 : width * 0.98;
        const top = section.offsetTop, tall = section.offsetHeight;
        points.push([x, top + tall * 0.35], [x, top + tall * 0.7]);
      });
      points.push([width / 2, height]);
      let d = `M${points[0]}`;
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1], [bx, by] = points[i], middle = (ay + by) / 2;
        d += ` C${ax},${middle} ${bx},${middle} ${bx},${by}`;
      }
      paths.forEach((p) => p.setAttribute('d', d));
      length = base.getTotalLength();
      light();
    };
    const onScroll = () => { frame ||= requestAnimationFrame(light); };
    const observer = new ResizeObserver(build);
    observer.observe(host);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, []);

  return (
    <svg ref={svg} aria-hidden data-testid="stream" className="pointer-events-none absolute inset-0 size-full" fill="none" stroke="var(--color-ice)" strokeLinecap="round">
      <path strokeWidth="1" opacity=".14" />
      <path strokeWidth="18" opacity=".06" stroke="var(--color-electric)" />
      <path strokeWidth="7" opacity=".16" stroke="var(--color-violet)" />
      <path strokeWidth="2" opacity=".7" />
      <path strokeWidth="5" className="pulse" />
    </svg>
  );
}
