/** The cusped arch that frames the portrait and the still images. Units are fractions of the box. */
export const ARCH_CLIP_ID = 'cusped-arch';

const ARCH_PATH =
  'M0 1 L0 .44 C-.01 .37 .04 .33 .085 .33 C.065 .26 .12 .205 .19 .21 C.185 .14 .26 .095 .335 .115 C.36 .06 .44 .05 .5 0 C.56 .05 .64 .06 .665 .115 C.74 .095 .815 .14 .81 .21 C.88 .205 .935 .26 .915 .33 C.96 .33 1.01 .37 1 .44 L1 1 Z';

export const ArchDefs = () => (
  <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
    <clipPath id={ARCH_CLIP_ID} clipPathUnits="objectBoundingBox">
      <path d={ARCH_PATH} />
    </clipPath>
  </svg>
);
