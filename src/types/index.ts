export type VehicleClass = 'car' | 'motorcycle' | 'bus' | 'truck';
export interface Track {
  id: number; vehicleClass: VehicleClass;
  box: [x: number, y: number, w: number, h: number];
  confidence: number; firstSeen: number; lastSeen: number; // video seconds
  history: { t: number; x: number; y: number }[];
  velocity: [number, number]; // box centre, pixels per second
  votes: Partial<Record<VehicleClass, number>>;
  hits: number; confirmed: boolean;
  stats?: { distance: number; time: number; max: number; lastT?: number; quality?: string; samples: { t: number; kmh: number }[] };
  status?: 'normal' | 'approaching' | 'overspeed' | 'insufficient';
  lastKmh?: number; overSince?: number; violation?: { kmh: number; limit: number };
  speed?: { kmh: number; quality: 'high' | 'medium' | 'low' } | null;
}
