import type {
  ExifData,
  ExportSettings,
  FrameFontFamily,
  FramingRecipe,
  HalftoneShape,
  PaperTone,
  StyleTemplate,
  Theme,
} from '../types/app';

export interface HalftoneSpec {
  shape: HalftoneShape;
  cell: number;
  angle: number;
  stops: readonly [string, string, string, string, string];
}

export interface PaperPalette {
  id: PaperTone;
  paperBg: string;
  cardBg: string;
  innerBorder: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  rule: string;
  isDark: boolean;
  swatchHex: string;
  halftone: HalftoneSpec;
  isHalftoneEdition?: boolean;
}

export interface WorkbenchThemeMeta {
  id: Theme;
  group: 'neutral' | 'halftone';
  isDark: boolean;
  paperTone: PaperTone;
  labelEn: string;
  labelZh: string;
  shapeLabel: string;
  halftone: HalftoneSpec;
}

export const PAPER_TONES: Record<PaperTone, PaperPalette> = {
  'pure-white': {
    id: 'pure-white',
    paperBg: '#FFFFFF',
    cardBg: '#FFFFFF',
    innerBorder: 'rgba(0, 0, 0, 0.09)',
    inkPrimary: '#141414',
    inkSecondary: '#555555',
    inkMuted: '#8C8C8C',
    rule: 'rgba(0, 0, 0, 0.12)',
    isDark: false,
    swatchHex: '#FFFFFF',
    halftone: {
      shape: 'round',
      cell: 6,
      angle: 45,
      stops: ['#FFFFFF', '#E6E6E6', '#BDBDBD', '#6E6E6E', '#141414'],
    },
  },
  'warm-cotton': {
    id: 'warm-cotton',
    paperBg: '#F6F4EE',
    cardBg: '#FAF8F3',
    innerBorder: 'rgba(28, 24, 18, 0.1)',
    inkPrimary: '#1B1916',
    inkSecondary: '#5D574D',
    inkMuted: '#91897C',
    rule: 'rgba(28, 24, 18, 0.13)',
    isDark: false,
    swatchHex: '#F6F4EE',
    halftone: {
      shape: 'round',
      cell: 7,
      angle: 30,
      stops: ['#F6F4EE', '#E4DFD3', '#C2B9A7', '#7A7162', '#1B1916'],
    },
  },
  'cool-gray': {
    id: 'cool-gray',
    paperBg: '#E4E5E7',
    cardBg: '#ECEDEF',
    innerBorder: 'rgba(18, 20, 24, 0.1)',
    inkPrimary: '#15171A',
    inkSecondary: '#51565E',
    inkMuted: '#7F858F',
    rule: 'rgba(18, 20, 24, 0.14)',
    isDark: false,
    swatchHex: '#E4E5E7',
    halftone: {
      shape: 'square',
      cell: 7,
      angle: 0,
      stops: ['#E4E5E7', '#CDD0D5', '#9FA5AE', '#51565E', '#15171A'],
    },
  },
  'deep-charcoal': {
    id: 'deep-charcoal',
    paperBg: '#1C1C1E',
    cardBg: '#222225',
    innerBorder: 'rgba(255, 255, 255, 0.14)',
    inkPrimary: '#F0F0F2',
    inkSecondary: '#A4A4AA',
    inkMuted: '#72727A',
    rule: 'rgba(255, 255, 255, 0.14)',
    isDark: true,
    swatchHex: '#1C1C1E',
    halftone: {
      shape: 'round',
      cell: 6,
      angle: 30,
      stops: ['#1C1C1E', '#2C2C31', '#4C4C54', '#94949E', '#F0F0F2'],
    },
  },
  obsidian: {
    id: 'obsidian',
    paperBg: '#0B0B0C',
    cardBg: '#111113',
    innerBorder: 'rgba(255, 255, 255, 0.16)',
    inkPrimary: '#F5F5F5',
    inkSecondary: '#9E9EA4',
    inkMuted: '#68686E',
    rule: 'rgba(255, 255, 255, 0.15)',
    isDark: true,
    swatchHex: '#0B0B0C',
    halftone: {
      shape: 'round',
      cell: 6,
      angle: 45,
      stops: ['#0B0B0C', '#1D1D22', '#3F3F47', '#8B8B94', '#F5F5F5'],
    },
  },
  'ember-halftone': {
    id: 'ember-halftone',
    paperBg: '#FBF3EC',
    cardBg: '#FDF8F3',
    innerBorder: 'rgba(58, 14, 5, 0.14)',
    inkPrimary: '#3A0E05',
    inkSecondary: '#B3350E',
    inkMuted: '#9A5B44',
    rule: 'rgba(58, 14, 5, 0.16)',
    isDark: false,
    swatchHex: '#FD370A',
    isHalftoneEdition: true,
    halftone: {
      shape: 'round',
      cell: 6,
      angle: 45,
      stops: ['#FBF3EC', '#FBC9AE', '#F07A4A', '#FD370A', '#3A0E05'],
    },
  },
  'sage-screen': {
    id: 'sage-screen',
    paperBg: '#F1F4EC',
    cardBg: '#F6F8F2',
    innerBorder: 'rgba(21, 38, 26, 0.14)',
    inkPrimary: '#15261A',
    inkSecondary: '#3F6B47',
    inkMuted: '#6A836B',
    rule: 'rgba(21, 38, 26, 0.16)',
    isDark: false,
    swatchHex: '#3F6B47',
    isHalftoneEdition: true,
    halftone: {
      shape: 'line',
      cell: 7,
      angle: 0,
      stops: ['#F1F4EC', '#D3E0C9', '#8FB08A', '#3F6B47', '#15261A'],
    },
  },
  'indigo-grid': {
    id: 'indigo-grid',
    paperBg: '#F2F2FA',
    cardBg: '#F7F7FC',
    innerBorder: 'rgba(18, 19, 61, 0.14)',
    inkPrimary: '#12133D',
    inkSecondary: '#3A3DB8',
    inkMuted: '#6368A6',
    rule: 'rgba(18, 19, 61, 0.16)',
    isDark: false,
    swatchHex: '#3A3DB8',
    isHalftoneEdition: true,
    halftone: {
      shape: 'square',
      cell: 7,
      angle: 15,
      stops: ['#F2F2FA', '#C9CBF2', '#787FE0', '#3A3DB8', '#12133D'],
    },
  },
  'mono-plus': {
    id: 'mono-plus',
    paperBg: '#F6F5F1',
    cardBg: '#FAF9F6',
    innerBorder: 'rgba(17, 17, 17, 0.14)',
    inkPrimary: '#111111',
    inkSecondary: '#3D3D3D',
    inkMuted: '#787874',
    rule: 'rgba(17, 17, 17, 0.16)',
    isDark: false,
    swatchHex: '#3D3D3D',
    isHalftoneEdition: true,
    halftone: {
      shape: 'plus',
      cell: 8,
      angle: 0,
      stops: ['#F6F5F1', '#E2DFD8', '#9A9A9A', '#3D3D3D', '#111111'],
    },
  },
  'rose-ring': {
    id: 'rose-ring',
    paperBg: '#FDF1F2',
    cardBg: '#FEF6F7',
    innerBorder: 'rgba(58, 15, 28, 0.14)',
    inkPrimary: '#3A0F1C',
    inkSecondary: '#A33A52',
    inkMuted: '#995E6D',
    rule: 'rgba(58, 15, 28, 0.16)',
    isDark: false,
    swatchHex: '#A33A52',
    isHalftoneEdition: true,
    halftone: {
      shape: 'ring',
      cell: 8,
      angle: 30,
      stops: ['#FDF1F2', '#F5C6CC', '#E07C8B', '#A33A52', '#3A0F1C'],
    },
  },
  'ocean-dither': {
    id: 'ocean-dither',
    paperBg: '#EFF8F9',
    cardBg: '#F5FBFC',
    innerBorder: 'rgba(10, 42, 51, 0.14)',
    inkPrimary: '#0A2A33',
    inkSecondary: '#1B6F7E',
    inkMuted: '#4C848F',
    rule: 'rgba(10, 42, 51, 0.16)',
    isDark: false,
    swatchHex: '#1B6F7E',
    isHalftoneEdition: true,
    halftone: {
      shape: 'bayer',
      cell: 6,
      angle: 0,
      stops: ['#EFF8F9', '#B8E2E6', '#4FB3BF', '#1B6F7E', '#0A2A33'],
    },
  },
  'sunset-diamond': {
    id: 'sunset-diamond',
    paperBg: '#FFF6E5',
    cardBg: '#FFF9EF',
    innerBorder: 'rgba(59, 19, 5, 0.14)',
    inkPrimary: '#3B1305',
    inkSecondary: '#C2410C',
    inkMuted: '#9C6238',
    rule: 'rgba(59, 19, 5, 0.16)',
    isDark: false,
    swatchHex: '#F59E3B',
    isHalftoneEdition: true,
    halftone: {
      shape: 'diamond',
      cell: 8,
      angle: 0,
      stops: ['#FFF6E5', '#FFD38A', '#F59E3B', '#C2410C', '#3B1305'],
    },
  },
  'night-halftone': {
    id: 'night-halftone',
    paperBg: '#0B0E1A',
    cardBg: '#12172B',
    innerBorder: 'rgba(191, 211, 255, 0.2)',
    inkPrimary: '#E6F7FF',
    inkSecondary: '#BFD3FF',
    inkMuted: '#7C93C4',
    rule: 'rgba(191, 211, 255, 0.18)',
    isDark: true,
    swatchHex: '#3B6BE0',
    isHalftoneEdition: true,
    halftone: {
      shape: 'round',
      cell: 5,
      angle: 30,
      stops: ['#0B0E1A', '#1E2A5A', '#3B6BE0', '#BFD3FF', '#E6F7FF'],
    },
  },
  'moss-triangle': {
    id: 'moss-triangle',
    paperBg: '#F3F1E7',
    cardBg: '#F8F6EE',
    innerBorder: 'rgba(30, 29, 11, 0.14)',
    inkPrimary: '#1E1D0B',
    inkSecondary: '#5E5A26',
    inkMuted: '#7E784B',
    rule: 'rgba(30, 29, 11, 0.16)',
    isDark: false,
    swatchHex: '#5E5A26',
    isHalftoneEdition: true,
    halftone: {
      shape: 'triangle',
      cell: 9,
      angle: 0,
      stops: ['#F3F1E7', '#DBD2AE', '#A59A55', '#5E5A26', '#1E1D0B'],
    },
  },
};

