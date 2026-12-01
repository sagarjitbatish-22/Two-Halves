import { lazy, Suspense, useState, type FormEvent } from "react";
import { useRoom, type RoomStatus } from "@/hooks/useRoom";
import { PUZZLES, allSolved, checkAnswer, generateRoomCode, isValidCodeFormat, normalizeCode, CODE_LENGTH } from "@/lib/game/rules";

const GameScene = lazy(() => import("./GameScene"));

type Session = { code: string; mode: "create" | "join" };

export function PlayGame() {
  const [session, setSession] = useState<Session | null>(null);
  const [joinCode, setJoinCode] = useState("");
  const [formError, setFormError] = useState("");

  if (session) return <Room session={session} onLeave={() => setSession(null)} />;

  const join = (e: FormEvent) => {
    e.preventDefault();
    const code = normalizeCode(joinCode);
    if (!isValidCodeFormat(code)) { setFormError(`Room codes are ${CODE_LENGTH} letters and numbers.`); return; }
    setFormError("");
    setSession({ code, mode: "join" });
  };

  return (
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
            id="room-code"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={8}
            placeholder="ABC123"
            className="min-w-0 flex-1 rounded-full border border-input bg-background/60 px-4 py-3 font-mono tracking-[0.3em] uppercase outline-hidden focus:border-primary"
          />
          <button type="submit" className="shrink-0 rounded-full border border-primary px-5 py-3 font-medium hover:bg-primary">Join</button>
        </div>
        {formError && <p role="alert" className="mt-3 text-sm text-gold">{formError}</p>}
      </form>
    </div>
  );
}

const MESSAGES: Partial<Record<RoomStatus, { title: string; body: string }>> = {
  invalid: { title: "No room with that code", body: "Check the code with your partner — nobody is waiting in that room." },
  full: { title: "This room is full", body: "Two players are already holding the halves of this map." },
  "connection-lost": { title: "Connection lost", body: "We couldn't reach the room. Check your connection and try again." },
};

function Room({ session, onLeave }: { session: Session; onLeave: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const { status, role, solved, solve } = useRoom(session.code, session.mode, attempt);
  const complete = allSolved(solved);
  const msg = MESSAGES[status];

  if (msg) {
    return (
      <div className="py-6 text-center">
        <h3 className="font-display text-3xl">{msg.title}</h3>
        <p className="mt-3 text-muted-foreground">{msg.body}</p>
        <div className="mt-6 flex justify-center gap-3">
          {status === "connection-lost" && (
            <button onClick={() => setAttempt((a) => a + 1)} className="rounded-full bg-primary px-6 py-2.5 text-primary-foreground">Try again</button>
          )}
          <button onClick={onLeave} className="rounded-full border border-border px-6 py-2.5">Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="text-left">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Room code</p>
          <p className="font-mono text-2xl tracking-[0.35em] text-gold" data-testid="room-code">{session.code}</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <StatusPill status={status} />
          {role && <span className="rounded-full border border-border px-3 py-1">You hold half {role}</span>}
          <button onClick={onLeave} className="text-muted-foreground underline-offset-4 hover:underline">Leave</button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border/50 bg-background/70">
          {role ? (
            <Suspense fallback={null}><GameScene role={role} solved={solved} complete={complete} /></Suspense>
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">Finding the room…</div>
          )}
          {complete && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 text-center font-display text-2xl text-foreground">
              The thread was always there.
            </div>
          )}
        </div>

        <div className="space-y-4">
          {status === "waiting" && (
            <p className="rounded-lg border border-gold/40 bg-gold/10 p-3 text-sm">Waiting for your other half. Share the code <b className="font-mono">{session.code}</b>.</p>
          )}
          {status === "partner-left" && (
            <p role="alert" className="rounded-lg border border-primary/60 bg-primary/15 p-3 text-sm">Your partner disconnected. They can rejoin with the same code — your progress is kept.</p>
          )}
          {role && (
            <div>
              <h4 className="font-display text-xl">Your clues</h4>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                {PUZZLES.map((p) => <li key={p.id}><span className="text-gold">{p.id + 1}.</span> {p.clues[role]}</li>)}
              </ul>
            </div>
          )}
          {role && PUZZLES.map((p) => (
            <PuzzleRow key={p.id} id={p.id} solved={solved.includes(p.id)} disabled={status !== "playing"} onSolve={solve} />
          ))}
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

function PuzzleRow({ id, solved, disabled, onSolve }: { id: number; solved: boolean; disabled: boolean; onSolve: (id: number) => void }) {
  const p = PUZZLES[id]!;
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (checkAnswer(id, value)) { onSolve(id); setWrong(false); } else setWrong(true);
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
      {disabled && !solved && <p className="mt-1 text-xs text-muted-foreground">Answers unlock when your partner is here.</p>}
    </form>
  );
}
