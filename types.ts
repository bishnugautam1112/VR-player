export type EnvironmentType = 'void' | 'grid' | 'stars' | 'nebula';

export type VideoSourceType = 'file' | 'url' | 'demo';

export interface VideoState {
  src: string;
  type: VideoSourceType;
  playing: boolean;
}

export interface VRSettings {
  isVR: boolean; // Split screen mode
  stereoMode: boolean; // If the video itself is SBS 3D (advanced feature for later)
  screenCurvature: number;
  screenSize: number;
  environment: EnvironmentType;
  ipd: number; // Interpupillary distance adjustment
}