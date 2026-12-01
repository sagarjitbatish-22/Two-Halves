import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRoom, type RoomStatus } from "@/hooks/useRoom";
import {
  PUZZLES, THEMES, THEME_IDS, allSolved, checkAnswer, generateRoomCode, isValidCodeFormat, normalizeCode,
  CODE_LENGTH, secondsLeft, isUrgent, formatClock, type Role, type ThemeId,
} from "@/lib/game/rules";
import { sfx } from "@/lib/game/sound";

const GameScene = lazy(() => import("./GameScene"));

type Session = { code: string; mode: "create" | "join" | "demo" };

export function PlayGame() {
  const [session, setSession] = useState<Session | null>(null);
  const [joinCode, setJoinCode] = useState("");
  const [formError, setFormError] = useState("");
  const [sound, setSound] = useState(false);

  const soundToggle = (
    <button
      onClick={() => setSound((s) => !s)}
      aria-pressed={sound}
      className="rounded-full border border-border px-3 py-1 text-sm hover:border-primary"
    >{sound ? "🔊 Sound on" : "🔇 Sound off"}</button>
  );

  if (session) {
    const leave = () => setSession(null);
    return session.mode === "demo"
      ? <DemoRoom sound={sound} soundToggle={soundToggle} onLeave={leave} />
      : <OnlineRoom session={session as Session & { mode: "create" | "join" }} sound={sound} soundToggle={soundToggle} onLeave={leave} />;
  }

  const join = (e: FormEvent) => {
    e.preventDefault();
    const code = normalizeCode(joinCode);
    if (!isValidCodeFormat(code)) { setFormError(`Room codes are ${CODE_LENGTH} letters and numbers.`); return; }
    setFormError("");
    setSession({ code, mode: "join" });
  };

  return (
    <div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-border/50 bg-background/40 p-6 text-left">
          <h3 className="font-display text-2xl">Player A</h3>
          <p className="mt-2 text-sm text-muted-foreground">Create a room and share its code with your other half.</p>
          <button
            onClick={() => setSession({ code: generateRoomCode(), mode: "create" })}
            className="mt-6 w-full rounded-full bg-primary px-6 py-3 font-medium text-primary-foreground shadow-glow transition-transform hover:scale-[1.02]"
          >Create a room</button>
        </div>
        <form onSubmit={join} className="rounded-xl border border-border/50 bg-background/40 p-6 text-left">
          <h3 className="font-display text-2xl">Player B</h3>
          <label htmlFor="room-code" className="mt-2 block text-sm text-muted-foreground">Enter the 6-character room code.</label>
          <div className="mt-6 flex gap-2">
            <input
              id="room-code" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} maxLength={8} placeholder="ABC123"
              className="min-w-0 flex-1 rounded-full border border-input bg-background/60 px-4 py-3 font-mono tracking-[0.3em] uppercase outline-hidden focus:border-primary"
            />
            <button type="submit" className="shrink-0 rounded-full border border-primary px-5 py-3 font-medium hover:bg-primary">Join</button>
          </div>
          {formError && <p role="alert" className="mt-3 text-sm text-gold">{formError}</p>}
        </form>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button onClick={() => setSession({ code: "DEMO", mode: "demo" })} className="rounded-full border border-gold/60 px-5 py-2 text-sm text-gold hover:bg-gold/10">
          Demo Mode — play both halves yourself
        </button>
        {soundToggle}
      </div>
    </div>
  );
}

const MESSAGES: Partial<Record<RoomStatus, { title: string; body: string }>> = {
  invalid: { title: "No room with that code", body: "Check the code with your partner — nobody is waiting in that room." },
  full: { title: "This room is full", body: "Two players are already holding the halves of this map." },
  "connection-lost": { title: "Connection lost", body: "We couldn't reach the room. Check your connection and try again." },
};

type Common = { sound: boolean; soundToggle: React.ReactNode; onLeave: () => void };

