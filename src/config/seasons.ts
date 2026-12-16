export type SeasonId = 'autumn' | 'winter' | 'spring' | 'summer' | 'rain';
export type Weather = 'leaves' | 'snow' | 'petals' | 'pollen' | 'rain';
export type Ramp = [string, string, string];

export interface SeasonDef {
  id: SeasonId;
  label: string;
  tagline: string;
  /** DOM theme (HUD, season dock, gesture panel). */
  ui: { ink: string; glass: string; border: string; accent: string; accent2: string; text: string; wash: [string, string] };
  /** Page backdrop behind the diorama: centre, mid, edge. */
  backdrop: [string, string, string];
  /** Window sky, top to horizon. */
  sky: [string, string, string, string];
  sun: { color: string; opacity: number; size: number };
  ground: { base: string; specks: string[]; density: number };
  hills: [string, string, string];
  trees: { show: boolean; ramps: [Ramp, Ramp, Ramp] };
  weather: Weather;
  clouds: { color: string; opacity: number; count: number };
  light: {
    hemiSky: string; hemiGround: string; hemi: number;
    ambient: string; ambientI: number;
    fill: string; fillI: number;
    sun: string; sunI: number;
    lamp: string; lampI: number;
    glow: number; // warm interior glow light
    exposure: number;
    bloom: number;
    shafts: number; // sunbeam strength multiplier
  };
  interior: { wall: string; curtain: string; fairy: boolean };
}

