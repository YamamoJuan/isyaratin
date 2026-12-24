export type FingerName = "thumb" | "index" | "middle" | "ring" | "pinky";

export interface FingerJointAngles {
  /** Base knuckle flexion (radians, 0 = straight, positive = curl inward) */
  mcp: number;
  /** Middle joint flexion */
  pip: number;
  /** Tip joint flexion */
  dip: number;
  /** Lateral spread / splay (radians) */
  splay: number;
}

export interface ThumbJointAngles {
  /** Carpometacarpal opposition rotation across palm */
  cmcY: number;
  /** Carpometacarpal abduction */
  cmcZ: number;
  /** Base flexion */
  mcp: number;
  /** Tip flexion */
  ip: number;
}

export interface HandPose {
  id: string;
  label: string;
  category: "sapaan" | "alfabet" | "angka" | "kosakata" | "ekspresi";
  shortNote: string;
  isIllustrativePlaceholder: boolean;
  wrist: [number, number, number];
  thumb: ThumbJointAngles;
  index: FingerJointAngles;
  middle: FingerJointAngles;
  ring: FingerJointAngles;
  pinky: FingerJointAngles;
  highlightedFingers: FingerName[];
  accentColor?: "cobalt" | "tangerine" | "lime" | "lavender";
  annotations?: {
    finger: FingerName | "palm";
    text: string;
  }[];
}

export type CameraPreset = "front" | "side" | "top" | "three-quarter";
