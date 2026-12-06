export interface TechnicalSpecItem {
  label: string;
  value: string;
}

export interface CalloutAnchor {
  id: string;
  label: string;
  sublabel: string;
  /** Normalized coordinates relative to the 1280x720 machine canvas */
  targetX: number;
  targetY: number;
  labelX: number;
  labelY: number;
  align: 'left' | 'right';
}

export interface NarrativeSectionData {
  index: number;
  code: string;
  eyebrow: string;
  headlineParts: Array<{ text: string; weight: 'bold' | 'thin' }>;
  subtitle: string;
  body: string;
  processFocusLabel: string;
  specs: TechnicalSpecItem[];
  showCallouts?: boolean;
  showCtas?: boolean;
}

/**
 * Verified Lyoficon™ CSFVD storytelling content sourced strictly from
 * Pratik Enterprises product documentation.
 *
 * Internal pending specifications (not published on UI until datasheet confirmation):
 * - Feed / evaporation throughput rate
 * - Cryogenic freezing operating temperature
 * - Operating vacuum pressure range
 * - Atomization nozzle configuration
 * - Condenser capacity & defrost cycle duration
 * - Material of construction (MOC) & CIP/SIP details
 * - Physical footprint & utility requirements
 */
export const SECTION_CONTENT: readonly NarrativeSectionData[] = [
  {
    index: 1,
    code: '01 / 05',
    eyebrow: 'CONTINUOUS SPRAY FREEZE VACUUM DRYING',
    headlineParts: [
      { text: 'BEYOND', weight: 'bold' },
      { text: 'CONVENTIONAL', weight: 'thin' },
      { text: 'DRYING.', weight: 'bold' },
    ],
    subtitle: 'Introducing Lyoficon™ CSFVD.',
    body: 'A new approach to pharmaceutical drying technology for heat-sensitive materials—bridging spray atomization and lyophilization in a continuous vacuum architecture.',
    processFocusLabel: 'SYSTEM OVERVIEW · LYOFICON™ CSFVD',
    specs: [
      { label: 'TECHNOLOGY', value: 'Continuous Spray Freeze Vacuum Drying' },
      { label: 'TARGET PAYLOADS', value: 'Biologics, Peptides, Vaccines & APIs' },
      { label: 'THERMAL EXPOSURE', value: 'Eliminates elevated drying gas heat' },
    ],
  },
  {
    index: 2,
    code: '02 / 05',
    eyebrow: 'MODULAR SYSTEM DECONSTRUCTION',
    headlineParts: [
      { text: 'PRECISION', weight: 'bold' },
      { text: 'IN EVERY', weight: 'thin' },
      { text: 'LAYER.', weight: 'bold' },
    ],
    subtitle: 'An engineered system. Multiple integrated functions.',
    body: 'Explore the engineering architecture behind the Lyoficon™ CSFVD system as enclosure panels, structural framing, control interface, and internal process assemblies separate.',
    processFocusLabel: 'ARCHITECTURE · INTEGRATED SUBSYSTEMS',
    specs: [
      { label: 'ARCHITECTURE', value: 'Continuous Process Enclosure & Core' },
      { label: 'CORE SEQUENCE', value: 'Atomization · Cryo-Freeze · Sublimation' },
      { label: 'MAINTAINABILITY', value: 'Engineered for pharmaceutical cleanrooms' },
    ],
    showCallouts: true,
  },
  {
    index: 3,
    code: '03 / 05',
    eyebrow: 'STAGE 01 & 02 · ATOMIZATION & CRYO-FREEZE',
    headlineParts: [
      { text: 'FROM SPRAY', weight: 'bold' },
      { text: 'TO FROZEN', weight: 'thin' },
      { text: 'PARTICLES.', weight: 'bold' },
    ],
    subtitle: 'Explore the core of spray freeze processing.',
    body: 'Liquid formulations are atomized into controlled micro-droplets and rapidly solidified in a cryogenic freezing zone—preserving molecular structure and biological activity.',
    processFocusLabel: 'CORE PROCESS · DROPLET SOLIDIFICATION',
    specs: [
      { label: 'STAGE 01', value: 'Precision Spray Atomization' },
      { label: 'STAGE 02', value: 'Rapid Cryogenic Freezing Zone' },
      { label: 'STABILITY', value: 'Preserves structure & bioactivity' },
    ],
    showCallouts: true,
  },
  {
    index: 4,
    code: '04 / 05',
    eyebrow: 'STAGE 03 & 04 · SUBLIMATION & RECOVERY',
    headlineParts: [
      { text: 'ENGINEERED', weight: 'bold' },
      { text: 'FOR GENTLE', weight: 'thin' },
      { text: 'DRYING.', weight: 'bold' },
    ],
    subtitle: 'Vacuum sublimation for heat-sensitive materials.',
    body: 'Frozen droplets undergo continuous vacuum sublimation—transitioning ice directly to vapor without liquid-phase collapse—yielding uniform, porous spheres without post-lyo milling.',
    processFocusLabel: 'TRANSFORMATION · VACUUM SUBLIMATION',
    specs: [
      { label: 'STAGE 03', value: 'Direct Ice-to-Vapor Sublimation' },
      { label: 'STAGE 04', value: 'Free-Flowing Porous Spheres' },
      { label: 'DISSOLUTION', value: 'Rapid reconstitution, no cake milling' },
    ],
  },
  {
    index: 5,
    code: '05 / 05',
    eyebrow: 'CONTINUOUS PHARMACEUTICAL PARTICLE ENGINEERING',
    headlineParts: [
      { text: 'A NEW DIMENSION', weight: 'bold' },
      { text: 'IN PHARMA', weight: 'thin' },
      { text: 'PROCESSING.', weight: 'bold' },
    ],
    subtitle: 'Lyoficon™ CSFVD by Pratik Enterprises.',
    body: 'Advanced continuous drying engineering designed to overcome batch lyophilization bottlenecks while protecting delicate biologics, vaccines, peptides, and thermolabile APIs.',
    processFocusLabel: 'FINAL COMPOSITION · LYOFICON™ SYSTEM',
    specs: [
      { label: 'MANUFACTURER', value: 'Pratik Enterprises · Mumbai, India' },
      { label: 'TRIAL SUPPORT', value: 'Dedicated Mumbai Lab & Pilot Facility' },
      { label: 'FORM FACTOR', value: 'Integrated Continuous CSFVD Platform' },
    ],
    showCtas: true,
  },
];

/**
 * Restrained architectural leader-line callouts aligned to the exploded state (frames 0001..0050).
 * Labels reference verified functional zones and directly observable assemblies.
 */
export const EXPLODED_CALLOUTS: readonly CalloutAnchor[] = [
  {
    id: 'process-manifold',
    label: 'PROCESS MANIFOLD',
    sublabel: 'Atomization & Vacuum Loop',
    targetX: 0.175,
    targetY: 0.42,
    labelX: 0.03,
    labelY: 0.13,
    align: 'left',
  },
  {
    id: 'chamber-core',
    label: 'CENTRAL CHASSIS',
    sublabel: 'Freezing & Sublimation Core',
    targetX: 0.445,
    targetY: 0.36,
    labelX: 0.27,
    labelY: 0.04,
    align: 'left',
  },
  {
    id: 'control-column',
    label: 'CONTROL INTERFACE',
    sublabel: 'Process Monitoring Column',
    targetX: 0.725,
    targetY: 0.42,
    labelX: 0.80,
    labelY: 0.13,
    align: 'right',
  },
];
