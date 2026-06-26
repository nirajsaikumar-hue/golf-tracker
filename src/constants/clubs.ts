// ─────────────────────────────────────────────
// Golf Practice Tracker — Constants
// ─────────────────────────────────────────────
import { Rating, Direction } from '../types';

export const CLUB_CATEGORIES = [
  {
    name: 'Woods',
    clubs: ['Driver (1-Wood)', '3-Wood', '5-Wood', '7-Wood']
  },
  {
    name: 'Hybrids',
    clubs: ['2-Hybrid', '3-Hybrid', '4-Hybrid', '5-Hybrid']
  },
  {
    name: 'Irons',
    clubs: ['3-Iron', '4-Iron', '5-Iron', '6-Iron', '7-Iron', '8-Iron', '9-Iron']
  },
  {
    name: 'Wedges',
    clubs: ['Pitching Wedge (PW)', 'Gap Wedge (GW/AW)', 'Sand Wedge (SW)', 'Lob Wedge (LW)']
  },
  {
    name: 'Putter',
    clubs: ['Putter']
  }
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
  PROFILE: '@golf_tracker_profile',
  STUDENTS: '@golf_tracker_students',
};
