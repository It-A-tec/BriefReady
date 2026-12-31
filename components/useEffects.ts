'use client';
import { useEffect, useRef, type PointerEvent } from 'react';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = () => window.matchMedia('(pointer: fine)').matches;

/** Buttons lean slightly towards a mouse pointer. No effect for touch, keyboard or reduced motion. */
export const magnetic = {
  onPointerMove(e: PointerEvent<HTMLElement>) {
    if (!fine() || calm()) return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.transform = `translate(${(e.clientX - box.left - box.width / 2) * 0.12}px, ${(e.clientY - box.top - box.height / 2) * 0.25}px)`;
  },
  onPointerLeave(e: PointerEvent<HTMLElement>) { e.currentTarget.style.transform = ''; },
};

export function spotlight(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - box.top}px`);
}

/** Reveals [data-reveal] elements as they are scrolled to. Elements already on screen are left alone. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (calm() || !('IntersectionObserver' in window)) return;
    const nodes = [...(ref.current?.querySelectorAll<HTMLElement>('[data-reveal]') ?? [])];
    const observer = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { (e.target as HTMLElement).dataset.reveal = 'in'; observer.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    for (const node of nodes) {
      if (node.getBoundingClientRect().top < window.innerHeight) continue;
      node.dataset.reveal = 'wait';
      observer.observe(node);
    }
    return () => observer.disconnect();
  }, []);
  return ref;
}

/** Tilts a [data-tilt] window towards a mouse pointer. */
export function tilt(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse' || calm()) return;
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 5}deg`);
  e.currentTarget.style.setProperty('--rx', `${(0.5 - (e.clientY - box.top) / box.height) * 5}deg`);
}
export function untilt(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.removeProperty('--rx');
  e.currentTarget.style.removeProperty('--ry');
}
