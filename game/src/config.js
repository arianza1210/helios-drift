// Constants for HELIOS DRIFT: the palette, the screen layout, and the body table that the whole
// star map is built from. Everything the map draws is read from LAYOUT and BODIES, so the panels,
// the route graph and the minimap never disagree about where a body sits.

export const VIEW = { width: 1280, height: 720 };

export const PALETTE = {
  bg: '#071426',
  bgDeep: '#040d19',
  panel: '#0d1f33',
  panelEdge: '#20456a',
  cyan: '#6fe3d0',
  amber: '#f2b544',
  red: '#e2574c',
  text: '#dbe7f2',
  dim: '#8aa2b8',
  faint: '#2c5474',
  route: '#1d4463',
  trail: '#6fe3d0',
};

// System fonts only, as the bounty asks: no webfont is ever loaded.
export const FONT = {
  mono: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
  serif: 'Georgia, "Times New Roman", serif',
  ui: 'system-ui, "Segoe UI", Roboto, sans-serif',
};

// One panel per job. The map is the middle column; the log and the minimap share the right side.
// Every panel ends above y=576 so the cover keeps its bottom fifth clean.
export const LAYOUT = {
  topBar: { x: 20, y: 14, w: 1240, h: 66 },
  resources: { x: 20, y: 88, w: 248, h: 486 },
  map: { x: 286, y: 88, w: 686, h: 486 },
  log: { x: 986, y: 88, w: 278, h: 486 },
  minimap: { x: 812, y: 98, w: 152, h: 100 },
  footer: { x: 20, y: 592, w: 1240, h: 104 },
};

// Eight bodies, their resting place on the map (0..1 in the map rect) and which side of the dot
// the name hangs on. `au` is the distance from Halcyon, `fuel` the cost of the leg that reaches it.
export const BODIES = [
  { id: 'halcyon', name: 'Halcyon', kind: 'home star', au: 0.0, fuel: 0, value: 0, color: '#ffd98a', radius: 12, label: 'below', pos: { x: 0.10, y: 0.30 } },
  { id: 'kryo9', name: 'Kryo-9', kind: 'ice world', au: 0.8, fuel: 9, value: 620, color: '#8fd3ff', radius: 7, label: 'above', pos: { x: 0.24, y: 0.12 } },
  { id: 'vesta', name: 'Vesta Gate', kind: 'jump gate', au: 1.1, fuel: 12, value: 0, color: '#f2b544', radius: 6, label: 'above', pos: { x: 0.46, y: 0.30 } },
  { id: 'aurelia', name: 'Aurelia', kind: 'gaia world', au: 1.4, fuel: 16, value: 4800, color: '#6fe3d0', radius: 10, label: 'right', pos: { x: 0.84, y: 0.44 } },
  { id: 'thalos', name: 'Thalos', kind: 'gas giant', au: 1.9, fuel: 21, value: 2600, color: '#e0a06a', radius: 13, label: 'below', pos: { x: 0.16, y: 0.76 } },
  { id: 'nacre', name: 'Nacre', kind: 'ice moon', au: 2.3, fuel: 25, value: 1150, color: '#cfd9ea', radius: 6, label: 'below', pos: { x: 0.31, y: 0.74 } },
  { id: 'ember', name: 'Ember Reef', kind: 'asteroid reef', au: 2.8, fuel: 31, value: 3900, color: '#e2574c', radius: 8, label: 'below', pos: { x: 0.62, y: 0.88 } },
  { id: 'drift', name: 'Drift', kind: 'derelict', au: 3.6, fuel: 40, value: 7400, color: '#b48cf0', radius: 7, label: 'above', pos: { x: 0.95, y: 0.86 } },
];

// The route graph: one line per jump lane, with the leg length the fuel cost is read from.
export const LANES = [
  { a: 'halcyon', b: 'kryo9', au: 0.8 },
  { a: 'kryo9', b: 'vesta', au: 0.4 },
  { a: 'vesta', b: 'aurelia', au: 0.5 },
  { a: 'vesta', b: 'nacre', au: 0.6 },
  { a: 'nacre', b: 'thalos', au: 0.9 },
  { a: 'nacre', b: 'ember', au: 0.8 },
  { a: 'ember', b: 'drift', au: 0.7 },
  { a: 'vesta', b: 'drift', au: 1.4 },
];

// The ship, its trail so far, and the body the pointer is resting on.
export const SHIP = { from: 'kryo9', to: 'vesta', along: 0.62 };
export const TRAVELED = [['halcyon', 'kryo9'], ['kryo9', 'vesta']];

export const START_STATE = {
  fuel: { value: 62, max: 100 },
  o2: { value: 74, max: 100 },
  cells: { value: 5, max: 8 },
  credits: 1240,
  clock: 'T+06:42',
  date: '04 DEC 2026',
  sector: 'KEPLER-442',
  selected: 'aurelia',
  charted: ['halcyon', 'kryo9', 'vesta', 'nacre'],
};

// Six log lines. The time, the body and the words are fixed so ?shot=map is the same frame every run.
export const LOG = [
  { time: 'T+06:42', body: 'Aurelia', text: 'gaia world, 4,800 cr potential' },
  { time: 'T+05:58', body: 'Vesta Gate', text: 'gate spin-up, lane cleared' },
  { time: 'T+04:31', body: 'Kryo-9', text: 'ice core drilled, +180 cr' },
  { time: 'T+03:07', body: 'Thalos', text: 'storm belt sampled, 2 cells' },
  { time: 'T+01:52', body: 'Nacre', text: 'moon relay raised, signal 4/5' },
  { time: 'T+00:00', body: 'Halcyon', text: 'Kestrel departed the yard' },
];

export const STAR_COUNT = 260;
export const NEBULAE = [
  { x: 0.72, y: 0.22, r: 210, color: 'rgba(111, 227, 208, 0.13)' },
  { x: 0.20, y: 0.74, r: 220, color: 'rgba(242, 181, 68, 0.09)' },
  { x: 0.44, y: 0.46, r: 170, color: 'rgba(96, 132, 220, 0.10)' },
  { x: 0.88, y: 0.62, r: 130, color: 'rgba(180, 140, 240, 0.08)' },
];
