'use client';
import { useState } from 'react';
import { CircleCheck, CircleDashed, CircleHelp, FileText, ListChecks, MessageCircleQuestion, MoveHorizontal } from 'lucide-react';

export function Problem() {
  const notes = [
    ['“Make it look premium.”', 'top-0 left-0 -rotate-3'],
    ['Who supplies the photos?', 'top-6 right-0 rotate-2'],
    ['“Should be quick, right?”', 'top-32 left-[14%] rotate-1'],
    ['Budget: never discussed', 'top-44 right-[6%] -rotate-2'],
    ['“I assumed payments were included.”', 'top-64 left-0 rotate-2'],
  ];
  return (
    <section id="problem" className="wrap grid items-center gap-10 py-20 lg:grid-cols-2 lg:py-28">
      <div data-reveal>
        <h2 className="h2">Most project failures begin before development.</h2>
        <p className="mt-4 max-w-xl text-lg text-mist">A client says one thing and means another. The team fills the gaps with assumptions. Nobody notices the missing decisions until the work has to be redone.</p>
      </div>
      <div data-reveal className="relative h-80" aria-label="Disconnected pieces of project information" role="img">
        <svg className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
          <path d="M18 10L38 28M82 18L66 40M42 46L60 58M70 62L48 76" stroke="#3b4668" strokeWidth=".5" strokeDasharray="2 3" fill="none" />
        </svg>
        {notes.map(([text, place], i) => (
          <div key={text} className={`absolute max-w-[62%] ${place}`}>
            <p className="drift glass px-4 py-3 text-sm" style={{ animationDelay: `${-i * 1.7}s` }}>{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Solution() {
  const [split, setSplit] = useState(50);
  return (
    <section id="solution" className="wrap py-20">
      <div data-reveal className="max-w-2xl">
        <h2 className="h2">Make every requirement visible.</h2>
        <p className="mt-4 text-lg text-mist">Drag the handle to compare the message as it arrived with the same information sorted.</p>
      </div>
      <div data-reveal className="card relative mt-8 grid overflow-hidden">
        <div className="col-start-1 row-start-1 flex items-center bg-midnight p-6 sm:p-10">
          <p className="max-w-2xl text-xl leading-9 text-slate-300 sm:text-3xl sm:leading-[1.6]">“hey need an online shop for my candles, UPI and card, keep it affordable, I have some photos, before Diwali if possible”</p>
        </div>
        <div className="col-start-1 row-start-1 bg-graphite p-4 sm:p-10" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
          <div className="grid h-full content-center gap-3 sm:grid-cols-3">
            {([['Confirmed', 'border-t-emerald-400', ['Online shop for candles', 'UPI and card payments']], ['Unclear', 'border-t-amber-300', ['“Affordable”', '“Before Diwali if possible”']], ['Missing', 'border-t-blue-400', ['Budget figure', 'Delivery areas', 'Number of products']]] as const).map(([name, colour, items]) => (
              <div key={name} className={`rounded-xl border border-t-2 border-line bg-obsidian p-3 ${colour}`}>
                <h3 className="font-semibold">{name}</h3>
                <ul className="mt-2 space-y-1 text-sm text-mist">{items.map((i) => <li key={i}>{i}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-ice" style={{ left: `${split}%` }}>
          <span className="absolute top-1/2 -left-4 grid size-8 place-items-center rounded-full bg-ice text-obsidian"><MoveHorizontal size={16} /></span>
        </span>
        <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Compare the raw message with the sorted brief" className="peer absolute inset-0 size-full cursor-ew-resize opacity-0" />
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:ring-2 peer-focus-visible:ring-ice peer-focus-visible:ring-inset" />
      </div>
      <p className="mt-3 text-xs text-mist">Illustrative example, not a live Gemini response.</p>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    ['Describe', 'Paste the original project request.'],
    ['Analyse', 'Gemini identifies confirmed information, ambiguity and missing decisions.'],
    ['Clarify', 'Receive a structured brief and questions to put to the client.'],
  ];
  return (
    <section id="how" className="wrap py-20">
      <h2 data-reveal className="h2">How it works</h2>
      <ol className="relative mt-10 grid gap-8 md:grid-cols-3">
        <span aria-hidden className="absolute top-5 right-[16%] left-5 hidden h-px bg-linear-to-r from-ice via-electric to-violet md:block" />
        {steps.map(([title, text], i) => (
          <li key={title} data-reveal className="relative" style={{ transitionDelay: `${i * 0.15}s` }}>
            <span className="grid size-10 place-items-center rounded-full border border-ice/50 bg-obsidian font-semibold text-ice">{i + 1}</span>
            <h3 className="mt-4 text-xl font-semibold">{title}</h3>
            <p className="mt-2 max-w-xs text-mist">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const OUTPUTS = [
  { name: 'Confirmed requirements', icon: CircleCheck, lines: ['An online store for handmade candles. From “online store to sell my handmade candles”', 'UPI and card payments. From “pay by UPI and card”'] },
  { name: 'Unclear wording', icon: CircleHelp, lines: ['“Keep it affordable”: no amount is given.', '“Before Diwali if possible”: is this a firm deadline?'] },
  { name: 'Missing decisions', icon: CircleDashed, lines: ['Delivery areas and charges', 'Returns and refunds', 'Who writes the product descriptions'] },
  { name: 'Deliverables', icon: ListChecks, lines: ['Product catalogue (requested)', 'Payment checkout (requested)', 'Order emails (suggested, needs confirmation)'] },
  { name: 'Client questions', icon: MessageCircleQuestion, lines: ['What is the most you can spend?', 'What date must the store be live?', 'Where will you deliver?'] },
  { name: 'Draft project brief', icon: FileText, lines: ['An editable document with nine sections.', 'Copy one section, or the whole brief.'] },
];

export function Output() {
  const [active, setActive] = useState(0);
  const current = OUTPUTS[active];
  return (
    <section id="output" className="wrap py-20">
      <div data-reveal className="max-w-2xl">
        <h2 className="h2">What you take to the client</h2>
        <p className="mt-4 text-lg text-mist">Six views of the same request. Choose one to preview it.</p>
      </div>
      <div data-reveal className="card mt-8 grid overflow-hidden md:grid-cols-[16rem_1fr]">
        <div role="group" aria-label="Preview sections" className="flex gap-1 overflow-x-auto border-b border-line p-2 md:flex-col md:border-r md:border-b-0">
          {OUTPUTS.map(({ name, icon: Icon }, i) => (
            <button key={name} type="button" aria-pressed={active === i} onClick={() => setActive(i)}
              className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${active === i ? 'bg-electric/20 text-white' : 'text-mist hover:bg-white/5 hover:text-white'}`}>
              <Icon size={16} aria-hidden />{name}
            </button>
          ))}
        </div>
        <div className="min-h-64 p-6 sm:p-8" aria-live="polite">
          <div key={active} className="panel-in">
            <h3 className="text-xl font-semibold">{current.name}</h3>
            <ul className="mt-4 divide-y divide-line">{current.lines.map((l) => <li key={l} className="py-3 text-slate-300">{l}</li>)}</ul>
          </div>
          <p className="mt-4 text-xs text-mist">Illustrative product preview, not a live Gemini response.</p>
        </div>
      </div>
    </section>
  );
}
