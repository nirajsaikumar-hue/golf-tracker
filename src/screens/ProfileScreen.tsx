import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList, Student } from '../types';
import { getStudents, saveStudent, generateId } from '../storage/SessionStorage';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../constants/theme';
import { useSession } from '../context/SessionContext';
import ScreenHeader from '../components/common/ScreenHeader';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Profile'>;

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

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { setActiveStudentId } = useSession();

  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  
  const [isAdding, setIsAdding] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('avatar1');

  const AVATAR_OPTIONS = Object.keys(AVATAR_MAP);

  const fetchStudents = async () => {
    setLoading(true);
    const storedStudents = await getStudents();
    setStudents(storedStudents);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      fetchStudents();
      setActiveStudentId(null);
    }, [])
  );

  const handleAddStudent = async () => {
    if (!editName.trim()) return;
    const newStudent: Student = {
      id: generateId(),
      name: editName.trim(),
      avatarUri: editAvatar,
    };
    await saveStudent(newStudent);
    setIsAdding(false);
    setEditName('');
    setEditAvatar('avatar1');
    fetchStudents();
  };

  const handleSelectStudent = (student: Student) => {
    setActiveStudentId(student.id);
    navigation.navigate('StudentProfile', { studentId: student.id });
  };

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
      <ScreenHeader title="My Students" hideMenu hideBackBtn showLogo />

      <ScrollView style={styles.scrollRoot} contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity style={styles.startButton} onPress={() => setIsAdding(true)} activeOpacity={0.8}>
          <Text style={styles.startButtonText}>+ Add New Student</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>All Students</Text>
        {students.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No students added yet.</Text>
            <Text style={styles.emptySubtext}>Tap the button above to add one.</Text>
          </View>
        ) : (
          students.map((student) => (
            <TouchableOpacity 
              key={student.id} 
              style={styles.sessionCard}
              onPress={() => handleSelectStudent(student)}
              activeOpacity={0.7}
            >
              <View style={styles.studentCardRow}>
                <Image 
                  source={AVATAR_MAP[student.avatarUri] || AVATAR_MAP['avatar1']} 
                  style={styles.studentCardAvatar} 
                />
                <Text style={styles.studentCardName}>{student.name}</Text>
                <Text style={styles.arrowIcon}>›</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <Modal visible={isAdding} transparent animationType="slide" onRequestClose={() => setIsAdding(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>New Student</Text>
            
            <Text style={styles.inputLabel}>Name</Text>
            <TextInput
              style={styles.textInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter student name"
              placeholderTextColor={Colors.textSecondary}
              maxLength={30}
            />

            <Text style={styles.inputLabel}>Choose Avatar</Text>
            <ScrollView style={{maxHeight: 200}}>
              <View style={styles.avatarGrid}>
                {AVATAR_OPTIONS.map((key) => (
                  <TouchableOpacity key={key} onPress={() => setEditAvatar(key)} style={[styles.avatarOption, editAvatar === key && styles.avatarSelected]}>
                    <Image source={AVATAR_MAP[key]} style={styles.avatarOptionImg} />
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, styles.modalBtnCancel]} onPress={() => setIsAdding(false)}>
                <Text style={styles.modalBtnTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.modalBtnSave]} onPress={handleAddStudent}>
                <Text style={styles.modalBtnTextSave}>Add Student</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scrollRoot: { flex: 1 },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  startButton: { backgroundColor: Colors.accent, paddingVertical: Spacing.lg, borderRadius: BorderRadius.lg, alignItems: 'center', marginBottom: Spacing.xl, ...Shadow.medium },
  startButtonText: { ...Typography.bodyLarge, color: '#000', fontWeight: '800' },
  sectionTitle: { ...Typography.headingMedium, color: Colors.textPrimary, marginBottom: Spacing.md },
  sessionCard: { backgroundColor: Colors.card, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.border, ...Shadow.small },
  studentCardRow: { flexDirection: 'row', alignItems: 'center' },
  studentCardAvatar: { width: 50, height: 50, borderRadius: 25, marginRight: Spacing.md, borderWidth: 2, borderColor: Colors.accent },
  studentCardName: { flex: 1, ...Typography.headingMedium, color: Colors.textPrimary },
  arrowIcon: { fontSize: 24, color: Colors.textSecondary },
  emptyState: { alignItems: 'center', paddingVertical: Spacing.xxl },
  emptyText: { ...Typography.bodyLarge, color: Colors.textSecondary, marginBottom: Spacing.xs },
  emptySubtext: { ...Typography.bodySmall, color: Colors.textMuted },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.card, borderTopLeftRadius: BorderRadius.xl, borderTopRightRadius: BorderRadius.xl, padding: Spacing.xl, paddingBottom: Spacing.xxxl },
  modalTitle: { ...Typography.headingLarge, color: Colors.textPrimary, marginBottom: Spacing.lg },
  inputLabel: { ...Typography.bodyMedium, color: Colors.textSecondary, marginBottom: Spacing.sm },
  textInput: { backgroundColor: Colors.background, color: Colors.textPrimary, borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, padding: Spacing.md, ...Typography.bodyLarge, marginBottom: Spacing.lg },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: Spacing.xl },
  avatarOption: { width: '23%', aspectRatio: 1, marginBottom: 10, borderRadius: BorderRadius.md, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' },
  avatarSelected: { borderColor: Colors.accent },
  avatarOptionImg: { width: '100%', height: '100%' },
  modalActions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
  modalBtn: { flex: 1, paddingVertical: Spacing.md, borderRadius: BorderRadius.md, alignItems: 'center' },
  modalBtnCancel: { backgroundColor: Colors.border },
  modalBtnSave: { backgroundColor: Colors.accent },
  modalBtnTextCancel: { ...Typography.bodyLarge, fontWeight: '700', color: Colors.textPrimary },
  modalBtnTextSave: { ...Typography.bodyLarge, fontWeight: '700', color: '#000' },
});

export default ProfileScreen;

