// ─────────────────────────────────────────────
// Golf Practice Tracker — AsyncStorage Helpers
// ─────────────────────────────────────────────
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PracticeSession, Student } from '../types';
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

export const getSessionsForStudent = async (studentId: string): Promise<PracticeSession[]> => {
  const sessions = await getSessions();
  return sessions.filter((s) => s.studentId === studentId);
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

// ── User Profile ───────────────────────────────
export interface UserProfile {
  name: string;
  avatarUri: string;
}

const DEFAULT_PROFILE: UserProfile = {
  name: 'Pro Golfer',
  avatarUri: 'avatar1',
};

export const saveProfile = async (profile: UserProfile): Promise<void> => {
  await AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
};

export const loadProfile = async (): Promise<UserProfile> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.PROFILE);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('loadProfile error:', err);
  }
  return DEFAULT_PROFILE;
};

// ── Students ───────────────────────────────────
export const getStudents = async (): Promise<Student[]> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.STUDENTS);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('getStudents error:', err);
    return [];
  }
};

export const saveStudent = async (student: Student): Promise<void> => {
  try {
    const existing = await getStudents();
    const updated = [student, ...existing];
    await AsyncStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(updated));
  } catch (err) {
    console.error('saveStudent error:', err);
    throw err;
  }
};

export const updateStudent = async (student: Student): Promise<void> => {
  try {
    const existing = await getStudents();
    const updated = existing.map((s) => (s.id === student.id ? student : s));
    await AsyncStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(updated));
  } catch (err) {
    console.error('updateStudent error:', err);
    throw err;
  }
};

export const deleteStudent = async (id: string): Promise<void> => {
  try {
    const existing = await getStudents();
    const updated = existing.filter((s) => s.id !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(updated));
    // Optionally delete their sessions too
    const sessions = await getSessions();
    const filteredSessions = sessions.filter((s) => s.studentId !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(filteredSessions));
  } catch (err) {
    console.error('deleteStudent error:', err);
    throw err;
  }
};
