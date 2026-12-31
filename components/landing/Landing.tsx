'use client';
import { magnetic, spotlight, useReveal } from '../useEffects';
import { Fragments } from './Fragments';
import { HeroPreview } from './HeroPreview';
import { Intro } from './Intro';
import { Plate } from './Plate';
import { Stream } from './Stream';
import { HowItWorks, Output, Problem, Solution } from './Story';

const delay = (s: number) => ({ '--d': `${s}s` }) as React.CSSProperties;

export function Landing({ onStart }: { onStart: () => void }) {
  const ref = useReveal<HTMLDivElement>();
  const cta = (
    <button type="button" className="btn btn-primary min-h-12! px-7! text-base!" onClick={onStart} {...magnetic}>Create Your First Brief</button>
  );

  return (
    <div className="relative">
      <Intro />
      <Stream />
      <div ref={ref} className="relative">
      <section className="relative isolate overflow-hidden" onPointerMove={spotlight}>
        <div aria-hidden className="grid-bg absolute inset-0 -z-10" />
        <div aria-hidden className="spotlight absolute inset-0 -z-10" />
        <div className="relative">
          <Fragments settled={false} />
          <div className="wrap relative pt-16 pb-44 sm:pt-24 lg:pb-20">
            <h1 className="max-w-3xl text-[2.25rem] leading-[1.06] font-semibold tracking-[-0.035em] text-white sm:text-6xl lg:text-[4rem]">
              <span className="rise block" style={delay(0.2)}>From vague ideas</span>
              <span className="rise block bg-linear-to-r from-white via-ice to-violet bg-clip-text pb-1 text-transparent" style={delay(0.45)}>to <span className="whitespace-nowrap">crystal-clear</span> briefs.</span>
            </h1>
            <p className="rise mt-6 max-w-xl text-lg text-mist" style={delay(0.7)}>Transform unstructured project requests into clear requirements, actionable deliverables and the right questions before development begins.</p>
            <div className="rise mt-8 flex flex-wrap gap-3" style={delay(0.85)}>
              {cta}
              <a href="#problem" className="btn btn-quiet min-h-12! px-6! text-base!">Explore the Experience</a>
            </div>
          </div>
        </div>
        <div className="rise wrap pb-16" style={delay(1.1)}><HeroPreview /></div>
      </section>

      <Problem />
      <Solution />
      <Plate />
      <HowItWorks />
      <Output />

      <section className="relative isolate overflow-hidden py-28 text-center" onPointerMove={spotlight}>
        <div aria-hidden className="spotlight absolute inset-0 -z-10" />
        <div data-reveal className="wrap">
          <h2 className="mx-auto max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">Start every project with clarity.</h2>
          <div className="mt-8 flex justify-center">{cta}</div>
        </div>
      </section>
      </div>
    </div>
  );
}
