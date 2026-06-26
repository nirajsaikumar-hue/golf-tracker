// ─────────────────────────────────────────────
// Golf Practice Tracker — Session Context
// ─────────────────────────────────────────────
import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import {
  ShotIntention,
  PreShotRoutine,
  DuringShot,
  ShotOutcome,
  PracticeSession,
  SessionAnalytics,
} from '../types';
import { RATING_SCORE, RING_SCORE } from '../constants/clubs';
import { saveSession, generateId, getSessions } from '../storage/SessionStorage';

// ── Default State ──────────────────────────────
const defaultShotIntention: ShotIntention = {
  shotNumber: 1,
  targetDistance: null,
  club: '',
};

const defaultPreShot: PreShotRoutine = {
  grip: null,
  alignment: null,
  stance: null,
};

const defaultDuringShot: DuringShot = {
  backswingComplete: null,
  holdFinish: null,
  divotContact: null,
};

const defaultOutcome: ShotOutcome = {
  outcomeDirection: null,
  ring: null,
};

// ── Context Shape ──────────────────────────────
interface SessionContextType {
  shotIntention: ShotIntention;
  preShotRoutine: PreShotRoutine;
  duringShot: DuringShot;
  shotOutcome: ShotOutcome;
  currentStep: number;
  currentSessionId: string | null;
  activeStudentId: string | null;
  lastShotIntention: ShotIntention | null;
  setActiveStudentId: (id: string | null) => void;
  updateShotIntention: (data: Partial<ShotIntention>) => void;
  updatePreShotRoutine: (data: Partial<PreShotRoutine>) => void;
  updateDuringShot: (data: Partial<DuringShot>) => void;
  updateShotOutcome: (data: Partial<ShotOutcome>) => void;
  setCurrentStep: (step: number) => void;
  submitSession: () => Promise<PracticeSession>;
  resetSession: (nextShotNumber?: number, newSession?: boolean, resumeSessionId?: string) => void;
  computeAnalytics: () => SessionAnalytics;
}

const SessionContext = createContext<SessionContextType | null>(null);

