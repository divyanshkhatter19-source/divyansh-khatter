import type { BufferGeometry } from 'three';
import { at } from './at';
import { buildBrackets, buildCookie, buildLedger, buildMarker, buildMolecule, buildStack } from './objects/geometry';
import {
  buildBay,
  buildCity,
  buildCourt,
  buildFacade,
  buildGate,
  buildLibrary,
  buildParapet,
  buildSundial,
  gates,
  shelveBooks,
} from './palace/courts';
import { COURTS } from './path';
import { pause } from './pause';

export const LIBRARY_LENGTH = 18;

/** Everything the scene is made of. No model files are downloaded, it is all generated here. */
export interface Kit {
  cookie: BufferGeometry;
  ledger: BufferGeometry;
  molecule: BufferGeometry;
  marker: BufferGeometry;
  brackets: BufferGeometry;
  stack: BufferGeometry;
  gates: BufferGeometry[];
  courts: BufferGeometry[];
  sundial: BufferGeometry;
  parapet: BufferGeometry;
  facade: ReturnType<typeof buildFacade>;
  bay: BufferGeometry;
  library: BufferGeometry;
  spines: ReturnType<typeof shelveBooks>;
  city: ReturnType<typeof buildCity>;
  rail: BufferGeometry;
}

/** Builds one piece per task, so the page still scrolls and answers taps while the palace goes up. */
export async function buildKit(onProgress: (done: number) => void): Promise<Kit> {
  const STEPS = 26;
  let finished = 0;
  const step = async <T>(make: () => T): Promise<T> => {
    const piece = make();
    onProgress(++finished / STEPS);
    await pause();
    return piece;
  };

  const gateParts: BufferGeometry[] = [];
  for (const paint of gates) gateParts.push(await step(() => buildGate(paint)));
  const courts: BufferGeometry[] = [];
  for (let i = 0; i < COURTS; i++) courts.push(await step(() => buildCourt(at(gates, i))));

  return {
    gates: gateParts,
    courts,
    cookie: await step(buildCookie),
    ledger: await step(buildLedger),
    molecule: await step(buildMolecule),
    marker: await step(buildMarker),
    brackets: await step(buildBrackets),
    stack: await step(buildStack),
    facade: await step(buildFacade),
    bay: await step(buildBay),
    sundial: await step(buildSundial),
    parapet: await step(() => buildParapet(40, '#ffb273', '#fff2e0')),
    library: await step(() => buildLibrary(LIBRARY_LENGTH)),
    spines: await step(() => shelveBooks(LIBRARY_LENGTH)),
    city: await step(buildCity),
    rail: await step(() => buildParapet(60, '#a56aa8', '#d7a6cf')),
  };
}
