// ---------------------------------------------------------------------------
// Project content for the 7ISOS1 terminal.
//
// Each entry in the index is identified by its `number` (1-4) and its `code`.
//   kind: "video"  -> plays a video from the public/videos folder
//   kind: "slides" -> shows a slide deck (see the Slide type below)
//
// SWAPPING A VIDEO
// Videos are looked up by file name at runtime, not bundled into the app.
// To change the video shown for an entry, drop a new file with the SAME name
// into public/videos/ (or into dist/videos/ after a build):
//
//   public/videos/74ES1.mp4    <- entry 1 (74ES1)
//   public/videos/example.mp4  <- entry 2 (7ISOS1)
//
// Example: to replace 7ISOS1's video, overwrite public/videos/example.mp4 with
// any other mp4 that is also called example.mp4. No code change is needed.
// ---------------------------------------------------------------------------

export type Slide =
  | { type: "title"; title: string; subtitle?: string }
  | { type: "bullets"; title: string; items: string[] }
  | { type: "cards"; title: string; cards: { heading: string; text: string }[] }
  | { type: "steps"; title: string; steps: { heading: string; text?: string }[] };

export type SlideDeck = {
  number: number;
  kind: "slides";
  code: string;
  title: string;
  slides: Slide[];
};

export type VideoDeck = {
  number: number;
  kind: "video";
  code: string;
  title: string;
  /** Path to the video file, relative to the site root. */
  video: string;
};

export type Deck = SlideDeck | VideoDeck;

/** How many numbered slots the index shows (1 - 4). */
export const SLOT_COUNT = 4;

export const decks: Deck[] = [
  {
    number: 1,
    kind: "video",
    code: "74ES1",
    title: "Briefing Video",
    video: "/videos/74ES1.mp4",
  },
  {
    number: 2,
    kind: "video",
    code: "7ISOS1",
    title: "Video Log",
    video: "/videos/example.mp4",
  },
];