function OnlineRoom({ session, ...rest }: Common & { session: { code: string; mode: "create" | "join" } }) {
  const [attempt, setAttempt] = useState(0);
  const room = useRoom(session.code, session.mode, attempt);
  const msg = MESSAGES[room.status];
  if (msg) {
    return (
      <div className="py-6 text-center">
        <h3 className="font-display text-3xl">{msg.title}</h3>
        <p className="mt-3 text-muted-foreground">{msg.body}</p>
        <div className="mt-6 flex justify-center gap-3">
          {room.status === "connection-lost" && (
            <button onClick={() => setAttempt((a) => a + 1)} className="rounded-full bg-primary px-6 py-2.5 text-primary-foreground">Try again</button>
          )}
          <button onClick={rest.onLeave} className="rounded-full border border-border px-6 py-2.5">Back</button>
        </div>
      </div>
    );
  }
  return <RoomView {...rest} code={session.code} status={room.status} role={room.role} solved={room.solved}
    solve={room.solve} startedAt={room.startedAt} theme={room.theme} setTheme={room.setTheme} />;
}

function DemoRoom(props: Common) {
  const [solved, setSolved] = useState<number[]>([]);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [theme, setTheme] = useState<ThemeId>("parchment");
  const [view, setView] = useState<Role>("A");
  const solve = useCallback((id: number) => setSolved((s) => (s.includes(id) ? s : [...s, id])), []);
  const restart = () => { setSolved([]); setStartedAt(Date.now()); };
  return <RoomView {...props} demo={{ view, setView, restart }} code="DEMO" status="playing" role={view}
    solved={solved} solve={solve} startedAt={startedAt} theme={theme} setTheme={setTheme} />;
}

type ViewProps = Common & {
  code: string; status: RoomStatus; role: Role | null; solved: number[]; solve: (id: number) => void;
  startedAt: number | null; theme: ThemeId; setTheme: (t: ThemeId) => void;
  demo?: { view: Role; setView: (r: Role) => void; restart: () => void };
};

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function RoomView({ code, status, role, solved, solve, startedAt, theme, setTheme, demo, sound, soundToggle, onLeave }: ViewProps) {
  const complete = allSolved(solved);
  const now = useNow(startedAt !== null && !complete);
  const left = secondsLeft(startedAt, now);
  const timeUp = left === 0 && !complete;
  const urgent = isUrgent(left) && !complete;

  // sound effects, only when the player turned sound on
  const prev = useRef({ solved: solved.length, left, complete, timeUp });
  useEffect(() => {
    const p = prev.current;
    if (sound) {
      if (complete && !p.complete) sfx.complete();
      else if (solved.length > p.solved) sfx.correct();
      if (timeUp && !p.timeUp) sfx.timeUp();
      if (urgent && left !== p.left) sfx.tick();
    }
    prev.current = { solved: solved.length, left, complete, timeUp };
  }, [solved.length, left, complete, timeUp, urgent, sound]);

  const locked = status !== "playing" || timeUp || complete;
  const roles: Role[] = demo ? ["A", "B"] : role ? [role] : [];

  return (
    <div className="text-left">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{demo ? "Demo Mode" : "Room code"}</p>
          <p className="font-mono text-2xl tracking-[0.35em] text-gold" data-testid="room-code">{code}</p>
        </div>
        <div
          data-testid="timer"
          role="timer"
          aria-label={`Time left ${formatClock(left)}`}
          className={`rounded-full border px-5 py-2 font-mono text-2xl tabular-nums ${urgent ? "animate-urgent border-primary text-foreground" : timeUp ? "border-primary text-primary" : "border-border"}`}
        >{formatClock(left)}</div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {!demo && <StatusPill status={status} />}
          {!demo && role && <span className="rounded-full border border-border px-3 py-1">You hold half {role}</span>}
          {soundToggle}
          <button onClick={onLeave} className="text-muted-foreground underline-offset-4 hover:underline">Leave</button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Map theme:</span>
        {THEME_IDS.map((id) => (
          <button key={id} onClick={() => setTheme(id)} aria-pressed={theme === id}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 ${theme === id ? "border-primary bg-primary/20" : "border-border hover:border-primary/60"}`}>
            <span className="size-3 rounded-full border border-border" style={{ background: THEMES[id].paper }} />
            {THEMES[id].name}
          </button>
        ))}
        {demo && (
          <span className="ml-auto inline-flex items-center gap-2">
            <span className="text-muted-foreground">Show map of:</span>
            {(["A", "B"] as Role[]).map((r) => (
              <button key={r} onClick={() => demo.setView(r)} aria-pressed={demo.view === r}
                className={`rounded-full border px-3 py-1 ${demo.view === r ? "border-gold bg-gold/15" : "border-border"}`}>Player {r}</button>
            ))}
          </span>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border/50 bg-background/70">
          {role ? (
            <Suspense fallback={null}><GameScene role={role} solved={solved} complete={complete} themeId={theme} /></Suspense>
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">Finding the room…</div>
          )}
          {complete && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 text-center font-display text-2xl text-foreground">The thread was always there.</div>
          )}
          {timeUp && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background/80 backdrop-blur-sm">
              <p className="font-display text-3xl">Time's up</p>
              <p className="text-sm text-muted-foreground">The thread will find you another day.</p>
              {demo ? <button onClick={demo.restart} className="rounded-full bg-primary px-6 py-2.5 text-primary-foreground">Restart demo</button>
                : <button onClick={onLeave} className="rounded-full bg-primary px-6 py-2.5 text-primary-foreground">Back</button>}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {status === "waiting" && (
            <p className="rounded-lg border border-gold/40 bg-gold/10 p-3 text-sm">Waiting for your other half. Share the code <b className="font-mono">{code}</b>. The timer starts when they join.</p>
          )}
          {status === "partner-left" && (
            <p role="alert" className="rounded-lg border border-primary/60 bg-primary/15 p-3 text-sm">Your partner disconnected. They can rejoin with the same code — your progress is kept.</p>
          )}
          {roles.map((r) => (
            <div key={r}>
              <h4 className="font-display text-xl">{demo ? `Player ${r}'s clues` : "Your clues"}</h4>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                {PUZZLES.map((p) => <li key={p.id}><span className="text-gold">{p.id + 1}.</span> {p.clues[r]}</li>)}
              </ul>
            </div>
          ))}
          {role && PUZZLES.map((p) => (
            <PuzzleRow key={p.id} id={p.id} solved={solved.includes(p.id)} disabled={locked} waiting={status !== "playing"} onSolve={solve} sound={sound} />
          ))}
          {demo && complete && <button onClick={demo.restart} className="rounded-full border border-border px-5 py-2 text-sm">Restart demo</button>}
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: RoomStatus }) {
  const label = status === "playing" ? "Partner connected" : status === "waiting" ? "Waiting for partner" : status === "partner-left" ? "Partner disconnected" : "Connecting…";
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1">
      <span className={`size-2 rounded-full ${status === "playing" ? "bg-gold" : "bg-primary"}`} />{label}
    </span>
  );
}

