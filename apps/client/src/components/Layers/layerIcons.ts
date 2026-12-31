import type { LayerKind } from '@watchface/face';
import { Activity, CalendarDays, CircleDashed, Clock, Gauge, Image, PaintBucket, Shapes, Timer, Type, type LucideIcon } from 'lucide-react';

export const LAYER_ICONS: Record<LayerKind, LucideIcon> = {
  background: PaintBucket,
  analogHands: Clock,
  indices: CircleDashed,
  digitalTime: Timer,
  date: CalendarDays,
  complication: Gauge,
  text: Type,
  shape: Shapes,
  image: Image,
  data: Activity,
};
