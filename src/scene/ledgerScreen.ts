import { CanvasTexture, SRGBColorSpace } from 'three';

const SRC = '/work/creatorops-panel.webp';
const WIDTH = 1024;
const HEIGHT = 770;

/** The longest the scene waits for the screenshot before it appears without it. */
const PATIENCE_MS = 2500;

let shared: CanvasTexture | null = null;
let painted: Promise<void> = Promise.resolve();

/**
 * The picture on the ledger. It starts as a blank screen and the screenshot is painted on when it
 * arrives, so a slow or failed download never holds up the scene.
 */
export function ledgerScreen(): CanvasTexture {
  if (shared) return shared;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const c = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  shared = texture;
  if (!c) return texture;

  c.fillStyle = '#f2f4f3';
  c.fillRect(0, 0, WIDTH, HEIGHT);
  const picture = new Image();
  painted = new Promise((done) => {
    picture.onload = () => {
      c.drawImage(picture, 0, 0, WIDTH, HEIGHT);
      texture.needsUpdate = true;
      done();
    };
    picture.onerror = () => done();
  });
  picture.src = SRC;
  return texture;
}

/**
 * Starts the download and settles once the screenshot is on the ledger, so the scene never opens on
 * a blank screen. A slow connection still gets the scene, after PATIENCE_MS.
 */
export function ledgerPainted(): Promise<void> {
  ledgerScreen();
  return Promise.race([painted, new Promise<void>((done) => setTimeout(done, PATIENCE_MS))]);
}
