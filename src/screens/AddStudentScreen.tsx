import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../constants/theme';
import { saveStudent, generateId, getStudents } from '../storage/SessionStorage';
import { Student } from '../types';
import ScreenHeader from '../components/common/ScreenHeader';

const AddStudentScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [existingStudents, setExistingStudents] = useState<Student[]>([]);
  const [showDuplicates, setShowDuplicates] = useState(false);

  useEffect(() => {
    getStudents().then(setExistingStudents);
  }, []);

  // Fuzzy match — show suggestions when at least 2 chars typed
  const matches = name.trim().length >= 2
    ? existingStudents.filter(s =>
        s.name.toLowerCase().includes(name.toLowerCase())
      )
    : [];

  const isDuplicate = existingStudents.some(
    s => s.name.trim().toLowerCase() === name.trim().toLowerCase()
  );

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a student name.');
      return;
    }

    if (isDuplicate) {
      Alert.alert(
        'Duplicate Student',
        `A student named "${name.trim()}" already exists. Please use a different name or select the existing student.`,
        [{ text: 'OK' }]
      );
      return;
    }

    setSaving(true);
    const newStudent: Student = {
      id: generateId(),
      name: name.trim(),
      avatarUri: '',
    };

    try {
      await saveStudent(newStudent);
      setName('');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to add student');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={{ height: insets.top, backgroundColor: '#000000' }} />
      <ScreenHeader title="Add Student" />

      <View style={styles.content}>
        <Text style={styles.label}>STUDENT NAME</Text>

        <View style={[styles.inputContainer, isDuplicate && styles.inputDuplicate]}>
          <TextInput
            style={styles.input}
            placeholder="e.g. John Doe"
            placeholderTextColor={Colors.textMuted}
            value={name}
            onChangeText={t => {
              setName(t);
              setShowDuplicates(true);
            }}
            autoFocus
          />
          {isDuplicate && (
            <Text style={styles.duplicateIcon}>⚠️</Text>
          )}
        </View>

        {/* Duplicate warning */}
        {isDuplicate && (
          <View style={styles.warningBanner}>
            <Text style={styles.warningText}>
              ⚠️ A student with this name already exists.
            </Text>
          </View>
        )}

        {/* Matching suggestions to prevent duplicates */}
        {showDuplicates && matches.length > 0 && !isDuplicate && (
          <View style={styles.suggestionBox}>
            <Text style={styles.suggestionTitle}>Existing students with similar names:</Text>
            {matches.map(student => (
              <View key={student.id} style={styles.matchRow}>
                <View style={styles.matchAvatar}>
                  <Text style={styles.matchAvatarText}>{student.name.charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={styles.matchName}>{student.name}</Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={[styles.saveBtn, isDuplicate && { opacity: 0.5 }]}
          onPress={handleSave}
          disabled={saving || isDuplicate}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.saveBtnText}>➕ Save Student</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.xl, gap: Spacing.md },
  label: { ...Typography.caption, color: Colors.accent, fontWeight: '700', letterSpacing: 1.5 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  inputDuplicate: { borderColor: Colors.ugly },
  input: {
    flex: 1,
    ...Typography.bodyLarge,
    color: Colors.textPrimary,
  },
  duplicateIcon: { fontSize: 20 },
  warningBanner: {
    backgroundColor: Colors.uglyBg,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.ugly + '55',
  },
  warningText: { ...Typography.bodySmall, color: Colors.ugly, fontWeight: '600' },
  suggestionBox: {
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  suggestionTitle: { ...Typography.caption, color: Colors.textMuted, fontWeight: '600', marginBottom: 4 },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  matchAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.accent + '22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchAvatarText: { ...Typography.label, color: Colors.accent, fontWeight: '800' },
  matchName: { ...Typography.bodyMedium, color: Colors.textPrimary },
  saveBtn: {
    backgroundColor: Colors.accent,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.small,
    marginTop: Spacing.sm,
  },
  saveBtnText: { ...Typography.bodyMedium, color: '#000', fontWeight: '800' },
});

export default AddStudentScreen;
