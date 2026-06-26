import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Image, Modal } from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList, PracticeSession, Student } from '../types';
import { getSessionsForStudent, getStudents, deleteStudent, updateStudent } from '../storage/SessionStorage';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../constants/theme';
import { useSession } from '../context/SessionContext';
import ScreenHeader from '../components/common/ScreenHeader';

type Nav = NativeStackNavigationProp<RootStackParamList, 'StudentProfile'>;
type Route = RouteProp<RootStackParamList, 'StudentProfile'>;

interface SessionGroup {
  sessionId: string;
  timestamp: string;
  shots: PracticeSession[];
}

const AVATAR_MAP: Record<string, any> = {
  'avatar1': require('../../assets/avatars/avatar1.jpg'),
  'avatar2': require('../../assets/avatars/avatar2.jpg'),
  'avatar3': require('../../assets/avatars/avatar3.jpg'),
  'avatar4': require('../../assets/avatars/avatar4.jpg'),
  'avatar5': require('../../assets/avatars/avatar5.jpg'),
  'avatar6': require('../../assets/avatars/avatar6.jpg'),
  'avatar7': require('../../assets/avatars/avatar7.jpg'),
  'avatar8': require('../../assets/avatars/avatar8.jpg'),
  'avatar9': require('../../assets/avatars/avatar9.jpg'),
  'avatar10': require('../../assets/avatars/avatar10.jpg'),
  'avatar11': require('../../assets/avatars/avatar11.jpg'),
  'avatar12': require('../../assets/avatars/avatar12.jpg'),
};

const StudentProfileScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const insets = useSafeAreaInsets();
  const { resetSession, setActiveStudentId } = useSession();

  const studentId = route.params.studentId;

  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<SessionGroup[]>([]);
  const [totalShots, setTotalShots] = useState(0);
  const [student, setStudent] = useState<Student | null>(null);
  const [isImageFullscreen, setIsImageFullscreen] = useState(false);
  // Edit profile state
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState('avatar1');
  const AVATAR_OPTIONS = Object.keys(AVATAR_MAP);

  const fetchData = async () => {
    setLoading(true);
    const students = await getStudents();
    const foundStudent = students.find((s) => s.id === studentId);
    setStudent(foundStudent || null);

    const data = await getSessionsForStudent(studentId);
    const grouped = data.reduce((acc, shot) => {
      if (!acc[shot.sessionId]) acc[shot.sessionId] = [];
      acc[shot.sessionId].push(shot);
      return acc;
    }, {} as Record<string, PracticeSession[]>);

    const sortedGroups = Object.entries(grouped)
      .map(([sessionId, shots]) => ({
        sessionId,
        timestamp: shots[0]?.timestamp || new Date().toISOString(),
        shots: shots.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
      }))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    setSessions(sortedGroups);
    setTotalShots(data.length);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
      setActiveStudentId(studentId);
    }, [studentId])
  );

  const handleStartPractice = () => {
    resetSession(1, true);
    navigation.navigate('Screen1');
  };

  const handleResumePractice = () => {
    if (sessions.length > 0) {
      const lastSession = sessions[0];
      let nextShot = lastSession.shots.length + 1;
      let startNew = false;
      if (nextShot > 12) {
        nextShot = 1;
        startNew = true;
      }
      resetSession(nextShot, startNew, startNew ? undefined : lastSession.sessionId);
      navigation.navigate('Screen1');
    }
  };

  const handleDeleteStudent = async () => {
    await deleteStudent(studentId);
    navigation.navigate('Profile');
  };

  const handleSaveAvatar = async () => {
    if (!student) return;
    const updated = { ...student, avatarUri: selectedAvatar };
    await updateStudent(updated);
    setStudent(updated);
    setIsEditingAvatar(false);
  };

  const canResume = sessions.length > 0;

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const computeQuickScore = (shot: PracticeSession): number => {
    const ratings = [
      shot.preShotRoutine?.grip,
      shot.preShotRoutine?.alignment,
      shot.preShotRoutine?.stance,
      shot.duringShot?.backswingComplete,
      shot.duringShot?.holdFinish,
      shot.duringShot?.divotContact,
    ];
    const scored: number[] = ratings.map((r) =>
      r === 'Good' ? 100 : r === 'Okay' ? 50 : r === 'Ugly' ? 0 : 0
    );
    const validRatings = ratings.filter(Boolean).length;
    const ratingAvg = validRatings > 0 ? scored.reduce((a, b) => a + b, 0) / validRatings : 0;
    const ringScore = [100, 80, 40, 0][shot.shotOutcome?.ring ?? 3] ?? 0;
    return Math.round(ratingAvg * 0.7 + ringScore * 0.3);
  };

  const getSessionScore = (session: SessionGroup) => {
    if (!session.shots || session.shots.length === 0) return 0;
    return Math.round(session.shots.reduce((acc, s) => acc + computeQuickScore(s), 0) / session.shots.length);
  };

  if (loading || !student) {
    return (
      <View style={[styles.root, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={{ height: insets.top, backgroundColor: '#000000' }} />
      <ScreenHeader title={`${student.name}'s Profile`} />

      <ScrollView style={styles.scrollRoot} contentContainerStyle={styles.scrollContent}>
        {student && (
          <View style={styles.profileHeader}>
            <TouchableOpacity
              onPress={() => {
                setSelectedAvatar(student.avatarUri || 'avatar1');
                setIsEditingAvatar(true);
              }}
              activeOpacity={0.8}
            >
              <Image
                source={AVATAR_MAP[student.avatarUri] || AVATAR_MAP['avatar1']}
                style={styles.profileImage}
              />
              <View style={styles.editAvatarBadge}>
                <Text style={styles.editAvatarBadgeText}>✏️</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.nameRow}>
              <Text style={styles.profileName}>{student.name}</Text>
            </View>
          </View>
        )}

        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{sessions.length}</Text>
            <Text style={styles.statLabel}>Sessions</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{totalShots}</Text>
            <Text style={styles.statLabel}>Total Shots</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>
              {sessions.length > 0 
                ? Math.round(sessions.reduce((sum, s) => sum + getSessionScore(s), 0) / sessions.length) 
                : 0}
            </Text>
            <Text style={styles.statLabel}>Avg Score</Text>
          </View>
        </View>

        {/* Actions Section */}
        {canResume ? (
          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.startButton, { flex: 1, marginBottom: 0 }]} onPress={handleResumePractice} activeOpacity={0.8}>
              <Text style={styles.startButtonText}>Resume Session</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.startButton, styles.secondaryButton]} onPress={handleStartPractice} activeOpacity={0.8}>
              <Text style={[styles.startButtonText, styles.secondaryButtonText]}>New</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.startButton} onPress={handleStartPractice} activeOpacity={0.8}>
            <Text style={styles.startButtonText}>Start New Practice</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.sectionTitle}>Recent Sessions</Text>
        {sessions.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No sessions recorded yet.</Text>
            <Text style={styles.emptySubtext}>Tap the button above to begin.</Text>
          </View>
        ) : (
          sessions.map((session, index) => {
            const score = getSessionScore(session);
            const scoreColor = score >= 75 ? Colors.good : score >= 40 ? Colors.okay : Colors.ugly;
            
            return (
              <TouchableOpacity 
                key={session.sessionId} 
                style={styles.sessionCard}
                onPress={() => navigation.navigate('History', { studentId: student.id })}
                activeOpacity={0.7}
              >
                <View style={styles.sessionCardHeader}>
                  <Text style={styles.sessionDate}>{formatDate(session.timestamp)}</Text>
                  <View style={[styles.sessionScoreBadge, { backgroundColor: scoreColor + '22', borderColor: scoreColor }]}>
                    <Text style={[styles.sessionScoreText, { color: scoreColor }]}>{score}</Text>
                  </View>
                </View>
                <View style={styles.sessionCardFooter}>
                  <Text style={styles.sessionSubtitle}>Session #{sessions.length - index}</Text>
                  <Text style={styles.sessionCount}>{session.shots.length} {session.shots.length === 1 ? 'shot' : 'shots'}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        <TouchableOpacity style={styles.deleteButton} onPress={handleDeleteStudent} activeOpacity={0.8}>
          <Text style={styles.deleteButtonText}>Remove Student</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* Avatar fullscreen/edit modal */}
      {student && (
        <Modal visible={isEditingAvatar} transparent animationType="slide" onRequestClose={() => setIsEditingAvatar(false)}>
          <View style={styles.fullscreenBackdrop}>
            <View style={styles.avatarPickerSheet}>
              <Text style={styles.avatarPickerTitle}>Change Avatar</Text>
              <View style={styles.avatarGrid}>
                {AVATAR_OPTIONS.map((key) => (
                  <TouchableOpacity
                    key={key}
                    onPress={() => setSelectedAvatar(key)}
                    style={[styles.avatarOption, selectedAvatar === key && styles.avatarSelected]}
                  >
                    <Image source={AVATAR_MAP[key]} style={styles.avatarOptionImg} />
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.avatarPickerActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsEditingAvatar(false)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveAvatar}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scrollRoot: { flex: 1 },
  scrollContent: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: Spacing.xxxl },
  profileHeader: { alignItems: 'center', marginBottom: Spacing.md },
  profileImage: { width: 100, height: 100, borderRadius: 50, marginBottom: Spacing.sm, borderWidth: 3, borderColor: Colors.accent },
  editAvatarBadge: { position: 'absolute', bottom: Spacing.sm, right: 0, backgroundColor: Colors.accent, borderRadius: 12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  editAvatarBadgeText: { fontSize: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  profileName: { ...Typography.headingMedium, color: Colors.textPrimary },
  fullscreenBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  avatarPickerSheet: { backgroundColor: Colors.card, borderTopLeftRadius: BorderRadius.xl, borderTopRightRadius: BorderRadius.xl, padding: Spacing.xl, paddingBottom: Spacing.xxxl },
  avatarPickerTitle: { ...Typography.headingLarge, color: Colors.textPrimary, marginBottom: Spacing.lg, textAlign: 'center' },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: Spacing.sm, marginBottom: Spacing.lg },
  avatarOption: { width: '22%', aspectRatio: 1, borderRadius: BorderRadius.md, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' },
  avatarSelected: { borderColor: Colors.accent },
  avatarOptionImg: { width: '100%', height: '100%' },
  avatarPickerActions: { flexDirection: 'row', gap: Spacing.md },
  cancelBtn: { flex: 1, paddingVertical: Spacing.md, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelBtnText: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '700' },
  saveBtn: { flex: 1, paddingVertical: Spacing.md, borderRadius: BorderRadius.md, backgroundColor: Colors.accent, alignItems: 'center' },
  saveBtnText: { ...Typography.bodyMedium, color: '#000', fontWeight: '800' },
  statsContainer: { flexDirection: 'row', gap: Spacing.md },
  statBox: { flex: 1, backgroundColor: Colors.card, padding: Spacing.md, borderRadius: BorderRadius.md, alignItems: 'center', borderWidth: 1, borderColor: Colors.border, ...Shadow.small },
  statNumber: { ...Typography.headingLarge, color: Colors.accent },
  statLabel: { ...Typography.caption, color: Colors.textSecondary, marginTop: Spacing.xs },
  actionRow: { flexDirection: 'row', gap: Spacing.md },
  startButton: { backgroundColor: Colors.accent, paddingVertical: Spacing.md, paddingHorizontal: Spacing.xl, borderRadius: BorderRadius.lg, alignItems: 'center', justifyContent: 'center', ...Shadow.medium, marginBottom: Spacing.md },
  secondaryButton: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, marginLeft: Spacing.md },
  startButtonText: { ...Typography.bodyMedium, color: '#000', fontWeight: '800' },
  secondaryButtonText: { color: Colors.textPrimary },
  sectionTitle: { ...Typography.headingMedium, color: Colors.textPrimary, marginTop: Spacing.md, marginBottom: Spacing.xs },
  sessionCard: { backgroundColor: Colors.card, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border, ...Shadow.small },
  sessionCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sessionCardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionDate: { ...Typography.bodyLarge, color: Colors.textPrimary, fontWeight: '700' },
  sessionScoreBadge: { paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: BorderRadius.sm, borderWidth: 1 },
  sessionScoreText: { ...Typography.caption, fontWeight: '800' },
  sessionCount: { ...Typography.bodySmall, color: Colors.textSecondary, fontWeight: '600', backgroundColor: Colors.cardElevated, paddingHorizontal: 8, paddingVertical: 4, borderRadius: BorderRadius.full },
  sessionSubtitle: { ...Typography.bodyMedium, color: Colors.textSecondary, fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingVertical: Spacing.xxl },
  emptyText: { ...Typography.bodyLarge, color: Colors.textSecondary, marginBottom: Spacing.xs },
  emptySubtext: { ...Typography.bodySmall, color: Colors.textMuted },
  deleteButton: { backgroundColor: 'transparent', paddingVertical: Spacing.lg, borderRadius: BorderRadius.lg, alignItems: 'center', marginTop: Spacing.xl, borderWidth: 1, borderColor: Colors.ugly },
  deleteButtonText: { ...Typography.bodyLarge, color: Colors.ugly, fontWeight: '700' },
});

export default StudentProfileScreen;

