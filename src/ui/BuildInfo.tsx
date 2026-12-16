import { useEffect, useState } from 'react';
import { renderStats, stage } from '../state/stage';

const REFRESH_MS = 500;

const jsDownloaded = () => {
  const scripts = performance
    .getEntriesByType('resource')
    .filter((e): e is PerformanceResourceTiming => e instanceof PerformanceResourceTiming && /\.js(\?|$)/.test(e.name));
  return scripts.reduce((sum, e) => sum + e.encodedBodySize, 0);
};

const read = () => ({ ...renderStats, js: jsDownloaded(), mode: stage.get().mode });

/** Live numbers from the running page. Nothing here is typed in by hand except the stack. */
export function BuildInfo({ onClose }: { onClose: () => void }) {
  const [now, setNow] = useState(read);

  useEffect(() => {
    const id = setInterval(() => setNow(read()), REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  const live = now.mode === 'live';
  const rows: [string, string][] = [
    ['Frames per second', live ? now.fps.toFixed(0) : 'Still pictures'],
    ['Draw calls', live ? String(now.drawCalls) : '0'],
    ['Triangles', live ? now.triangles.toLocaleString('en-IN') : '0'],
    ['Pigment grains', live ? now.particles.toLocaleString('en-IN') : '0'],
    ['Pixel ratio', live ? now.dpr.toFixed(2) : '1'],
    ['Quality', live ? now.tier : 'Still'],
    ['JavaScript, compressed', `${(now.js / 1024).toFixed(0)} KB`],
  ];

  return (
    <aside className="build" aria-label="Build info">
      <div className="build__bar">
        <h2>Build info</h2>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>React, TypeScript, Vite, three.js, React Three Fiber, GSAP, Lenis. Custom springs and shaders.</p>
    </aside>
  );
}
