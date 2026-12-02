import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import PresentationViewer from "./components/PresentationViewer";
import VideoViewer from "./components/VideoViewer";
import { decks, SLOT_COUNT } from "./data/presentations";
import type { Deck } from "./data/presentations";

const ACCESS_CODE = "PMSKVK";
const PROMPT = "operator@74ES1:~$";
const ACCESS_PROMPT = "ACCESS CODE:";

type LineKind = "accent" | "muted" | "info" | "ok" | "err" | "warn" | "out" | "cmd" | "menu" | "gap";
type Line = { id: number; kind: LineKind; text?: string; prompt?: string };
type Stage = "auth" | "shell";

const BOOT_LINES: { kind: LineKind; text: string }[] = [
  { kind: "accent", text: "74ES1 SECURE TERMINAL  //  v1.0.4" },
  { kind: "muted", text: "(c) 2026 - restricted system. All activity is logged." },
  { kind: "gap", text: "" },
  { kind: "ok", text: "[ OK ] Establishing encrypted link" },
  { kind: "ok", text: "[ OK ] Loading project index" },
  { kind: "ok", text: "[ OK ] Calibrating display" },
  { kind: "gap", text: "" },
  { kind: "info", text: "Authentication required." },
  { kind: "info", text: "Enter your ACCESS CODE and press ENTER." },
];

const HELP_LINES = [
  "AVAILABLE COMMANDS",
  "  LIST            show the project index",
  "  1  or  74ES1    open project 1 (video)",
  "  2  or  7ISOS1   open project 2 (video)",
  "  CLS             clear the screen",
  "  LOGOUT          end the session",
  "  HELP            show this help",
];

const KEY_ROWS = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["Z", "X", "C", "V", "B", "N", "M", "DEL"],
];

const LINE_STYLE: Record<LineKind, string> = {
  accent: "font-bold text-lime-300 glow",
  muted: "text-green-700",
  info: "text-green-400",
  ok: "text-emerald-300 glow",
  err: "text-red-400",
  warn: "text-amber-300",
  out: "text-green-300",
  cmd: "text-green-100",
  menu: "",
  gap: "h-3",
};

const keyBtn =
  "touch-manipulation select-none h-11 min-w-0 flex-1 rounded-md border border-green-700/70 bg-green-950/40 text-sm font-semibold text-green-300 hover:bg-green-900/50 active:bg-green-500/30 md:h-10 md:text-sm";

const isTouchDevice = () => !!window.matchMedia?.("(pointer: coarse)").matches;

const later = (fn: () => void, ms: number) => window.setTimeout(fn, ms);

/** Numbered list of presentations. Tapping an entry runs its number. */
function PresentationMenu({ onSelect }: { onSelect: (value: string) => void }) {
  const slots = Array.from({ length: SLOT_COUNT }, (_, i) => i + 1);
  return (
    <div className="my-3 max-w-2xl space-y-2">
      <p className="glow text-lime-300">
        PROJECT INDEX  //  {decks.length} of {SLOT_COUNT} entries online
      </p>
      {slots.map((n) => {
        const deck = decks.find((d) => d.number === n);
        return (
          <button
            key={n}
            type="button"
            onClick={() => onSelect(String(n))}
            className={`flex w-full touch-manipulation items-center gap-3 rounded border px-4 py-3 text-left text-base transition md:text-lg ${
              deck
                ? "border-green-500 bg-green-500/10 text-green-100 hover:bg-green-500/20 active:bg-green-500/30"
                : "border-green-900 text-green-800 hover:bg-green-950"
            }`}
          >
            <span className={deck ? "font-bold text-lime-300" : ""}>[{n}]</span>
            <span className="flex-1 truncate">
              {deck ? `${deck.code}  ${deck.title}` : "-----  empty slot"}
            </span>
            <span className="shrink-0 text-xs">{deck ? "● ONLINE" : "○ LOCKED"}</span>
          </button>
        );
      })}
      <p className="pt-1 text-xs text-green-700">
        Tap an entry, or type its number or code and press ENTER.
      </p>
    </div>
  );
}

