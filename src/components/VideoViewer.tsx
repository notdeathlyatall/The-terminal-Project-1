import { useEffect, useRef, useState } from "react";
import type { VideoDeck } from "../data/presentations";

type Props = {
  deck: VideoDeck;
  onClose: () => void;
};

const iconBtn =
  "touch-manipulation rounded border border-green-600 px-3 py-2 text-xs font-bold text-green-300 hover:bg-green-500/15 active:bg-green-500/30 md:text-sm";

export default function VideoViewer({ deck, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      wrapRef.current?.requestFullscreen?.().catch(() => {});
    }
  };

  // Take focus away from the terminal input while the video is open.
  useEffect(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  // Start playback; browsers may block sound, the controls are still there.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.play().catch(() => {});
  }, []);

  // Esc closes, F toggles fullscreen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Keep the fullscreen state in sync with the browser.
  useEffect(() => {
    const sync = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${deck.code} video`}
      className="fixed inset-0 z-40 flex flex-col bg-black font-mono text-green-400"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-green-900 px-3 py-2 md:px-6">
        <div className="glow min-w-0 truncate text-xs text-lime-300 md:text-sm">
          ● {deck.code} // {deck.title}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-xs text-green-600 sm:inline">STREAM 01/01</span>
          <button type="button" onClick={toggleFullscreen} className={iconBtn}>
            {fullscreen ? "⤡ WINDOW" : "⤢ FULLSCREEN"}
          </button>
          <button type="button" onClick={onClose} className={iconBtn}>
            ✕ EXIT
          </button>
        </div>
      </header>

      <div className="h-1 shrink-0 bg-green-950">
        <div className="h-full w-full bg-green-400" />
      </div>

      <div
        ref={wrapRef}
        className="flex min-h-0 flex-1 items-center justify-center bg-black p-3 md:p-6"
      >
        {failed ? (
          <div className="w-full max-w-2xl rounded border border-red-800 bg-red-950/20 p-6 text-center md:p-10">
            <p className="glow text-2xl font-bold text-red-400 md:text-4xl">NO SIGNAL</p>
            <p className="mt-4 text-base text-green-300 md:text-lg">
              No video found for {deck.code}.
            </p>
            <p className="mt-2 break-words text-sm text-green-500">
              Put an mp4 file at <span className="text-lime-300">{deck.video}</span>
            </p>
          </div>
        ) : (
          <video
            ref={videoRef}
            src={deck.video}
            controls
            playsInline
            preload="metadata"
            onError={() => setFailed(true)}
            className="max-h-full max-w-full bg-black"
          />
        )}
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-green-900 p-3 text-xs md:px-6">
        <span className="break-all text-green-600">
          SOURCE: <span className="text-green-300">{deck.video}</span>
        </span>
        <button type="button" onClick={onClose} className={iconBtn}>
          ◀ BACK TO INDEX
        </button>
      </footer>
    </div>
  );
}
