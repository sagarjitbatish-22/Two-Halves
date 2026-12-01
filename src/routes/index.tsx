import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { sceneState } from "@/lib/scene-state";
import { PlayGame } from "@/components/play/PlayGame";

const Scene = lazy(() => import("@/components/scene/Scene"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Two Halves — CyberDuo" },
      { name: "description", content: "Some strangers were always meant to meet. A red string of fate experience by CyberDuo." },
      { property: "og:title", content: "Two Halves — CyberDuo" },
      { property: "og:description", content: "Some strangers were always meant to meet. A red string of fate experience by CyberDuo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const STEPS = [
  { n: "01", t: "Draw your half", d: "Sketch the places that shaped you on your half of the map." },
  { n: "02", t: "Find the thread", d: "We trace the crimson line between your path and another." },
  { n: "03", t: "Meet in the middle", d: "Two halves snap together into one shared map." },
];

function Index() {
  const [mounted, setMounted] = useState(false);
  const [low, setLow] = useState(true);
  const [step, setStep] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
    setLow(reduced || mobile);

    let cleanup = () => {};
    (async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"), import("gsap/ScrollTrigger"), import("lenis"),
      ]);
      gsap.registerPlugin(ScrollTrigger);
      let lenis: InstanceType<typeof Lenis> | null = null;
      const tick = (t: number) => lenis?.raf(t * 1000);
      if (!reduced) {
        lenis = new Lenis({ anchors: true, lerp: 0.09 });
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
      }
      const set = (key: keyof typeof sceneState) => (self: { progress: number }) => { sceneState[key] = self.progress; };
      const triggers = [
        ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => {
          sceneState.progress = s.progress;
          if (barRef.current) barRef.current.style.transform = `scaleX(${s.progress})`;
        } }),
        ScrollTrigger.create({ trigger: "#legend", start: "top bottom", end: "bottom bottom", onUpdate: set("legend") }),
        ScrollTrigger.create({ trigger: "#how", start: "top bottom", end: "top top", onUpdate: set("howEnter") }),
        ScrollTrigger.create({ trigger: "#how", start: "top top", end: "bottom bottom", onUpdate: (s) => {
          sceneState.how = s.progress;
          setStep(Math.min(3, Math.floor(s.progress * 4)));
        } }),
        ScrollTrigger.create({ trigger: "#team", start: "top bottom", end: "top top", onUpdate: set("teamEnter") }),
        ScrollTrigger.create({ trigger: "#team", start: "top top", end: "bottom bottom", onUpdate: set("team") }),
      ];
      const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]").map((el) =>
        gsap.fromTo(el, { opacity: 0, y: reduced ? 0 : 40 }, {
          opacity: 1, y: 0, duration: reduced ? 0.3 : 1, ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play none none reverse" },
        }),
      );
      const onMove = (e: PointerEvent) => {
        sceneState.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
        sceneState.mouseY = -((e.clientY / window.innerHeight) * 2 - 1);
      };
      if (!reduced) window.addEventListener("pointermove", onMove);
      cleanup = () => {
        triggers.forEach((t) => t.kill());
        reveals.forEach((r) => { r.scrollTrigger?.kill(); r.kill(); });
        window.removeEventListener("pointermove", onMove);
        gsap.ticker.remove(tick);
        lenis?.destroy();
      };
    })();
    return () => cleanup();
  }, []);

  return (
    <div className="relative bg-background text-foreground">
      {mounted && <Suspense fallback={null}><Scene low={low} /></Suspense>}

      <div className="fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent">
        <div ref={barRef} className="h-full origin-left scale-x-0 bg-gradient-thread" />
      </div>

      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/40 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <a href="#hero" className="font-display text-xl tracking-wide">Two <span className="text-primary">Halves</span></a>
          <div className="hidden gap-8 text-sm text-muted-foreground md:flex">
            <a href="#legend" className="transition-colors hover:text-foreground">Legend</a>
            <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#play" className="transition-colors hover:text-foreground">Play</a>
            <a href="#team" className="transition-colors hover:text-foreground">Team</a>
          </div>
          <a href="#play" className="rounded-full border border-primary/60 px-4 py-1.5 text-sm text-foreground transition-colors hover:bg-primary">Start a Map</a>
        </nav>
      </header>

      <main className="relative z-10">
        <section id="hero" className="flex min-h-[calc(100svh-64px)] items-center px-5">
          <div className="mx-auto w-full max-w-6xl">
            <p data-reveal className="mb-6 text-xs uppercase tracking-[0.35em] text-gold">The red string of fate</p>
            <h1 data-reveal className="max-w-3xl font-display text-5xl leading-[1.05] sm:text-6xl md:text-7xl">
              Some strangers were always <em className="text-primary">meant</em> to meet.
            </h1>
            <div data-reveal className="mt-10">
              <a href="#play" className="inline-flex items-center gap-3 rounded-full bg-primary px-7 py-3.5 font-medium text-primary-foreground shadow-glow transition-transform hover:scale-[1.03]">
                Start a Map <span aria-hidden>→</span>
              </a>
            </div>
          </div>
        </section>

        <section id="legend" className="relative h-[260vh] px-5">
          <div className="sticky top-0 flex h-svh items-center">
            <div className="mx-auto w-full max-w-6xl">
              <div className="max-w-md md:ml-auto">
                <p data-reveal className="mb-4 text-xs uppercase tracking-[0.35em] text-gold">The legend</p>
                <h2 data-reveal className="font-display text-4xl md:text-5xl">An invisible thread, tied at birth.</h2>
                <p data-reveal className="mt-6 leading-relaxed text-muted-foreground">
                  An old East Asian tale says the gods tie a red cord around the fingers of those destined to meet.
                  It may stretch or tangle across cities and years — but it never breaks.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="relative h-[320vh] px-5">
          <div className="sticky top-0 flex h-svh flex-col justify-between py-24">
            <div className="mx-auto w-full max-w-6xl text-center">
              <p data-reveal className="mb-3 text-xs uppercase tracking-[0.35em] text-gold">How it works</p>
              <h2 data-reveal className="font-display text-4xl md:text-5xl">{step >= 3 ? "Two halves, one map." : "Two halves of one map."}</h2>
            </div>
            <ol className="mx-auto grid w-full max-w-5xl gap-3 sm:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.n} className={`rounded-xl border p-5 backdrop-blur-md transition-all duration-500 ${step > i ? "border-primary/70 bg-card/70" : "border-border/40 bg-card/30 opacity-60"}`}>
                  <span className="font-display text-gold">{s.n}</span>
                  <h3 className="mt-1 font-display text-xl">{s.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="play" className="flex min-h-svh items-center px-5 py-24">
          <div className="mx-auto w-full max-w-6xl rounded-2xl border border-border/50 bg-card/70 p-6 text-center backdrop-blur-md md:p-10">
            <p data-reveal className="mb-3 text-xs uppercase tracking-[0.35em] text-gold">Play</p>
            <h2 data-reveal className="font-display text-4xl md:text-5xl">Two halves of one treasure map.</h2>
            <p data-reveal className="mx-auto mt-4 max-w-xl text-muted-foreground">Each of you sees only your half and your own clues. Talk it through, solve three puzzles together, and watch the halves meet.</p>
            <div className="mt-10">{mounted && <PlayGame />}</div>
          </div>
        </section>

        <section id="team" className="relative h-[220vh] px-5">
          <div className="sticky top-0 flex h-svh flex-col justify-between py-24">
            <div className="text-center">
              <p data-reveal className="mb-3 text-xs uppercase tracking-[0.35em] text-gold">About the team</p>
              <h2 data-reveal className="font-display text-4xl md:text-5xl">Two halves of CyberDuo.</h2>
            </div>
            <div className="mx-auto flex w-full max-w-4xl justify-between text-sm text-muted-foreground">
              <span>Sagarjit Singh Batish</span>
              <span>Himesh Kumar Sehgal</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border/40 bg-background/70 px-5 py-10 text-center backdrop-blur-md">
        <p className="font-display text-lg">Built by <span className="text-primary">CyberDuo</span></p>
      </footer>
    </div>
  );
}
