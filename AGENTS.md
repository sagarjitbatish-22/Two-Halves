<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- 3D: one fixed R3F Canvas (src/components/scene/Scene.tsx), lazy-loaded after mount; why: keeps SSR free of WebGL.
- Scroll state flows GSAP ScrollTrigger -> plain `sceneState` object (src/lib/scene-state.ts) -> useFrame; why: no React re-renders per frame.
- Low-quality mode (fewer particles, no bloom, no Lenis when reduced motion) for mobile/coarse pointer and prefers-reduced-motion; DPR capped at 2.
- Play game: rules in src/lib/game/rules.ts (pure TS, tested in src/test/game-rules.test.ts); sync in src/hooks/useRoom.ts over one Realtime channel per room (presence = roster/roles, broadcast = solved puzzles), no DB tables; why: casual 2-player co-op needs no persistence.
- The game uses its own small Canvas inside the Play card (exception to the single-canvas rule); why: it is an interactive widget, not scroll scenery.
- Browser tests use reduced_motion="reduce" so Lenis doesn't fight Playwright scrolling.
- Game timer/themes live in rules.ts (ROUND_SECONDS, THEMES); online rooms sync startedAt (earliest wins) and theme over broadcast; Demo Mode is local-only state reusing RoomView; why: one UI for both modes.
- Sound is synthesized Web Audio (src/lib/game/sound.ts), off by default, only played after a user toggles it on.
