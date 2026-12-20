import type { Language } from './app';

export type Bilingual = Record<Language, string>;

export type AppMode = 'darkroom' | 'pose-guide';

export type PoseScene =
  | 'street'
  | 'cafe'
  | 'window'
  | 'architecture'
  | 'nature'
  | 'backlight'
  | 'travel'
  | 'night';

export type PoseShot = 'closeup' | 'half' | 'three-quarter' | 'full';

export type PosePeople = 'solo' | 'duo';

export type SubjectPosture = 'stand' | 'sit' | 'squat' | 'lie';

export type CameraHeight =
  | 'ground'
  | 'knee'
  | 'waist'
  | 'chest'
  | 'eye'
  | 'overhead';

export type LightKind = 'front' | 'side' | 'back' | 'window-45' | 'top-shade';

export type PoseGridMode = 'thirds' | 'diagonal' | 'none';

export type PoseAspect = '2:3' | '4:5' | '9:16' | '3:2';

export type FocalLengthMm = 24 | 28 | 35 | 50 | 85 | 135;

export type PoseFaceDir = 'front' | 'left' | 'right' | 'back' | 'down';

/** Joint coordinates inside a 0-100 × 0-100 figure box (x right, y down). */
export interface PoseSkeleton {
  head: [number, number];
  headR?: number;
  face?: PoseFaceDir;
  neck: [number, number];
  lShoulder: [number, number];
  rShoulder: [number, number];
  lElbow: [number, number];
  rElbow: [number, number];
  lWrist: [number, number];
  rWrist: [number, number];
  lHip: [number, number];
  rHip: [number, number];
  lKnee: [number, number];
  rKnee: [number, number];
  lAnkle: [number, number];
  rAnkle: [number, number];
}

export type PoseProp =
  | 'chair'
  | 'wall'
  | 'stool'
  | 'window'
  | 'steps'
  | 'railing'
  | 'umbrella'
  | 'doorway'
  | 'book'
  | 'bench'
  | 'none';

export interface PoseHotspot {
  /** Coordinates in the figure box (0-100) for solo, or combined figure coordinate space. */
  x: number;
  y: number;
  /** Optional figure index for duo poses (0 = first figure, 1 = second figure). */
  figureIndex?: number;
  label: Bilingual;
}

export interface PoseGuide {
  id: string;
  title: Bilingual;
  summary: Bilingual;
  scene: PoseScene;
  shot: PoseShot;
  people: PosePeople;
  subjectPosture: SubjectPosture;
  exampleImage?: string;
  tags: Bilingual[];
  difficulty: 1 | 2 | 3;
  figures: PoseSkeleton[];
  prop?: PoseProp;
  hotspots: PoseHotspot[];
  aspect: PoseAspect;
  /** Figure box placement in viewfinder normalized coordinates (0-100 width and 0-100 height of viewBox). */
  subjectFrame: { x: number; y: number; w: number; h: number };
  camera: {
    focalMm: FocalLengthMm;
    distanceM: number;
    azimuthDeg: number;
    height: CameraHeight;
    heightM: number;
    tiltDeg: number;
    aperture: string;
    shutter: string;
    iso: string;
  };
  /** Subject body facing angle in top-down view (0 = toward bottom / baseline camera direction). */
  subjectFacingDeg: number;
  light: {
    kind: LightKind;
    azimuthDeg: number;
  };
  direction: Bilingual;
  keyPoints: Bilingual[];
  avoid: Bilingual[];
  whyItWorks: Bilingual;
}