// ── Provider ───────────────────────────────────
export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const [shotIntention, setShotIntention] = useState<ShotIntention>(defaultShotIntention);
  const [preShotRoutine, setPreShotRoutine] = useState<PreShotRoutine>(defaultPreShot);
  const [duringShot, setDuringShot] = useState<DuringShot>(defaultDuringShot);
  const [shotOutcome, setShotOutcome] = useState<ShotOutcome>(defaultOutcome);
  const [currentStep, setCurrentStep] = useState(1);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [lastShotIntention, setLastShotIntention] = useState<ShotIntention | null>(null);

  const updateShotIntention = useCallback((data: Partial<ShotIntention>) => {
    setShotIntention((prev) => ({ ...prev, ...data }));
  }, []);

  const updatePreShotRoutine = useCallback((data: Partial<PreShotRoutine>) => {
    setPreShotRoutine((prev) => ({ ...prev, ...data }));
  }, []);

  const updateDuringShot = useCallback((data: Partial<DuringShot>) => {
    setDuringShot((prev) => ({ ...prev, ...data }));
  }, []);

  const updateShotOutcome = useCallback((data: Partial<ShotOutcome>) => {
    setShotOutcome((prev) => ({ ...prev, ...data }));
  }, []);

  const computeAnalytics = useCallback((): SessionAnalytics => {
    const ratingToScore = (r: string | null) =>
      r ? RATING_SCORE[r as keyof typeof RATING_SCORE] ?? 0 : 0;

    const ratings = [
      preShotRoutine.grip,
      preShotRoutine.alignment,
      preShotRoutine.stance,
      duringShot.backswingComplete,
      duringShot.holdFinish,
      duringShot.divotContact,
    ];

    const scored = ratings.map(ratingToScore);
    const totalRatings = ratings.filter((r) => r !== null).length;
    const goodCount = ratings.filter((r) => r === 'Good').length;
    const okayCount = ratings.filter((r) => r === 'Okay').length;
    const uglyCount = ratings.filter((r) => r === 'Ugly').length;

    const overallRatingScore =
      totalRatings > 0 ? scored.reduce((a, b) => a + b, 0) / totalRatings : 0;

    const ringScore =
      shotOutcome.ring !== null ? RING_SCORE[shotOutcome.ring] ?? 0 : 0;

    const overallScore = Math.round((overallRatingScore * 0.7 + ringScore * 0.3));

    return {
      totalRatings,
      goodCount,
      okayCount,
      uglyCount,
      overallScore,
      gripScore: ratingToScore(preShotRoutine.grip),
      alignmentScore: ratingToScore(preShotRoutine.alignment),
      stanceScore: ratingToScore(preShotRoutine.stance),
      backswingScore: ratingToScore(duringShot.backswingComplete),
      holdFinishScore: ratingToScore(duringShot.holdFinish),
      divotScore: ratingToScore(duringShot.divotContact),
      shotAccuracy: ringScore,
    };
  }, [preShotRoutine, duringShot, shotOutcome]);

  const submitSession = useCallback(async (): Promise<PracticeSession> => {
    let sId = currentSessionId;
    if (!sId) {
      sId = generateId();
      setCurrentSessionId(sId);
    }
    
    // Determine sessionNumber
    let sessionNumber = 1;
    try {
      const existingShots = await getSessions();
      const studentShots = existingShots.filter(s => s.studentId === activeStudentId);
      const sameSessionShot = studentShots.find(s => s.sessionId === sId);
      if (sameSessionShot && sameSessionShot.sessionNumber) {
        sessionNumber = sameSessionShot.sessionNumber;
      } else {
        const uniqueSessions = new Map<string, number>();
        studentShots.forEach(s => {
          if (s.sessionId && s.sessionNumber) {
            uniqueSessions.set(s.sessionId, s.sessionNumber);
          }
        });
        const sessionNums = Array.from(uniqueSessions.values());
        const maxSessionNum = sessionNums.length > 0 ? Math.max(...sessionNums) : 0;
        sessionNumber = maxSessionNum + 1;
      }
    } catch (err) {
      console.error('Error determining sessionNumber:', err);
    }

    const session: PracticeSession = {
      id: generateId(),
      sessionId: sId,
      studentId: activeStudentId || '',
      timestamp: new Date().toISOString(),
      shotIntention,
      preShotRoutine,
      duringShot,
      shotOutcome,
      sessionNumber,
    };
    await saveSession(session);
    // Remember last shot for auto-fill on next shot
    setLastShotIntention({ ...shotIntention });
    return session;
  }, [shotIntention, preShotRoutine, duringShot, shotOutcome, currentSessionId, activeStudentId]);

  const resetSession = useCallback((nextShotNumber?: number, newSession?: boolean, resumeSessionId?: string) => {
    if (resumeSessionId) {
      setCurrentSessionId(resumeSessionId);
    } else if (newSession || !currentSessionId) {
      setCurrentSessionId(generateId());
    }
    // Auto-fill distance & club from last shot, but reset everything else if it is a new session
    setShotIntention((prev) => ({
      ...defaultShotIntention,
      shotNumber: nextShotNumber ?? 1,
      targetDistance: newSession ? null : prev.targetDistance,
      club: newSession ? '' : prev.club,
    }));
    setPreShotRoutine(defaultPreShot);
    setDuringShot(defaultDuringShot);
    setShotOutcome(defaultOutcome);
    setCurrentStep(1);
  }, [currentSessionId]);

  return (
    <SessionContext.Provider
      value={{
        shotIntention,
        preShotRoutine,
        duringShot,
        shotOutcome,
        currentStep,
        currentSessionId,
        activeStudentId,
        lastShotIntention,
        setActiveStudentId,
        updateShotIntention,
        updatePreShotRoutine,
        updateDuringShot,
        updateShotOutcome,
        setCurrentStep,
        submitSession,
        resetSession,
        computeAnalytics,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

// ── Hook ───────────────────────────────────────
export const useSession = (): SessionContextType => {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
};
