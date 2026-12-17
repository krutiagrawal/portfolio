'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BrowserFrame, PhoneFrame } from './DeviceFrame';
import type { Project } from './ProjectsCarousel';

type TabId = 'about' | 'tech' | 'images' | 'walkthrough';

const TABS: { id: TabId; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'tech', label: 'Technologies' },
  { id: 'images', label: 'Images' },
  { id: 'walkthrough', label: 'Walkthrough' },
];

/** Repeating 4-cell bento pattern on a 4-column grid: one big tile, one wide tile, two small tiles. */
const BENTO_SPANS = ['col-span-2 row-span-2', 'col-span-2 row-span-1', 'col-span-1 row-span-1', 'col-span-1 row-span-1'];

/**
 * Tabbed detail dialog for a single project. Rather than a flat stacked
 * hero-image-then-text layout, the project's cover shot sits in an actual
 * device frame (browser chrome for the two web apps, a phone bezel for the
 * mobile app) tilted a few degrees and floated beside the title so the
 * kicker/heading text wraps around it like a magazine pull-image. The same
 * frame reappears, tilted the other way and scattered rather than gridded,
 * for every image in the Images tab, and wraps the actual walkthrough video
 * so it reads as "looking at a phone" instead of a bare <video> in a box.
 * Hand-built (no dialog/tabs library here) and portaled to document.body —
 * the carousel section this opens from gets GSAP-pinned, and `position:
 * fixed` inside a transformed ancestor doesn't behave like real fixed
 * positioning, so the overlay has to render outside that subtree entirely.
 */
