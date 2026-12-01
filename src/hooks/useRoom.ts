import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { mergeStart, roleForJoiner, type Role, type ThemeId } from "@/lib/game/rules";

export type RoomStatus =
  | "connecting" | "waiting" | "playing" | "partner-left"
  | "invalid" | "full" | "connection-lost";

type Meta = { role: Role; joinedAt: number };

/** One realtime channel per room: presence = roster, broadcast = solved puzzles. */
export function useRoom(code: string, mode: "create" | "join", attempt: number) {
  const [status, setStatus] = useState<RoomStatus>("connecting");
  const [role, setRole] = useState<Role | null>(null);
  const [solved, setSolved] = useState<number[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const solvedRef = useRef<number[]>([]);
  solvedRef.current = solved;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const startRef = useRef<number | null>(null);
  startRef.current = startedAt;
  const [theme, setThemeState] = useState<ThemeId>("parchment");
  const themeRef = useRef<ThemeId>("parchment");
  themeRef.current = theme;

  useEffect(() => {
    const me = crypto.randomUUID();
    let myRole: Role | null = null;
    let hadPartner = false;
    let partnerHere = false;
    let decided = false;
    let alive = true;
    setStatus("connecting"); setRole(null);

    const channel = supabase.channel(`two-halves:${code}`, {
      config: { broadcast: { self: false }, presence: { key: me } },
    });
    const others = () =>
      Object.entries(channel.presenceState<Meta>())
        .filter(([k]) => k !== me)
        .map(([, metas]) => metas[0])
        .filter((m): m is Meta & { presence_ref: string } => !!m);

    const take = async (r: Role) => {
      myRole = r; setRole(r);
      await channel.track({ role: r, joinedAt: Date.now() } satisfies Meta);
    };

    const onSync = () => {
      if (!alive) return;
      const list = others();
      if (!decided) return;
      if (!myRole) return;
      // a third tab slipped in: the newest one leaves
      const mine = channel.presenceState<Meta>()[me]?.[0];
      if (list.length >= 2 && mine && list.every((o) => o.joinedAt < mine.joinedAt)) {
        setStatus("full"); supabase.removeChannel(channel); return;
      }
      if (list.length >= 1) {
        if (!partnerHere) {
          // partner (re)joined: share progress so both halves agree
          const start = startRef.current ?? Date.now();
          startRef.current = start; setStartedAt(start);
          channel.send({ type: "broadcast", event: "state", payload: { solved: solvedRef.current, startedAt: start, theme: themeRef.current } });
        }
        partnerHere = true; hadPartner = true; setStatus("playing");
      } else { partnerHere = false; setStatus(hadPartner ? "partner-left" : "waiting"); }
    };

    channel
      .on("presence", { event: "sync" }, onSync)
      .on("broadcast", { event: "solve" }, ({ payload }) => {
        const id = (payload as { id: number }).id;
        setSolved((s) => (s.includes(id) ? s : [...s, id]));
      })
      .on("broadcast", { event: "theme" }, ({ payload }) => setThemeState((payload as { theme: ThemeId }).theme))
      .on("broadcast", { event: "state" }, ({ payload }) => {
        const p = payload as { solved?: number[]; startedAt?: number; theme?: ThemeId };
        const incoming = p.solved ?? [];
        setSolved((s) => Array.from(new Set([...s, ...incoming])));
        if (p.startedAt) setStartedAt((cur) => mergeStart(cur, p.startedAt ?? null));
        // only the host's theme is authoritative on (re)join
        if (p.theme && myRole === "B") setThemeState(p.theme);
      })
      .subscribe((st) => {
        if (!alive) return;
        if (st === "SUBSCRIBED") {
          if (decided) return;
          if (mode === "create") { decided = true; void take("A").then(onSync); return; }
          // give presence a moment to deliver who is already here
          setTimeout(() => {
            if (!alive || decided) return;
            decided = true;
            const res = roleForJoiner(others().map((o) => o.role));
            if (!res.ok) { setStatus(res.reason); supabase.removeChannel(channel); return; }
            void take(res.role).then(onSync);
          }, 2000);
        } else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT" || (st === "CLOSED" && myRole)) {
          setStatus((cur) => (cur === "full" || cur === "invalid" ? cur : "connection-lost"));
        }
      });
    channelRef.current = channel;
    return () => { alive = false; channelRef.current = null; supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, mode, attempt]);

  const solve = useCallback((id: number) => {
    setSolved((s) => (s.includes(id) ? s : [...s, id]));
    channelRef.current?.send({ type: "broadcast", event: "solve", payload: { id } });
  }, []);

  const setTheme = useCallback((t: ThemeId) => {
    setThemeState(t);
    channelRef.current?.send({ type: "broadcast", event: "theme", payload: { theme: t } });
  }, []);

  return { status, role, solved, solve, startedAt, theme, setTheme };
}
