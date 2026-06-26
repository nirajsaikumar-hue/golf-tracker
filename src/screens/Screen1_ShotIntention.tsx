import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Keyboard,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList, Student } from '../types';
import { useSession } from '../context/SessionContext';
import { CLUB_CATEGORIES } from '../constants/clubs';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../constants/theme';
import NavButtons from '../components/common/NavButtons';
import CustomDropdown from '../components/common/CustomDropdown';
import ScreenHeader from '../components/common/ScreenHeader';
import { getStudents, getSessionsForStudent, saveStudent, generateId } from '../storage/SessionStorage';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Screen1'>;

const Screen1_ShotIntention: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const {
    shotIntention,
    updateShotIntention,
    setCurrentStep,
    activeStudentId,
    setActiveStudentId,
    resetSession,
  } = useSession();

  const [errors, setErrors] = useState<{ distance?: string; club?: string; student?: string }>({});
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  // Search state
  const [studentSearch, setStudentSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const insets = useSafeAreaInsets();
  const activeStudent = students.find(s => s.id === activeStudentId) ?? null;

  useFocusEffect(
    React.useCallback(() => {
      const loadStudents = async () => {
        setLoading(true);
        const st = await getStudents();
        setStudents(st);
        // Auto-select if only one student and none is active
        if (st.length === 1 && !activeStudentId) {
          const student = st[0];
          setActiveStudentId(student.id);
          // Load their history to resume from correct shot number
          try {
            const past = await getSessionsForStudent(student.id);
            if (past.length > 0) {
              const lastShot = past.reduce((max, s) => Math.max(max, s.shotIntention.shotNumber ?? 0), 0);
              const lastSession = [...past].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
              let nextShotNum = lastShot + 1;
              let startNew = false;
              if (nextShotNum > 12) {
                nextShotNum = 1;
                startNew = true;
              }
              resetSession(nextShotNum, startNew);
              updateShotIntention({
                targetDistance: lastSession.shotIntention.targetDistance,
                club: lastSession.shotIntention.club,
              });
            }
          } catch { /* keep defaults */ }
        }
        setLoading(false);
      };
      loadStudents();
    }, [activeStudentId, setActiveStudentId])
  );

  // Sync search text when active student changes (e.g. auto-selected)
  useEffect(() => {
    if (activeStudent) {
      setStudentSearch(activeStudent.name);
      setShowSuggestions(false);
    }
  }, [activeStudent?.id]);

  // Only filter when there is text; never show unfiltered full list
  const filteredStudents = studentSearch.trim().length > 0
    ? students.filter(s =>
        s.name.toLowerCase().includes(studentSearch.toLowerCase())
      )
    : [];

  const flattenedClubs = CLUB_CATEGORIES.flatMap(category => [
    { label: category.name, isHeader: true },
    ...category.clubs.map(club => ({ label: club }))
  ]);

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!activeStudentId) e.student = 'Please select a student';
    if (!shotIntention.targetDistance || shotIntention.targetDistance <= 0) e.distance = 'Target distance is required';
    if (!shotIntention.club) e.club = 'Club selection is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      setCurrentStep(2);
      navigation.navigate('Screen2');
    }
  };

  const selectStudent = async (student: Student) => {
    setActiveStudentId(student.id);
    setStudentSearch(student.name);
    setShowSuggestions(false);
    Keyboard.dismiss();
    if (errors.student) setErrors(e => ({ ...e, student: undefined }));

    // Load this student's past sessions and resume from their last shot + 1
    try {
      const pastSessions = await getSessionsForStudent(student.id);
      if (pastSessions.length > 0) {
        const lastShot = pastSessions.reduce(
          (max, s) => Math.max(max, s.shotIntention.shotNumber ?? 0),
          0
        );
        // Also carry over the last distance + club used for this student
        const lastSession = pastSessions.sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        )[0];
        let nextShotNum = lastShot + 1;
        let startNew = false;
        if (nextShotNum > 12) {
          nextShotNum = 1;
          startNew = true;
        }
        resetSession(
          nextShotNum,
          startNew,
        );
        // Override distance + club with this student's last values
        updateShotIntention({
          targetDistance: lastSession.shotIntention.targetDistance,
          club: lastSession.shotIntention.club,
        });
      } else {
        // Brand new student — start from shot 1 with clean slate
        resetSession(1, true);
      }
    } catch {
      // Fallback: just set student, don't reset anything
    }
  };

  const closeSuggestions = () => {
    setShowSuggestions(false);
    Keyboard.dismiss();
  };

  const handleSearchBlur = () => {
    // Delay closing so a tap on a suggestion item can fire first
    blurTimeoutRef.current = setTimeout(() => {
      setShowSuggestions(false);
    }, 200);
  };

  const handleSuggestionPress = (student: Student) => {
    // Cancel the blur close so the selection registers cleanly
    if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
    selectStudent(student);
  };

  const handleHeaderOrInlineAdd = async () => {
    const nameToUse = studentSearch.trim();
    if (!nameToUse) {
      // If empty, navigate to full AddStudent screen
      navigation.navigate('AddStudent');
      return;
    }

    const isDuplicate = students.some(
      s => s.name.toLowerCase() === nameToUse.toLowerCase()
    );

    if (isDuplicate) {
      Alert.alert(
        'Student Exists',
        `A student named "${nameToUse}" already exists. Selecting them instead.`,
        [
          {
            text: 'OK',
            onPress: () => {
              const existing = students.find(
                s => s.name.toLowerCase() === nameToUse.toLowerCase()
              );
              if (existing) selectStudent(existing);
            }
          }
        ]
      );
      return;
    }

    const newStudent: Student = {
      id: generateId(),
      name: nameToUse,
      avatarUri: 'avatar1',
    };

    try {
      await saveStudent(newStudent);
      const st = await getStudents();
      setStudents(st);
      await selectStudent(newStudent);
      Keyboard.dismiss();
    } catch (error) {
      Alert.alert('Error', 'Failed to add student');
    }
  };

  if (loading) {
    return (
      <View style={[styles.root, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <View style={{ height: insets.top, backgroundColor: '#000000' }} />
      <ScreenHeader title="Shot Intention" hideBackBtn />

      <ScrollView
        style={styles.scrollRoot}
        contentContainerStyle={[styles.scrollContent, {
          paddingLeft: Math.max(insets.left, Spacing.lg),
          paddingRight: Math.max(insets.right, Spacing.lg),
        }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Student Section ─────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>STUDENT</Text>

          {/* Active student card */}
          {activeStudent && !showSuggestions && (
            <View style={styles.activeStudentCard}>
              <View style={styles.studentAvatar}>
                <Text style={styles.studentAvatarText}>{activeStudent.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.activeStudentName}>{activeStudent.name}</Text>
                <Text style={styles.activeStudentSub}>Shot #{shotIntention.shotNumber} · Session active</Text>
              </View>
              <TouchableOpacity
                style={styles.changeStudentBtn}
                onPress={() => {
                  setStudentSearch('');
                  setShowSuggestions(true);
                }}
              >
                <Text style={styles.changeStudentText}>Change</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Search bar — shown when no active student OR changing */}
          {(!activeStudent || showSuggestions) && (
            <View>
              <View style={[styles.searchBar, errors.student && { borderColor: Colors.ugly }]}>
                <Text style={styles.searchIconText}>🔍</Text>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search or type name to add..."
                  placeholderTextColor={Colors.textMuted}
                  value={studentSearch}
                  autoFocus={showSuggestions}
                  onChangeText={t => {
                    setStudentSearch(t);
                    setShowSuggestions(t.length > 0);
                    if (t.length === 0) setActiveStudentId(null);
                  }}
                  onFocus={() => {
                    if (studentSearch.length > 0) setShowSuggestions(true);
                  }}
                  onBlur={handleSearchBlur}
                />
                {studentSearch.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      setStudentSearch('');
                      setActiveStudentId(null);
                      setShowSuggestions(false);
                    }}
                  >
                    <Text style={styles.clearIcon}>✕</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.searchAddBtn}
                  onPress={handleHeaderOrInlineAdd}
                  activeOpacity={0.7}
                >
                  <Text style={styles.searchAddBtnText}>➕ Add</Text>
                </TouchableOpacity>
              </View>

              {/* Suggestions — only shown when there is typed text */}
              {showSuggestions && filteredStudents.length > 0 && (
                <View style={styles.suggestionList}>
                  {filteredStudents.map(student => (
                    <TouchableOpacity
                      key={student.id}
                      style={styles.suggestionItem}
                      onPress={() => handleSuggestionPress(student)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.suggestionAvatar}>
                        <Text style={styles.studentAvatarText}>{student.name.charAt(0).toUpperCase()}</Text>
                      </View>
                      <Text style={styles.suggestionName}>{student.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* No results */}
              {showSuggestions && studentSearch.length > 0 && filteredStudents.length === 0 && (
                <TouchableOpacity
                  style={styles.noResults}
                  onPress={handleHeaderOrInlineAdd}
                  activeOpacity={0.7}
                >
                  <Text style={styles.noResultsText}>
                    No student found. Tap here to add "{studentSearch.trim()}"
                  </Text>
                </TouchableOpacity>
              )}

              {errors.student && <Text style={styles.errorText}>{errors.student}</Text>}
            </View>
          )}
        </View>

        {/* ── Shot Number ─────────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>SHOT NUMBER</Text>
          <View style={styles.stepper}>
            <TouchableOpacity
              style={[styles.stepperBtn, { opacity: 0.3 }]}
              disabled={true}
              activeOpacity={0.7}
            >
              <Text style={styles.stepperBtnText}>−</Text>
            </TouchableOpacity>
            <View style={styles.stepperValue}>
              <Text style={styles.stepperNumber}>{shotIntention.shotNumber}</Text>
            </View>
            <TouchableOpacity
              style={[styles.stepperBtn, { opacity: 0.3 }]}
              disabled={true}
              activeOpacity={0.7}
            >
              <Text style={styles.stepperBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Target Distance ─────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>TARGET DISTANCE (yards)</Text>
          <TextInput
            style={[styles.textInput, errors.distance ? styles.inputError : null]}
            placeholderTextColor={Colors.textMuted}
            placeholder="e.g. 150"
            keyboardType="numeric"
            value={shotIntention.targetDistance?.toString() ?? ''}
            onChangeText={t => {
              const n = parseInt(t, 10);
              updateShotIntention({ targetDistance: isNaN(n) ? null : n });
              if (errors.distance) setErrors(e => ({ ...e, distance: undefined }));
            }}
          />
          {errors.distance ? <Text style={styles.errorText}>{errors.distance}</Text> : null}
        </View>

        {/* ── Club Selection ─────────────────────── */}
        <CustomDropdown
          label="CLUB SELECTION"
          placeholder="Choose a club…"
          value={shotIntention.club}
          options={flattenedClubs}
          onChange={v => {
            updateShotIntention({ club: v });
            if (errors.club) setErrors(e => ({ ...e, club: undefined }));
          }}
          error={errors.club}
        />
      </ScrollView>

      <NavButtons
        onNext={handleNext}
        nextDisabled={!activeStudentId || !shotIntention.club || !shotIntention.targetDistance}
        isFirstStep
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scrollRoot: { flex: 1 },
  scrollContent: { padding: Spacing.lg, paddingBottom: 120, gap: Spacing.xl },
  fieldGroup: {},
  fieldLabel: {
    ...Typography.caption,
    color: Colors.accent,
    letterSpacing: 1.5,
    fontWeight: '700',
    marginBottom: Spacing.xs,
  },
  // Active student card
  activeStudentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.accent,
    gap: Spacing.md,
    ...Shadow.small,
  },
  studentAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accent + '33',
    borderWidth: 2,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentAvatarText: { ...Typography.headingSmall, color: Colors.accent, fontWeight: '800' },
  activeStudentName: { ...Typography.bodyLarge, color: Colors.textPrimary, fontWeight: '700' },
  activeStudentSub: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  changeStudentBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cardElevated,
  },
  changeStudentText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  // Search bar
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    zIndex: 20,
  },
  searchIconText: { fontSize: 16 },
  searchInput: { flex: 1, ...Typography.bodyLarge, color: Colors.textPrimary },
  clearIcon: { fontSize: 14, color: Colors.textMuted, padding: 4 },
  searchAddBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    marginLeft: Spacing.xs,
  },
  searchAddBtnText: {
    ...Typography.bodyMedium,
    color: '#000000',
    fontWeight: '700',
  },
  // Suggestions
  suggestionList: {
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 4,
    overflow: 'hidden',
    ...Shadow.medium,
    zIndex: 20,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    gap: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  suggestionAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.accent + '22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionName: { ...Typography.bodyLarge, color: Colors.textPrimary, fontWeight: '600' },
  noResults: {
    padding: Spacing.md,
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 4,
  },
  noResultsText: { ...Typography.bodyMedium, color: Colors.textSecondary, textAlign: 'center' },
  errorText: { ...Typography.caption, color: Colors.ugly, marginTop: Spacing.xs },
  // Form fields
  textInput: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    ...Typography.bodyLarge,
    color: Colors.textPrimary,
  },
  inputError: { borderColor: Colors.ugly },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepperBtn: {
    width: 48,
    height: 48,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: { ...Typography.headingLarge, color: Colors.textPrimary },
  stepperValue: { width: 80, alignItems: 'center', justifyContent: 'center' },
  stepperNumber: { ...Typography.displayLarge, color: Colors.textPrimary },
});

export default Screen1_ShotIntention;