export const WORKBENCH_THEMES: WorkbenchThemeMeta[] = [
  {
    id: 'dark',
    group: 'neutral',
    isDark: true,
    paperTone: 'deep-charcoal',
    labelEn: 'Darkroom Carbon',
    labelZh: '暗房碳灰',
    shapeLabel: 'CARBON',
    halftone: PAPER_TONES['deep-charcoal'].halftone,
  },
  {
    id: 'light',
    group: 'neutral',
    isDark: false,
    paperTone: 'warm-cotton',
    labelEn: 'Archival Gallery',
    labelZh: '博物馆纸白',
    shapeLabel: 'GALLERY',
    halftone: PAPER_TONES['warm-cotton'].halftone,
  },
  {
    id: 'ember',
    group: 'halftone',
    isDark: false,
    paperTone: 'ember-halftone',
    labelEn: 'Ember Halftone',
    labelZh: '余烬网点',
    shapeLabel: 'ROUND · 45°',
    halftone: PAPER_TONES['ember-halftone'].halftone,
  },
  {
    id: 'sage',
    group: 'halftone',
    isDark: false,
    paperTone: 'sage-screen',
    labelEn: 'Sage Screen',
    labelZh: '鼠尾草线屏',
    shapeLabel: 'LINE · 0°',
    halftone: PAPER_TONES['sage-screen'].halftone,
  },
  {
    id: 'indigo',
    group: 'halftone',
    isDark: false,
    paperTone: 'indigo-grid',
    labelEn: 'Indigo Grid',
    labelZh: '靛蓝方点',
    shapeLabel: 'SQUARE · 15°',
    halftone: PAPER_TONES['indigo-grid'].halftone,
  },
  {
    id: 'mono',
    group: 'halftone',
    isDark: false,
    paperTone: 'mono-plus',
    labelEn: 'Mono Plus',
    labelZh: '单色十字',
    shapeLabel: 'PLUS · 0°',
    halftone: PAPER_TONES['mono-plus'].halftone,
  },
  {
    id: 'rose',
    group: 'halftone',
    isDark: false,
    paperTone: 'rose-ring',
    labelEn: 'Rose Ring',
    labelZh: '玫瑰环点',
    shapeLabel: 'RING · 30°',
    halftone: PAPER_TONES['rose-ring'].halftone,
  },
  {
    id: 'ocean',
    group: 'halftone',
    isDark: false,
    paperTone: 'ocean-dither',
    labelEn: 'Ocean Dither',
    labelZh: '海洋抖动',
    shapeLabel: 'BAYER · 0°',
    halftone: PAPER_TONES['ocean-dither'].halftone,
  },
  {
    id: 'sunset',
    group: 'halftone',
    isDark: false,
    paperTone: 'sunset-diamond',
    labelEn: 'Sunset Diamond',
    labelZh: '落日菱点',
    shapeLabel: 'DIAMOND · 0°',
    halftone: PAPER_TONES['sunset-diamond'].halftone,
  },
  {
    id: 'night',
    group: 'halftone',
    isDark: true,
    paperTone: 'night-halftone',
    labelEn: 'Night Halftone',
    labelZh: '夜蓝网点',
    shapeLabel: 'ROUND · 30°',
    halftone: PAPER_TONES['night-halftone'].halftone,
  },
  {
    id: 'moss',
    group: 'halftone',
    isDark: false,
    paperTone: 'moss-triangle',
    labelEn: 'Moss Triangle',
    labelZh: '苔藓三角',
    shapeLabel: 'TRIANGLE · 0°',
    halftone: PAPER_TONES['moss-triangle'].halftone,
  },
];

