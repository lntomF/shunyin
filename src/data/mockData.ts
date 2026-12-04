import type {
  ExifData,
  ExportSettings,
  FrameFontFamily,
  FramingRecipe,
  PaperTone,
  StyleTemplate,
} from '../types/app';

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
  },
};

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
