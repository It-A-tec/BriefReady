'use client';
import { useEffect, useRef, useState } from 'react';
import { Landing } from '@/components/landing/Landing';
import { Logo } from '@/components/Logo';
import { Workspace } from '@/components/Workspace';

const LINKS = [['problem', 'Problem'], ['solution', 'Solution'], ['how', 'How it works'], ['output', 'Output']];

export default function Page() {
  // Both views stay mounted, so work in progress survives a visit to the overview.
  const [workspace, setWorkspace] = useState(false);
  const [section, setSection] = useState('');
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    const read = () => setWorkspace(window.location.hash === '#workspace');
    read();
    window.addEventListener('hashchange', read);
    window.addEventListener('popstate', read);
    return () => { window.removeEventListener('hashchange', read); window.removeEventListener('popstate', read); };
  }, []);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (workspace) { window.scrollTo({ top: 0, behavior: 'instant' }); main.current?.focus({ preventScroll: true }); }
  }, [workspace]);

  useEffect(() => {
    if (workspace) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setSection(e.target.id); else setSection((s) => (s === e.target.id ? '' : s)); }),
      { rootMargin: '-40% 0px -55% 0px' },
    );
    LINKS.forEach(([id]) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [workspace]);

  const go = (toWorkspace: boolean) => {
    window.history.pushState(null, '', toWorkspace ? '#workspace' : window.location.pathname);
    setWorkspace(toWorkspace);
    if (!toWorkspace) window.scrollTo({ top: 0 });
  };

  return (
    <>
      <a href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }} className="sr-only z-50 rounded-full bg-ice px-4 py-2 text-obsidian focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-obsidian/85 backdrop-blur-md">
        <div className="wrap flex h-16 items-center gap-4">
          <button type="button" onClick={() => go(false)} className="cursor-pointer" aria-label="BriefReady home"><Logo /></button>
          {!workspace && (
            <nav aria-label="On this page" className="mx-auto hidden gap-1 md:flex">
              {LINKS.map(([id, name]) => (
                <a key={id} href={`#${id}`} aria-current={section === id ? 'true' : undefined}
                  className={`relative px-3 py-2 text-sm transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-px after:origin-left after:bg-ice after:transition-transform ${section === id ? 'text-white after:scale-x-100' : 'text-mist after:scale-x-0 hover:text-white'}`}>
                  {name}
                </a>
              ))}
            </nav>
          )}
          <button type="button" className="btn btn-quiet ml-auto" onClick={() => go(!workspace)}>{workspace ? 'Back to overview' : 'Open workspace'}</button>
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="outline-none">
        <div hidden={workspace}><Landing onStart={() => go(true)} /></div>
        <div hidden={!workspace} className="panel-in"><Workspace /></div>
      </main>
      <footer className="wrap flex flex-wrap items-center justify-between gap-3 border-t border-line py-8 text-sm text-mist">
        <Logo /><span>Clarity before commitment.</span>
      </footer>
    </>
  );
}