export function getWorkbenchTheme(theme: Theme): WorkbenchThemeMeta {
  return WORKBENCH_THEMES.find((t) => t.id === theme) ?? WORKBENCH_THEMES[0];
}

export const FRAME_FONTS: Record<FrameFontFamily, { primary: string; mono: string }> = {
  sans: {
    primary: "'IBM Plex Sans', 'PingFang SC', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif",
    mono: "'IBM Plex Mono', monospace",
  },
  serif: {
    primary: "'Newsreader', Georgia, 'Noto Serif SC', 'Songti SC', serif",
    mono: "'IBM Plex Mono', monospace",
  },
  mono: {
    primary: "'IBM Plex Mono', 'PingFang SC', monospace",
    mono: "'IBM Plex Mono', monospace",
  },
};

export const DEFAULT_FRAMING_RECIPE: FramingRecipe = {
  styleId: 'minimal-white-footer',
  aspectRatio: 'original',
  verticalBias: 'center',
  marginScale: 'standard',
  paperTone: 'warm-cotton',
  paperTexture: 'solid',
  fontFamily: 'sans',
  visibleFields: {
    cameraBody: true,
    lens: true,
    focalLength: true,
    exposure: true,
    captureDate: true,
    signature: true,
    brandEmblem: true,
  },
  signatureText: '',
};

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  scope: 'all',
  fileName: 'shunyin_framed',
  batchNaming: 'original_framed',
  batchPrefix: 'series',
  format: 'JPG',
  quality: 'max',
  maxEdge: 'original',
  colorProfile: 'display-p3',
  metadataPolicy: 'keep-copyright-strip-gps',
  printDpi: 300,
  deliveryMode: 'download',
};

