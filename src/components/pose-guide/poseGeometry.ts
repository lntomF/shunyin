import type { CameraHeight } from '../../types/poseGuide';

export type AzimuthSide =
  | 'front'
  | 'front-right'
  | 'front-left'
  | 'right'
  | 'left'
  | 'back-right'
  | 'back-left'
  | 'back';

export type TiltKind = 'up' | 'level' | 'down';

export type PhotographerPosture =
  | 'prone'
  | 'squat'
  | 'bend'
  | 'stand'
  | 'stand-raise'
  | 'overhead';

export function stepsFromMeters(m: number): number {
  return Math.max(1, Math.round(m / 0.7));
}

export function phoneZoom(focalMm: number): number {
  return Math.round((focalMm / 24) * 10) / 10;
}

/**
 * Classifies camera azimuth relative to subject's front (0° = straight in front,
 * positive = subject's right / clockwise in top-down view).
 */
export function azimuthSide(deg: number): AzimuthSide {
  const norm = ((((deg + 180) % 360) + 360) % 360) - 180;
  const abs = Math.abs(norm);
  if (abs <= 15) return 'front';
  if (abs <= 60) return norm > 0 ? 'front-right' : 'front-left';
  if (abs <= 120) return norm > 0 ? 'right' : 'left';
  if (abs <= 165) return norm > 0 ? 'back-right' : 'back-left';
  return 'back';
}

export function tiltKind(tiltDeg: number): TiltKind {
  if (tiltDeg > 1) return 'up';
  if (tiltDeg < -1) return 'down';
  return 'level';
}

export function photographerPosture(h: CameraHeight): PhotographerPosture {
  switch (h) {
    case 'ground':
      return 'prone';
    case 'knee':
      return 'squat';
    case 'waist':
      return 'bend';
    case 'chest':
      return 'stand';
    case 'eye':
      return 'stand-raise';
    case 'overhead':
      return 'overhead';
  }
}