function PuzzleRow({ id, solved, disabled, waiting, onSolve, sound }: { id: number; solved: boolean; disabled: boolean; waiting: boolean; onSolve: (id: number) => void; sound: boolean }) {
  const p = PUZZLES[id]!;
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (checkAnswer(id, value)) { onSolve(id); setWrong(false); }
    else { setWrong(true); if (sound) sfx.wrong(); }
  };
  return (
    <form onSubmit={submit} className={`rounded-lg border p-3 ${solved ? "border-gold/60 bg-gold/10" : "border-border/50 bg-background/40"}`}>
      <p className="text-sm font-medium">{id + 1}. {p.title} {solved && <span className="text-gold">✓ Solved</span>}</p>
      <p className="mt-1 text-xs text-muted-foreground">{p.question}</p>
      {!solved && (
        <div className="mt-2 flex gap-2">
          <input aria-label={`Answer for ${p.title}`} value={value} onChange={(e) => setValue(e.target.value)} disabled={disabled}
            className="min-w-0 flex-1 rounded-md border border-input bg-background/60 px-3 py-1.5 text-sm outline-hidden focus:border-primary disabled:opacity-50" />
          <button disabled={disabled || !value} className="shrink-0 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground disabled:opacity-50">Check</button>
        </div>
      )}
      {wrong && !solved && <p className="mt-1 text-xs text-gold">Not quite — compare clues with your partner.</p>}
      {waiting && !solved && <p className="mt-1 text-xs text-muted-foreground">Answers unlock when your partner is here.</p>}
    </form>
  );
}
