// ─────────────────────────────────────────────
// Golf Practice Tracker — AsyncStorage Helpers
// ─────────────────────────────────────────────
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PracticeSession } from '../types';
import { STORAGE_KEYS } from '../constants/clubs';

// ── Save a completed session ───────────────────
export const saveSession = async (session: PracticeSession): Promise<void> => {
  try {
    const existing = await getSessions();
    const updated = [session, ...existing];
    await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(updated));
  } catch (err) {
    console.error('saveSession error:', err);
    throw err;
  }
};

// ── Load all saved sessions ────────────────────
export const getSessions = async (): Promise<PracticeSession[]> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.SESSIONS);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('getSessions error:', err);
    return [];
  }
};

// ── Delete a session by ID ─────────────────────
export const deleteSession = async (id: string): Promise<void> => {
  try {
    const existing = await getSessions();
    const updated = existing.filter((s) => s.id !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(updated));
  } catch (err) {
    console.error('deleteSession error:', err);
    throw err;
  }
};

// ── Update an existing session ─────────────────
export const updateSession = async (updated: PracticeSession): Promise<void> => {
  try {
    const existing = await getSessions();
    const arr = existing.map((s) => (s.id === updated.id ? updated : s));
    await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(arr));
  } catch (err) {
    console.error('updateSession error:', err);
    throw err;
  }
};

// ── Clear all sessions ─────────────────────────
export const clearAllSessions = async (): Promise<void> => {
  await AsyncStorage.removeItem(STORAGE_KEYS.SESSIONS);
};

// ── Draft (in-progress session) persistence ────
export const saveDraft = async (data: Partial<PracticeSession>): Promise<void> => {
  await AsyncStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(data));
};

export const loadDraft = async (): Promise<Partial<PracticeSession> | null> => {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.DRAFT);
  return raw ? JSON.parse(raw) : null;
};

export const clearDraft = async (): Promise<void> => {
  await AsyncStorage.removeItem(STORAGE_KEYS.DRAFT);
};

// ── Unique ID generator ────────────────────────
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};