export function ProjectDialog({
  project,
  onClose,
  returnFocusTo,
}: {
  project: Project;
  onClose: () => void;
  returnFocusTo: HTMLElement | null;
}) {
  const [activeTab, setActiveTab] = useState<TabId>('about');
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButtonRef.current?.focus({ preventScroll: true });
    return () => {
      returnFocusTo?.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const Frame = project.frame === 'phone' ? PhoneFrame : BrowserFrame;
  const heroImage = project.images[0];
  const heroWidthClass = project.frame === 'phone' ? 'w-[92px] sm:w-[140px]' : 'w-[170px] sm:w-[220px]';

  return createPortal(
    <div
      className="dialog-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-brown/80 backdrop-blur-sm sm:items-center sm:p-8"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="dialog-panel-in relative flex max-h-[90svh] w-full max-w-3xl flex-col border-t border-rust/40 bg-beige shadow-[0_40px_100px_-20px_rgba(36,26,18,0.6)] dark:bg-brown sm:max-h-[88svh] sm:border"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center border border-rust/30 bg-beige/90 font-display text-xl leading-none dark:bg-brown/90 sm:right-4 sm:top-4 sm:h-8 sm:w-8 sm:bg-transparent sm:text-lg dark:sm:bg-transparent text-brown/50 transition-colors hover:border-rust hover:bg-rust hover:text-beige dark:text-beige/50"
        >
          &times;
        </button>

        <div className="dialog-scroll flex-1 overflow-y-auto">
          <div className="px-5 pb-8 pt-5 sm:px-10 sm:pb-10 sm:pt-9">
            {heroImage && (
              <div className={`mx-auto mb-5 sm:float-right sm:ml-5 sm:mb-3 sm:mx-0 ${heroWidthClass}`}>
                <Frame className="w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={heroImage} alt={project.name} className="w-full object-cover" />
                </Frame>
              </div>
            )}

            <div className="mb-2 flex items-center gap-3 sm:mb-4">
              <span className="h-px w-6 bg-rust/40 sm:w-8" aria-hidden />
              <p className="font-rajdhani text-[0.65rem] font-medium uppercase tracking-[0.3em] text-rust/80 sm:text-xs sm:tracking-[0.4em]">
                {project.role} &middot; {project.year}
              </p>
            </div>
            <h3
              id="project-dialog-title"
              className="font-display text-[1.7rem] font-medium italic leading-[1.12] text-brown dark:text-beige sm:text-5xl sm:leading-[1.08]"
            >
              {project.name}
            </h3>

            <div role="tablist" aria-label="Project details" className="no-scrollbar clear-both mt-6 flex gap-2 overflow-x-auto pb-1 sm:mt-9 sm:gap-8 sm:overflow-visible sm:border-b sm:border-rust/15 sm:pb-0">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`project-tab-${tab.id}`}
                  aria-selected={activeTab === tab.id}
                  aria-controls={`project-tabpanel-${tab.id}`}
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 rounded-full border px-3.5 py-1.5 font-rajdhani text-[13px] font-semibold uppercase tracking-[0.12em] transition-colors duration-300 sm:rounded-none sm:border-0 sm:px-0 sm:py-0 sm:pb-3 sm:font-serif sm:text-[15px] sm:font-normal sm:normal-case sm:italic sm:tracking-normal ${
                    activeTab === tab.id
                      ? 'border-rust bg-rust text-beige sm:bg-transparent sm:text-rust'
                      : 'border-rust/25 text-brown/60 hover:text-brown/80 dark:text-beige/60 dark:hover:text-beige/80 sm:text-brown/45 dark:sm:text-beige/45'
                  }`}
                >
                  {tab.label}
                  {activeTab === tab.id && <span className="absolute inset-x-0 -bottom-px hidden h-px bg-rust sm:block" />}
                </button>
              ))}
            </div>

            <div className="mt-5 sm:mt-7">
              <div
                role="tabpanel"
                id="project-tabpanel-about"
                aria-labelledby="project-tab-about"
                hidden={activeTab !== 'about'}
              >
                <p className="font-serif text-[0.95rem] leading-[1.7] text-brown/90 dark:text-beige/90 sm:text-lg sm:leading-relaxed sm:first-letter:float-left sm:first-letter:mr-2 sm:first-letter:font-display sm:first-letter:text-6xl sm:first-letter:font-medium sm:first-letter:italic sm:first-letter:leading-[0.8] sm:first-letter:text-rust">
                  {project.description}
                </p>
              </div>

              <div
                role="tabpanel"
                id="project-tabpanel-tech"
                aria-labelledby="project-tab-tech"
                hidden={activeTab !== 'tech'}
              >
                <ul className="flex flex-wrap gap-2">
                  {project.tech.map((t) => (
                    <li
                      key={t}
                      className="border border-rust/30 bg-rust/5 px-2.5 py-1 font-rajdhani text-xs font-semibold uppercase tracking-[0.1em] text-brown/80 dark:text-beige/80 sm:px-3 sm:py-1.5 sm:text-[0.8rem]"
                    >
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div
                role="tabpanel"
                id="project-tabpanel-images"
                aria-labelledby="project-tab-images"
                hidden={activeTab !== 'images'}
              >
                {project.images.length > 0 ? (
                  <div className="grid grid-cols-4 auto-rows-[68px] gap-2 py-1 sm:auto-rows-[130px] sm:gap-3 sm:py-2">
                    {project.images.map((src, i) => (
                      <div key={src} className={BENTO_SPANS[i % BENTO_SPANS.length]}>
                        <Frame className="h-full w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={src} alt={project.name} className="h-full w-full object-cover" />
                        </Frame>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ComingSoonNote label="Images coming soon" />
                )}
              </div>

              <div
                role="tabpanel"
                id="project-tabpanel-walkthrough"
                aria-labelledby="project-tab-walkthrough"
                hidden={activeTab !== 'walkthrough'}
              >
                {project.video ? (
                  <div className="flex justify-center py-2">
                    <Frame className={project.frame === 'phone' ? 'w-[190px] sm:w-[250px]' : 'w-full'}>
                      {/* Portrait mobile-screen recording, shown at its own
                          screen-shaped frame instead of a forced 16:9 box —
                          object-contain against the bezel's own brown so
                          there's no stray black letterboxing. */}
                      <video
                        controls
                        playsInline
                        preload="metadata"
                        src={project.video}
                        className={`w-full bg-brown object-contain ${project.frame === 'phone' ? 'aspect-[9/19.5]' : 'aspect-[16/10]'}`}
                      />
                    </Frame>
                  </div>
                ) : (
                  <ComingSoonNote label="Walkthrough coming soon" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function ComingSoonNote({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 border-l-2 border-rust/30 py-1 pl-4">
      <span className="font-serif text-sm italic text-brown/45 dark:text-beige/45 sm:text-base">{label}</span>
    </div>
  );
}