export const defaultExifData: ExifData = {
  cameraBody: '',
  watermarkTitle: '',
  lens: '',
  focalLength: '',
  aperture: '',
  shutter: '',
  iso: '',
  captureDate: '',
  colorSpace: 'sRGB',
  bitDepth: '8-bit',
  metering: '--',
  fileSize: '--',
  focusMode: '--',
  resolution: '--',
};

export const styleTemplates: StyleTemplate[] = [
  {
    id: 'minimal-white-footer',
    titleKey: 'tpl1Title',
    descriptionKey: 'tpl1Desc',
    shortcutKey: '1',
  },
  {
    id: 'editorial-folio',
    titleKey: 'tpl2Title',
    descriptionKey: 'tpl2Desc',
    shortcutKey: '2',
  },
  {
    id: 'film-border',
    titleKey: 'tpl3Title',
    descriptionKey: 'tpl3Desc',
    shortcutKey: '3',
  },
  {
    id: 'portrait-gallery-card',
    titleKey: 'tpl4Title',
    descriptionKey: 'tpl4Desc',
    shortcutKey: '4',
  },
  {
    id: 'white-footer-brand',
    titleKey: 'tpl5Title',
    descriptionKey: 'tpl5Desc',
    shortcutKey: '5',
  },
  {
    id: 'minimal-black-frame',
    titleKey: 'tpl6Title',
    descriptionKey: 'tpl6Desc',
    shortcutKey: '6',
  },
  {
    id: 'polaroid-style',
    titleKey: 'tpl7Title',
    descriptionKey: 'tpl7Desc',
    shortcutKey: '7',
  },
];
