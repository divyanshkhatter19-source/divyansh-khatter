# Divyansh Khatter's portfolio

Live: https://divyansh-khatter.vercel.app

My portfolio is one day in a pink-city palace in Jaipur. Scrolling moves a camera from sunrise to night, with a room for each section. You can pick up the 3D objects and throw them.

## What is inside

- The palace and the objects are built in code. There are no 3D model files.
- Particles that change shape from one object to the next, written in GLSL.
- Cloth curtain, dissolve and sky shaders.
- Spring physics for holding, throwing and spinning.
- A still version with the same text, for reduced motion or devices without WebGL 2.
- HTML rendered at build time, so the text is readable before the 3D loads.

On the live site, press **B** for live build numbers, or run `holi()` in the browser console.

## Built with

React, TypeScript, Vite, Three.js, React Three Fiber, GSAP, Lenis and GLSL. The typeface is Anek Latin.

## Run it

```bash
npm install
npm run dev
```

`npm run build` type-checks the project, builds it and writes the finished HTML to `dist`.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/content.ts` | The text on the site |
| `src/scene` | Camera path, palace, objects, particles and physics |
| `src/shaders` | GLSL |
| `src/sections` | The HTML sections |
| `scripts/prerender.mjs` | Writes the HTML at build time |

## License

Copyright 2026 Divyansh Khatter. The code is licensed under the [Apache License 2.0](LICENSE).

The license does not cover:

- My photo, `public/divyansh.webp`.
- The project screenshots in `public/work`.
- The Anek Latin typeface by Ek Type, which has its own license, the [SIL Open Font License](public/fonts/OFL.txt).
