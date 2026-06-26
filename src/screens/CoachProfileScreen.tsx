import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Image, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../constants/theme';
import { getStudents, getSessionsForStudent, deleteStudent } from '../storage/SessionStorage';
import { Student } from '../types';
import ScreenHeader from '../components/common/ScreenHeader';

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

const CoachProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [studentCount, setStudentCount] = useState(0);
  const [totalShots, setTotalShots] = useState(0);
  const [students, setStudents] = useState<Student[]>([]);
  const [showStudents, setShowStudents] = useState(false);
  const [search, setSearch] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    const sts = await getStudents();
    setStudents(sts);
    setStudentCount(sts.length);

    let shots = 0;
    for (const student of sts) {
      const sessions = await getSessionsForStudent(student.id);
      shots += sessions.length;
    }
    setTotalShots(shots);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [])
  );

  const handleDelete = (student: Student) => {
    Alert.alert(
      'Delete Student Profile',
      `Are you sure you want to delete ${student.name}'s profile? This will also delete all their practice sessions.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteStudent(student.id);
            fetchStats();
          },
        },
      ]
    );
  };

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <View style={[styles.root, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={{ height: insets.top, backgroundColor: '#000000' }} />
      <ScreenHeader title="Coach Profile" hideMenu />

      <ScrollView style={styles.scrollRoot} contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarIcon}>⛳</Text>
          </View>
          <Text style={styles.profileName}>Coach</Text>
          <Text style={styles.profileRole}>Head Instructor</Text>
        </View>

        <Text style={styles.sectionTitle}>Overview</Text>

        <View style={styles.statsContainer}>
          <TouchableOpacity
            style={[styles.statBox, showStudents && styles.statBoxActive]}
            onPress={() => setShowStudents(!showStudents)}
            activeOpacity={0.7}
          >
            <Text style={styles.statNumber}>{studentCount}</Text>
            <Text style={styles.statLabel}>Total Students</Text>
            <Text style={styles.statHint}>Tap to view list {showStudents ? '▼' : '▶'}</Text>
          </TouchableOpacity>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{totalShots}</Text>
            <Text style={styles.statLabel}>Total Shots Recorded</Text>
          </View>
        </View>

        {/* Collapsible Student List */}
        {showStudents && (
          <View style={styles.studentListContainer}>
            <Text style={styles.listTitle}>Student Directory</Text>
            
            {/* Search Input */}
            <View style={styles.searchBarRow}>
              <Text style={{ fontSize: 16 }}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search students..."
                placeholderTextColor={Colors.textMuted}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Text style={styles.clearBtn}>✕</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Students List */}
            {filteredStudents.length === 0 ? (
              <Text style={styles.emptyText}>No matching students found.</Text>
            ) : (
              filteredStudents.map(student => (
                <View key={student.id} style={styles.studentRow}>
                  <Image
                    source={AVATAR_MAP[student.avatarUri] || AVATAR_MAP['avatar1']}
                    style={styles.studentAvatar}
                  />
                  <Text style={styles.studentName}>{student.name}</Text>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(student)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.deleteBtnText}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scrollRoot: { flex: 1 },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  profileHeader: { alignItems: 'center', marginBottom: Spacing.xxl, marginTop: Spacing.xl },
  avatarPlaceholder: { width: 120, height: 120, borderRadius: 60, backgroundColor: Colors.cardElevated, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.md, borderWidth: 3, borderColor: Colors.accent, ...Shadow.medium },
  avatarIcon: { fontSize: 60 },
  profileName: { ...Typography.displayMedium, color: Colors.textPrimary },
  profileRole: { ...Typography.bodyLarge, color: Colors.textSecondary, marginTop: Spacing.xs },
  sectionTitle: { ...Typography.headingMedium, color: Colors.textPrimary, marginBottom: Spacing.md },
  statsContainer: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.lg },
  statBox: { flex: 1, backgroundColor: Colors.card, padding: Spacing.lg, borderRadius: BorderRadius.lg, alignItems: 'center', borderWidth: 1, borderColor: Colors.border, ...Shadow.small },
  statBoxActive: { borderColor: Colors.accent, borderWidth: 1.5, backgroundColor: Colors.accentGlow },
  statNumber: { ...Typography.displayLarge, color: Colors.accent },
  statLabel: { ...Typography.bodyMedium, color: Colors.textSecondary, marginTop: Spacing.xs, textAlign: 'center', fontWeight: '600' },
  statHint: { ...Typography.caption, color: Colors.textMuted, marginTop: Spacing.xs },
  
  // Student List Styles
  studentListContainer: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.small,
  },
  listTitle: {
    ...Typography.headingMedium,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  searchInput: { flex: 1, ...Typography.bodyMedium, color: Colors.textPrimary },
  clearBtn: { fontSize: 14, color: Colors.textMuted, padding: 4 },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardElevated,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  studentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.accent,
  },
  studentName: {
    flex: 1,
    ...Typography.bodyLarge,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  deleteBtn: {
    padding: Spacing.sm,
    backgroundColor: Colors.uglyBg,
    borderRadius: BorderRadius.sm,
  },
  deleteBtnText: {
    fontSize: 16,
  },
  emptyText: {
    ...Typography.bodyMedium,
    color: Colors.textMuted,
    textAlign: 'center',
    marginVertical: Spacing.md,
  },
});

export default CoachProfileScreen;
