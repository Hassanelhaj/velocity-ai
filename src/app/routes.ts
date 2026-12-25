import { Activity, Camera, Gauge, Grid3x3, LayoutDashboard, Settings, Table2 } from 'lucide-react';
export const routes = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, phase: 1, empty: '' },
  { id: 'live', label: 'Live Monitoring', icon: Camera, phase: 2, empty: '' },
  { id: 'video', label: 'Video Analysis', icon: Activity, phase: 2, empty: '' },
  { id: 'speed', label: 'Speed Analytics', icon: Gauge, phase: 8, empty: 'Charts appear once real speed records exist (Phase 8).' },
  { id: 'records', label: 'Vehicle Records', icon: Table2, phase: 8, empty: 'No vehicle records yet. Tracking lands in Phase 4.' },
  { id: 'calibration', label: 'Camera Calibration', icon: Grid3x3, phase: 5, empty: '' },
  { id: 'settings', label: 'Settings', icon: Settings, phase: 7, empty: '' },
] as const;
