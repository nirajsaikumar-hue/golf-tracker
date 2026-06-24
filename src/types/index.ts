// ─────────────────────────────────────────────
// Golf Practice Tracker — TypeScript Types
// ─────────────────────────────────────────────

export type Rating = 'Good' | 'Okay' | 'Ugly';

export type Direction =
  | 'Center'
  | 'Long'
  | 'Long Left'
  | 'Long Right'
  | 'Left'
  | 'Right'
  | 'Short'
  | 'Short Left'
  | 'Short Right';

export type Ring = 0 | 1 | 2 | 3;

// ── Screen 1 ──────────────────────────────────
export interface ShotIntention {
  shotNumber: number;
  targetDistance: number | null;
  club: string;
}

// ── Screen 2 ──────────────────────────────────
export interface PreShotRoutine {
  grip: Rating | null;
  alignment: Rating | null;
  stance: Rating | null;
}

// ── Screen 3 ──────────────────────────────────
export interface DuringShot {
  backswingComplete: Rating | null;
  holdFinish: Rating | null;
  divotContact: Rating | null;
}

// ── Screen 4 ──────────────────────────────────
export interface ShotOutcome {
  outcomeDirection: Direction | null;
  ring: Ring | null;
}

// ── Full Session ───────────────────────────────
export interface PracticeSession {
  id: string;
  timestamp: string;
  shotIntention: ShotIntention;
  preShotRoutine: PreShotRoutine;
  duringShot: DuringShot;
  shotOutcome: ShotOutcome;
}

// ── Analytics ─────────────────────────────────
export interface SessionAnalytics {
  totalRatings: number;
  goodCount: number;
  okayCount: number;
  uglyCount: number;
  overallScore: number; // 0-100
  gripScore: number;
  alignmentScore: number;
  stanceScore: number;
  backswingScore: number;
  holdFinishScore: number;
  divotScore: number;
  shotAccuracy: number; // based on ring selection
}

// ── Navigation ─────────────────────────────────
export type RootStackParamList = {
  Screen1: undefined;
  Screen2: undefined;
  Screen3: undefined;
  Screen4: undefined;
  Results: undefined;
  History: undefined;
  SessionDetail: { session: PracticeSession };
};
