// ─────────────────────────────────────────────
// Golf Practice Tracker — Constants
// ─────────────────────────────────────────────
import { Rating, Direction } from '../types';

export const CLUBS = [
  'Driver',
  '3 Wood',
  '5 Wood',
  'Hybrid',
  '4 Iron',
  '5 Iron',
  '6 Iron',
  '7 Iron',
  '8 Iron',
  '9 Iron',
  'Pitching Wedge',
  'Sand Wedge',
];

export const RATINGS: Rating[] = ['Good', 'Okay', 'Ugly'];

export const DIRECTIONS: Direction[] = [
  'Center',
  'Long',
  'Long Left',
  'Long Right',
  'Left',
  'Right',
  'Short',
  'Short Left',
  'Short Right',
];

export const RING_LABELS = [
  { ring: 0, label: 'Center', description: 'Perfect' },
  { ring: 1, label: 'Ring 1', description: 'Very Close' },
  { ring: 2, label: 'Ring 2', description: 'Acceptable Miss' },
  { ring: 3, label: 'Ring 3', description: 'Poor Miss' },
];

export const RATING_SCORE: Record<Rating, number> = {
  Good: 100,
  Okay: 50,
  Ugly: 0,
};

export const RING_SCORE: Record<number, number> = {
  0: 100,
  1: 80,
  2: 40,
  3: 0,
};

export const STORAGE_KEYS = {
  SESSIONS: '@golf_tracker_sessions',
  DRAFT: '@golf_tracker_draft',
};
