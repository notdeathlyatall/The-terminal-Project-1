import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import type { Slide, SlideDeck } from "../data/presentations";

type Props = {
  deck: SlideDeck;
  onClose: () => void;
};

function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  } else {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
}

function Heading({ children }: { children: string }) {
  return (
    <h2 className="glow border-b border-green-800 pb-4 text-3xl font-bold text-lime-300 md:text-5xl">
      <span className="text-green-600"># </span>
      {children}
    </h2>
  );
}

function SlideContent({ slide }: { slide: Slide }) {
  switch (slide.type) {
    case "title":
      return (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="mb-6 text-xs tracking-[0.4em] text-green-600 md:text-base">
            // PRESENTATION
          </p>
          <h2 className="glow text-6xl font-bold tracking-tight text-lime-300 md:text-9xl">
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p className="mt-6 max-w-3xl text-lg text-green-300 md:text-2xl">{slide.subtitle}</p>
          )}
          <div className="mt-10 h-px w-48 bg-green-500/60" />
        </div>
      );

    case "bullets":
      return (
        <>
          <Heading>{slide.title}</Heading>
          <ul className="mt-6 space-y-5 md:mt-10">
            {slide.items.map((item, i) => (
              <li key={i} className="flex gap-4 text-xl leading-relaxed text-green-200 md:text-3xl">
                <span className="shrink-0 text-lime-400">▸</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </>
      );

    case "cards":
      return (
        <>
          <Heading>{slide.title}</Heading>
          <div className="mt-6 grid gap-4 md:mt-10 md:grid-cols-3">
            {slide.cards.map((card, i) => (
              <div
                key={i}
                className="rounded border border-green-700 bg-green-950/30 p-5 md:p-6"
              >
                <div className="text-sm text-green-600">[{String(i + 1).padStart(2, "0")}]</div>
                <div className="mt-2 text-xl font-bold text-lime-300 md:text-2xl">
                  {card.heading}
                </div>
                <p className="mt-3 text-base leading-relaxed text-green-300 md:text-lg">
                  {card.text}
                </p>
              </div>
            ))}
          </div>
        </>
      );

    case "steps":
      return (
        <>
          <Heading>{slide.title}</Heading>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 md:mt-10 md:grid-cols-4">
            {slide.steps.map((step, i) => (
              <li key={i} className="rounded border border-green-700 p-5 md:p-6">
                <div className="text-4xl font-bold text-green-600 md:text-6xl">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div className="mt-3 text-xl font-bold text-lime-300 md:text-2xl">
                  {step.heading}
                </div>
                {step.text && (
                  <p className="mt-2 text-base text-green-300 md:text-lg">{step.text}</p>
                )}
              </li>
            ))}
          </ol>
        </>
      );
  }
}

const iconBtn =
  "touch-manipulation rounded border border-green-600 px-3 py-2 text-xs font-bold text-green-300 hover:bg-green-500/15 active:bg-green-500/30 md:text-sm";

const navBtn =
  "touch-manipulation h-12 min-w-[7rem] rounded border border-green-500 px-4 text-sm font-bold text-green-200 hover:bg-green-500/15 active:bg-green-500/30 disabled:cursor-not-allowed disabled:opacity-30 md:h-14 md:min-w-[9rem] md:text-base";

export default function PresentationViewer({ deck, onClose }: Props) {
  const slides = deck.slides;
  const total = slides.length;
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const next = useCallback(() => setIndex((i) => Math.min(i + 1, total - 1)), [total]);
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);

  // Take focus away from the terminal input while presenting.
  useEffect(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  // Keyboard navigation (arrows, space, page keys, Esc, F for fullscreen).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
        case " ":
        case "Enter":
          e.preventDefault();
          next();
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
        case "Backspace":
          e.preventDefault();
          prev();
          break;
        case "Home":
          setIndex(0);
          break;
        case "End":
          setIndex(total - 1);
          break;
        case "Escape":
          onClose();
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, onClose, total]);

  // Keep the fullscreen state in sync with the browser.
  useEffect(() => {
    const sync = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, []);

  // Swipe left / right (touch, pen or mouse drag).
  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    swipeStart.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true;
      if (dx < 0) next();
      else prev();
    }
  };

  // Tap the left half to go back, the right half to go forward.
  const handleStageClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left > rect.width / 2) next();
    else prev();
  };

  const current = slides[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${deck.code} presentation`}
      className="fixed inset-0 z-40 flex flex-col bg-black font-mono text-green-400"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-green-900 px-3 py-2 md:px-6">
        <div className="glow min-w-0 truncate text-xs text-lime-300 md:text-sm">
          ● {deck.code} // {deck.title}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-xs text-green-600 sm:inline">
            SLIDE {index + 1}/{total}
          </span>
          <button type="button" onClick={toggleFullscreen} className={iconBtn}>
            {fullscreen ? "⤡ WINDOW" : "⤢ FULLSCREEN"}
          </button>
          <button type="button" onClick={onClose} className={iconBtn}>
            ✕ EXIT
          </button>
        </div>
      </header>

      <div className="h-1 shrink-0 bg-green-950">
        <div
          className="h-full bg-green-400 transition-all duration-300"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>

      <div
        className="flex min-h-0 flex-1 cursor-pointer select-none justify-center p-3 md:p-8"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={handleStageClick}
      >
        <div
          key={index}
          className="animate-fade-up flex w-full max-w-6xl flex-col overflow-hidden rounded-sm border border-green-600/70 bg-black/80 p-6 shadow-[0_0_40px_rgba(74,222,128,0.12)] md:p-12"
        >
          <SlideContent slide={current} />
        </div>
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-green-900 p-3 md:px-6">
        <button type="button" onClick={prev} disabled={index === 0} className={navBtn}>
          ◀ PREV
        </button>

        <div className="flex items-center gap-1">
          <span className="text-sm text-green-500 sm:hidden">
            {index + 1} / {total}
          </span>
          <div className="hidden items-center sm:flex">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className="flex h-8 w-7 touch-manipulation items-center justify-center"
              >
                <span
                  className={`h-3 w-3 rounded-full border border-green-500 transition ${
                    i === index ? "bg-green-400 shadow-[0_0_8px_#4ade80]" : "bg-transparent"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <button type="button" onClick={next} disabled={index === total - 1} className={navBtn}>
          NEXT ▶
        </button>
      </footer>
    </div>
  );
}
