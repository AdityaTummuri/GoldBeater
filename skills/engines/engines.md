# Free engines, one pick per job

Versions and licences are what npm listed on 29 December 2026. Licences marked * have conditions.

| Job | Pick | Licence | Also good | Watch for |
|---|---|---|---|---|
| Hover, fade, scroll effects | CSS | none needed | | Respect reduced motion |
| Interface motion in React or plain JS | motion 15.0.3 | MIT | animejs 5.1.0 (MIT), @react-spring/web 10.1.2 (MIT) | Old guides import `framer-motion` |
| Long timelines, text and SVG morphs | gsap 3.15.1 | Own no-charge licence* | animejs | Not open source; not allowed inside a no-code animation builder |
| Smooth scrolling | none | | lenis 1.3.32 (MIT) | Often unwanted; keep native scroll by default |
| 3D scenes | three 0.188.0 | MIT | @babylonjs/core 9.40.0 (Apache-2.0), playcanvas 2.25.0 (MIT) | The API changes often; pin the version |
| 3D in React | @react-three/fiber 9.8.2 | MIT | @react-three/drei 10.7.9 (MIT) | |
| Show one 3D model | @google/model-viewer 4.4.0 | Apache-2.0 | | |
| Small shader effects | goldbeater `art` | MIT | ogl 1.0.11 (Unlicense), @paper-design/shaders 0.0.84 (Apache-2.0) | |
| 2D physics | matter-js 0.20.0 | MIT | planck 1.5.1 (MIT) | Stable but rarely updated |
| 3D physics | @dimforge/rapier3d-compat 0.21.0 | Apache-2.0 | cannon-es 0.20.0 (MIT), jolt-physics 1.1.2 (MIT) | Call `init()` first |
| 2D games | phaser 4.3.0 | MIT | pixi.js 8.24.0 (MIT) for drawing only | |
| Charts | goldbeater `dashboard` | MIT | @observablehq/plot 0.6.19 (ISC), echarts 6.1.0 (Apache-2.0), uplot 1.6.32 (MIT) for very long series | |
| Maps | maplibre-gl 6.23.1 | BSD-3-Clause | | Tiles need their own provider |
| Icons | @phosphor-icons/core 2.1.1 | MIT | @tabler/icons 3.63.0 (MIT), lucide-static 1.96.0 (ISC) | Use icons as signs, not decoration |
| Accessible React parts | @radix-ui/react-dialog 1.3.8 and its family | MIT | shadcn 4.24.1 (MIT) | |
| Sound | howler 2.2.4 | MIT | tone 15.1.22 (MIT) for making music | Start only after a click |
| After Effects playback | lottie-web 5.13.0 | MIT | @rive-app/canvas 2.61.0 (MIT) | |
| Content sites | astro 7.5.4 | MIT | | |
| Visual builder inside your own app | @measured/puck 0.20.2 (React) | MIT | grapesjs 0.23.9 (BSD-3-Clause, any stack) | |
| Content editing on a site | tinacms 3.15.4 | Apache-2.0 | payload 3.97.0 (MIT) | |
| Typefaces | @fontsource packages | mostly OFL-1.1 | | Keep the font's licence file if you host it |

Avoid bundling: tldraw (own licence), @webstudio-is/sdk (AGPL-3.0), and any component pack whose licence forbids redistribution.