export default function App() {
  const [lines, setLines] = useState<Line[]>([]);
  const [booting, setBooting] = useState(true);
  const [stage, setStage] = useState<Stage>("auth");
  const [input, setInput] = useState("");
  const [showKeypad, setShowKeypad] = useState(isTouchDevice);
  const [activeDeck, setActiveDeck] = useState<Deck | null>(null);

  const idRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const push = (kind: LineKind, text = "", prompt?: string) => {
    const id = ++idRef.current;
    setLines((prev) => [...prev, { id, kind, text, prompt }]);
  };

  // Boot sequence: print the startup lines one by one.
  useEffect(() => {
    let i = 0;
    let timer = 0;
    const step = () => {
      if (i < BOOT_LINES.length) {
        const line = BOOT_LINES[i++];
        push(line.kind, line.text);
        timer = window.setTimeout(step, 240);
      } else {
        setBooting(false);
      }
    };
    timer = window.setTimeout(step, 200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the newest line in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, stage, booting, activeDeck]);

  // Keep the input focused so typing works straight away.
  useEffect(() => {
    if (!booting && !activeDeck) inputRef.current?.focus();
  }, [booting, activeDeck, stage]);

  const openDeck = (deck: Deck) => {
    push("info", `Decrypting ${deck.code} ...`);
    push(
      "muted",
      deck.kind === "video" ? "[##########] 100%  stream buffered" : "[##########] 100%  slides loaded"
    );
    later(() => setActiveDeck(deck), 700);
  };

  const closeDeck = () => {
    setActiveDeck(null);
    push("info", "Project closed.");
    push("menu");
  };

  const runCommand = (raw: string) => {
    const cmd = raw.trim().toUpperCase();
    if (!cmd) return;

    if (cmd === "HELP" || cmd === "?") {
      HELP_LINES.forEach((t) => push("out", t));
      return;
    }
    if (cmd === "LIST" || cmd === "LS") {
      push("menu");
      return;
    }
    if (cmd === "CLS" || cmd === "CLEAR") {
      setLines([]);
      return;
    }
    if (cmd === "LOGOUT" || cmd === "EXIT") {
      push("info", "Session closed. Goodbye, operator.");
      later(() => {
        setStage("auth");
        push("info", "Enter your ACCESS CODE to reconnect.");
      }, 700);
      return;
    }

    const target = cmd.replace(/^OPEN\s+/, "");
    const deck = decks.find((d) => d.code.toUpperCase() === target || String(d.number) === target);
    if (deck) {
      openDeck(deck);
      return;
    }

    const n = Number(target);
    if (/^\d+$/.test(target) && n >= 1 && n <= SLOT_COUNT) {
      push("err", `Entry ${n} is locked. No project has been assigned yet.`);
      return;
    }

    push("err", `Command not found: ${raw.trim()}. Type HELP for options.`);
  };

  const execute = (raw: string) => {
    if (stage === "auth") {
      push("cmd", "*".repeat(raw.length), ACCESS_PROMPT);
      const code = raw.trim().toUpperCase();

      if (!code) {
        push("warn", "ACCESS CODE cannot be empty.");
        return;
      }

      if (code === ACCESS_CODE) {
        push("ok", "ACCESS GRANTED. Welcome, operator.");
        later(() => {
          setStage("shell");
          push("info", "Session established. Pick an entry below or type its number.");
          push("menu");
        }, 700);
      } else {
        push("err", "ACCESS DENIED. Invalid access code.");
        push("muted", "Check the code and try again.");
      }
      return;
    }

    push("cmd", raw, PROMPT);
    runCommand(raw);
  };

  const submit = () => {
    const value = input;
    setInput("");
    execute(value);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  const press = (key: string) => {
    if (key === "DEL") setInput((v) => v.slice(0, -1));
    else setInput((v) => (v + key).slice(0, 48));
  };

  const focusInput = () => {
    // Don't steal focus while the user is selecting text.
    if (!activeDeck && window.getSelection()?.toString() === "") {
      inputRef.current?.focus();
    }
  };

  const quickActions =
    stage === "shell"
      ? [
          { label: "LIST", run: () => execute("LIST") },
          { label: "HELP", run: () => execute("HELP") },
          { label: "CLS", run: () => execute("CLS") },
          { label: "ENTER", run: submit, primary: true },
        ]
      : [
          { label: "CLR", run: () => setInput("") },
          { label: "ENTER", run: submit, primary: true },
        ];

  return (
    <div className="flex h-dvh flex-col bg-black font-mono text-green-400">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-green-900 px-3 py-2 text-xs md:px-6 md:text-sm">
        <span className="glow truncate text-lime-300">● 74ES1 TERMINAL</span>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-green-700 sm:inline">
            {stage === "shell" ? "SESSION: ACTIVE" : "SESSION: LOCKED"}
          </span>
          <button
            type="button"
            onClick={() => setShowKeypad((v) => !v)}
            className="touch-manipulation rounded border border-green-700 px-2 py-1 hover:bg-green-900/40"
          >
            {showKeypad ? "HIDE KEYPAD" : "KEYPAD"}
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        onClick={focusInput}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-3 text-base md:px-6 md:text-lg"
      >
        {lines.map((line) =>
          line.kind === "menu" ? (
            <PresentationMenu key={line.id} onSelect={execute} />
          ) : (
            <div
              key={line.id}
              className={`whitespace-pre-wrap break-words ${LINE_STYLE[line.kind]}`}
            >
              {line.prompt && <span className="mr-2 text-green-500">{line.prompt}</span>}
              {line.text}
            </div>
          )
        )}

        {!booting && !activeDeck && (
          <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
            <span className="glow shrink-0 whitespace-pre text-green-500">
              {stage === "auth" ? ACCESS_PROMPT : PROMPT}
            </span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              type={stage === "auth" ? "password" : "text"}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-label="Terminal input"
              className="min-w-0 flex-1 bg-transparent text-base text-green-100 caret-green-400 outline-none md:text-lg"
            />
          </form>
        )}
      </div>

      {showKeypad && !activeDeck && (
        <div className="shrink-0 space-y-1.5 border-t border-green-900 bg-black/90 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {KEY_ROWS.map((row, i) => (
            <div key={i} className="flex justify-center gap-1">
              {row.map((k) => (
                <button
                  key={k}
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => press(k)}
                  className={keyBtn}
                >
                  {k}
                </button>
              ))}
            </div>
          ))}
          <div className="flex gap-1">
            {quickActions.map((q) => (
              <button
                key={q.label}
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={q.run}
                className={`${keyBtn} ${
                  q.primary
                    ? "border-green-400 bg-green-500/20 text-lime-200 hover:bg-green-500/30"
                    : ""
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeDeck &&
        (activeDeck.kind === "video" ? (
          <VideoViewer deck={activeDeck} onClose={closeDeck} />
        ) : (
          <PresentationViewer deck={activeDeck} onClose={closeDeck} />
        ))}
    </div>
  );
}
