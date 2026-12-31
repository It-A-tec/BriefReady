'use client';
import { useEffect, useRef } from 'react';

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** A plate opens out of the header logo and folds back into it as the page scrolls past. */
export function Plate() {
  const section = useRef<HTMLElement>(null);
  const plate = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const outer = section.current!, card = plate.current!;
      const box = outer.getBoundingClientRect();
      const logo = document.querySelector('header svg')?.getBoundingClientRect();
      if (!box.height || !logo) return;
      const p = clamp(-box.top / (box.height - window.innerHeight));
      let open = Math.min(clamp(p / 0.3), clamp((1 - p) / 0.25));
      open = open * open * (3 - 2 * open);
      const stage = card.parentElement!.getBoundingClientRect();
      const dx = logo.x + logo.width / 2 - (stage.x + stage.width / 2);
      const dy = logo.y + logo.height / 2 - (stage.y + stage.height / 2);
      const small = logo.width / card.offsetWidth;
      card.style.transform = `translate(${dx * (1 - open)}px, ${dy * (1 - open)}px) scale(${small + (1 - small) * open})`;
      card.style.borderRadius = `${24 + (1 - open) * 400}px`;
      card.style.visibility = open > 0.001 && box.top < window.innerHeight * 0.2 ? 'visible' : 'hidden';
      (card.firstElementChild as HTMLElement).style.opacity = String(clamp((open - 0.7) / 0.3));
    };
    const queue = () => { frame ||= requestAnimationFrame(draw); };
    const observer = new ResizeObserver(queue);
    observer.observe(section.current!);
    window.addEventListener('scroll', queue, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener('scroll', queue); cancelAnimationFrame(frame); };
  }, []);

  return (
    <section ref={section} aria-labelledby="rule-title" className="h-[300vh] motion-reduce:h-auto motion-reduce:py-20">
      <div className="pointer-events-none sticky top-0 z-45 grid h-screen place-items-center motion-reduce:static motion-reduce:h-auto">
        <div ref={plate} data-testid="plate" className="pointer-events-auto max-h-[calc(100vh-6rem)] w-[min(47rem,calc(100%-2rem))] overflow-auto rounded-3xl bg-ice p-6 text-obsidian motion-reduce:max-h-none sm:p-12">
          <div>
            <h2 id="rule-title" className="text-3xl font-semibold tracking-tight sm:text-5xl">An assumption is never a requirement.</h2>
            <ul className="mt-6 text-lg font-medium sm:text-2xl">
              {['Stated clearly: Confirmed, with the quotation.', 'Stated vaguely: Unclear, with the question to ask.', 'Not stated: Missing, until the client decides.', 'Quotation not found: flagged as Unverified.'].map((line) => (
                <li key={line} className="border-t-2 border-obsidian py-3">{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