export const SEASONS: Record<SeasonId, SeasonDef> = {
  autumn: {
    id: 'autumn',
    label: 'Autumn',
    tagline: 'golden hour, falling maples',
    ui: { ink: '#5a3515', glass: 'rgba(92,52,20,0.78)', border: 'rgba(255,225,170,0.4)', accent: '#ffc85a', accent2: '#e8701c', text: '#fff1d6', wash: ['#ffcf7a', '#e8701c'] },
    backdrop: ['#fbeccb', '#f0d195', '#d9a95c'],
    sky: ['#ffc977', '#ffdc9b', '#fff0cc', '#fff7e4'],
    sun: { color: '#fff0b8', opacity: 1, size: 22 },
    ground: { base: '#b9b04a', specks: ['#d9a23a', '#c2641f', '#e8c04e', '#8f9a3c', '#d4782b', '#a8472a'], density: 700 },
    hills: ['#e2a03f', '#d98a3a', '#f0bb5c'],
    trees: { show: true, ramps: [['#8f3510', '#f2701c', '#ffc23a'], ['#b2640f', '#f7a91f', '#fff06a'], ['#6e0f0a', '#d93a1a', '#ff9a2e']] },
    weather: 'leaves',
    clouds: { color: '#fff3d6', opacity: 0, count: 0 },
    light: { hemiSky: '#fff6e8', hemiGround: '#cfa57a', hemi: 0.85, ambient: '#fff1dc', ambientI: 0.4, fill: '#fff0d8', fillI: 0.85, sun: '#ffe3b0', sunI: 2.3, lamp: '#ffd9a0', lampI: 1.3, glow: 0, exposure: 1, bloom: 0.5, shafts: 1 },
    interior: { wall: '#f8e2b2', curtain: '#ecb04a', fairy: false },
  },
  winter: {
    id: 'winter',
    label: 'Winter',
    tagline: 'blue hour, snow on the lawn',
    ui: { ink: '#dfe9ff', glass: 'rgba(24,34,66,0.76)', border: 'rgba(190,214,255,0.38)', accent: '#bcd8ff', accent2: '#ff9d57', text: '#eef4ff', wash: ['#9db9ee', '#3a4a86'] },
    backdrop: ['#c9d8f2', '#8ea3cf', '#4b5a92'],
    sky: ['#26376a', '#4d639b', '#a98bb0', '#f1c2b0'],
    sun: { color: '#ffd9c0', opacity: 0.4, size: 15 },
    ground: { base: '#b9c9e8', specks: ['#ffffff', '#dfe9fa', '#9fb4dc'], density: 520 },
    hills: ['#b5c4e6', '#a3b4dc', '#c6d3ef'],
    trees: { show: false, ramps: [['#222', '#444', '#666'], ['#222', '#444', '#666'], ['#222', '#444', '#666']] },
    weather: 'snow',
    clouds: { color: '#a9b4d6', opacity: 0.55, count: 6 },
    light: { hemiSky: '#a9bbf0', hemiGround: '#6a6590', hemi: 0.62, ambient: '#b9c6f2', ambientI: 0.32, fill: '#c8d4ff', fillI: 0.38, sun: '#a9bfff', sunI: 0.55, lamp: '#ffae5c', lampI: 3.4, glow: 2.2, exposure: 1.0, bloom: 0.75, shafts: 0 },
    interior: { wall: '#f1d3bd', curtain: '#a8322f', fairy: true },
  },
  spring: {
    id: 'spring',
    label: 'Spring',
    tagline: 'cherry blossom morning',
    ui: { ink: '#3f5a36', glass: 'rgba(58,96,62,0.74)', border: 'rgba(214,240,190,0.45)', accent: '#ffc2d6', accent2: '#8fdc6a', text: '#f6fff0', wash: ['#d9f0c0', '#9be07a'] },
    backdrop: ['#fbfdf3', '#e4f1d2', '#bcd9a4'],
    sky: ['#6fbdf0', '#a2d9f6', '#d4f0fa', '#fbfdf2'],
    sun: { color: '#fff7cf', opacity: 0.9, size: 20 },
    ground: { base: '#8ccf56', specks: ['#ffffff', '#ffe36b', '#c9b3f5', '#6fb83a', '#a5e070', '#ffd3e4'], density: 800 },
    hills: ['#9edc6a', '#86cc58', '#b4e47e'],
    trees: { show: true, ramps: [['#3d8f3a', '#86d05a', '#dcf7a0'], ['#cfdcc0', '#f2f6e8', '#ffffff'], ['#d86f98', '#ffb3cf', '#fff0f6']] },
    weather: 'petals',
    clouds: { color: '#ffffff', opacity: 0.85, count: 5 },
    light: { hemiSky: '#f4fff0', hemiGround: '#b9d79a', hemi: 0.95, ambient: '#fff7ee', ambientI: 0.45, fill: '#fff2e6', fillI: 0.9, sun: '#fff2d0', sunI: 2.2, lamp: '#ffe0b0', lampI: 0.5, glow: 0, exposure: 1.02, bloom: 0.55, shafts: 0.8 },
    interior: { wall: '#f6efd8', curtain: '#c4e0b2', fairy: false },
  },
  summer: {
    id: 'summer',
    label: 'Summer',
    tagline: 'high sun, sunflowers & butterflies',
    ui: { ink: '#5a4300', glass: 'rgba(214,140,18,0.8)', border: 'rgba(255,244,190,0.55)', accent: '#fff2a0', accent2: '#2fb5ff', text: '#fffbea', wash: ['#ffe46b', '#2fb5ff'] },
    backdrop: ['#fffbe0', '#ffe99a', '#ffc94d'],
    sky: ['#1f7fe0', '#4ea9f0', '#9fd8fb', '#e6f6ff'],
    sun: { color: '#fffbe0', opacity: 1, size: 30 },
    ground: { base: '#68bb38', specks: ['#ffd23f', '#ff9a2e', '#ffffff', '#4fa02a', '#8fd25a', '#ff6f91'], density: 800 },
    hills: ['#6fc04a', '#55ad3f', '#8fd25a'],
    trees: { show: true, ramps: [['#0f4d1c', '#2f9a3a', '#9be05a'], ['#14591f', '#3fae43', '#b6ec6a'], ['#0b3f18', '#26892f', '#86d44e']] },
    weather: 'pollen',
    clouds: { color: '#ffffff', opacity: 0.95, count: 6 },
    light: { hemiSky: '#fffbee', hemiGround: '#d8c07a', hemi: 1.0, ambient: '#fff8e6', ambientI: 0.45, fill: '#fff6dc', fillI: 1.0, sun: '#fff1c4', sunI: 3.0, lamp: '#ffe9c0', lampI: 0.2, glow: 0, exposure: 1.06, bloom: 0.6, shafts: 1.5 },
    interior: { wall: '#fff0c8', curtain: '#fbf2dc', fairy: false },
  },
  rain: {
    id: 'rain',
    label: 'Rain',
    tagline: 'grey skies, warm lamplight',
    ui: { ink: '#d8e4ee', glass: 'rgba(30,46,60,0.78)', border: 'rgba(170,200,224,0.36)', accent: '#8ec8ee', accent2: '#ffb766', text: '#e8f2fa', wash: ['#7e93a6', '#2c3e50'] },
    backdrop: ['#d9e1e8', '#aebbc8', '#74869a'],
    sky: ['#434f5c', '#5f6c78', '#8591a0', '#aab4bf'],
    sun: { color: '#b8c8d8', opacity: 0, size: 10 },
    ground: { base: '#466f3e', specks: ['#2f5a2e', '#5c8a4c', '#8bb07a', '#3a5f3a'], density: 700 },
    hills: ['#4f7a52', '#3f6845', '#5b8a5a'],
    trees: { show: true, ramps: [['#0c3a2a', '#1f6b4a', '#5aa37a'], ['#103f30', '#2a7656', '#69b58a'], ['#0a3426', '#1b6244', '#4d9a70']] },
    weather: 'rain',
    clouds: { color: '#5a6672', opacity: 0.9, count: 9 },
    light: { hemiSky: '#b8c6d4', hemiGround: '#667585', hemi: 0.58, ambient: '#cfd9e6', ambientI: 0.3, fill: '#c9d6e6', fillI: 0.42, sun: '#9fb4cc', sunI: 0.35, lamp: '#ffb766', lampI: 3.2, glow: 1.5, exposure: 0.92, bloom: 0.7, shafts: 0 },
    interior: { wall: '#ecdcc4', curtain: '#5f7d8c', fairy: true },
  },
};

export const SEASON_ORDER: SeasonId[] = ['autumn', 'winter', 'spring', 'summer', 'rain'];
