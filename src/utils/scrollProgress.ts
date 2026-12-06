export interface SectionTimelineMeta {
  index: number;
  code: string;
  label: string;
  start: number;
  end: number;
}

export interface ScrollMappingResult {
  progress: number;
  frameFloat: number;
  frameIndex: number;
  sectionIndex: number;
  sectionCode: string;
  sectionLabel: string;
  phaseLabel: string;
}

export const TOTAL_FRAMES = 190;
export const START_FRAME = 190;
export const EXPLODED_FRAME = 1;

export const NARRATIVE_SECTIONS: readonly SectionTimelineMeta[] = [
  { index: 1, code: '01 / 05', label: 'THE INTRODUCTION', start: 0.0, end: 0.14 },
  { index: 2, code: '02 / 05', label: 'THE ARCHITECTURE', start: 0.14, end: 0.38 },
  { index: 3, code: '03 / 05', label: 'THE CORE PROCESS', start: 0.38, end: 0.56 },
  { index: 4, code: '04 / 05', label: 'THE TRANSFORMATION', start: 0.56, end: 0.82 },
  { index: 5, code: '05 / 05', label: 'THE FINAL REVEAL', start: 0.82, end: 1.0 },
] as const;

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function easeInQuad(t: number): number {
  const x = clamp01(t);
  return x * x;
}

function easeOutQuad(t: number): number {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x);
}

function easeInOutSine(t: number): number {
  const x = clamp01(t);
  return 0.5 * (1 - Math.cos(Math.PI * x));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Computes normalized scroll progress [0..1] for a sticky scroll track element.
 */
export function getElementScrollProgress(trackElement: HTMLElement): number {
  const rect = trackElement.getBoundingClientRect();
  const scrollableDistance = trackElement.offsetHeight - window.innerHeight;
  if (scrollableDistance <= 0) {
    return 0;
  }
  return clamp01(-rect.top / scrollableDistance);
}

/**
 * Maps normalized scroll progress [0..1] into the continuous 190 -> 1 -> 190 frame curve.
 */
export function mapScrollProgressToSequence(rawProgress: number): ScrollMappingResult {
  const p = clamp01(rawProgress);

  let frameFloat = START_FRAME;
  let phaseLabel = 'ASSEMBLED HOLD';

  if (p < 0.08) {
    frameFloat = 190;
    phaseLabel = 'ASSEMBLED HOLD';
  } else if (p < 0.14) {
    const localT = (p - 0.08) / (0.14 - 0.08);
    frameFloat = lerp(190, 180, easeInQuad(localT));
    phaseLabel = 'DISASSEMBLY INITIATING';
  } else if (p < 0.38) {
    const localT = (p - 0.14) / (0.38 - 0.14);
    frameFloat = lerp(180, 1, easeInOutSine(localT));
    phaseLabel = 'PROGRESSIVE DISASSEMBLY';
  } else if (p < 0.56) {
    frameFloat = 1;
    phaseLabel = 'EXPLODED ARCHITECTURE HOLD';
  } else if (p < 0.82) {
    const localT = (p - 0.56) / (0.82 - 0.56);
    frameFloat = lerp(1, 178, easeInOutSine(localT));
    phaseLabel = 'PROGRESSIVE REASSEMBLY';
  } else if (p < 0.9) {
    const localT = (p - 0.82) / (0.9 - 0.82);
    frameFloat = lerp(178, 190, easeOutQuad(localT));
    phaseLabel = 'FINAL CONVERGENCE';
  } else {
    frameFloat = 190;
    phaseLabel = 'FINAL ASSEMBLED REVEAL';
  }

  const frameIndex = Math.min(TOTAL_FRAMES, Math.max(1, Math.round(frameFloat)));

  let activeSection = NARRATIVE_SECTIONS[0];
  for (const section of NARRATIVE_SECTIONS) {
    if (p >= section.start && (p < section.end || section.index === NARRATIVE_SECTIONS.length)) {
      activeSection = section;
      break;
    }
  }

  return {
    progress: p,
    frameFloat,
    frameIndex,
    sectionIndex: activeSection.index,
    sectionCode: activeSection.code,
    sectionLabel: activeSection.label,
    phaseLabel,
  };
}
