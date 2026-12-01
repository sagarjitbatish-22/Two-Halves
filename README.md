# Cyberduo

Build a cinematic 3D landing page called "Two Halves" for team CyberDuo (Sagarjit Singh Batish and Himesh Kumar Sehgal), themed on the red string of fate legend.

Tech: React, Tailwind, @react-three/fiber, @react-three/drei, GSAP ScrollTrigger, Lenis smooth scrolling. Use a single fixed full-screen <Canvas> behind the page content, with the camera moving along a path as the user scrolls (scroll-driven camera, using drei ScrollControls or GSAP).

Palette: crimson #C8102E, deep wine #5A0A1A, off-white #FAF7F5, near-black #120508, gold #E8B86D. Playfair Display for headings, Inter for body.

3D scenes by section:
1. Hero: a glowing red thread (TubeGeometry along a CatmullRomCurve3) floating through a dark space with drifting gold particles. Mouse movement slightly tilts the camera (parallax). Headline: "Some strangers were always meant to meet." CTA: "Start a Map".
2. The Legend: as the user scrolls, the camera follows the red thread through space and the thread draws itself (animate the tube's drawRange).
3. How It Works: two floating 3D map halves (textured planes with a slight tilt and float animation). On each scroll step they move closer, and at step 3 they snap together with a glow.
4. Play: placeholder section.
5. About the Team: two 3D cards (Sagarjit left, Himesh right) that rotate slightly toward each other and are joined by the red thread as the user scrolls.
6. Footer: "Built by CyberDuo".

Also: scroll progress bar, sticky blurred navbar, fade-up text reveals over the canvas, bloom/glow post-processing (keep it subtle), lazy loading, and a lower-quality fallback (fewer particles, no post-processing) on mobile and when prefers-reduced-motion is set. Cap the device pixel ratio at 2. Fully responsive.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://two-halves-lemon.vercel.app

**Lovable preview**: https://cyberduo.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/9eae2093-83c7-45d8-8ee3-4c188c30acb2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
## Team Members
1. Sagarjit Singh Batish
2. Himesh Kumar Sehgal
