import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, ActivityIndicator, useWindowDimensions, TouchableOpacity } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList, Direction, Ring } from '../types';
import { useSession } from '../context/SessionContext';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../constants/theme';
import NavButtons from '../components/common/NavButtons';
import SummaryRow from '../components/common/SummaryRow';
import TargetDiagram from '../components/target/TargetDiagram';
import ScreenHeader from '../components/common/ScreenHeader';
import { getSessions } from '../storage/SessionStorage';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Screen4'>;

const Screen4_ShotOutcome: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const {
    shotIntention,
    preShotRoutine,
    duringShot,
    shotOutcome,
    updateShotOutcome,
    setCurrentStep,
    submitSession,
    resetSession,
    currentSessionId,
  } = useSession();

  const [loading, setLoading] = useState(false);
  const [previousImpactPoints, setPreviousImpactPoints] = useState<{ x: number; y: number }[]>([]);
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      const loadPrevShots = async () => {
        if (!currentSessionId) return;
        const all = await getSessions();
        const sessionShots = all.filter(s => s.sessionId === currentSessionId);
        const points = sessionShots
          .map(s => s.shotOutcome.impactPoint)
          .filter((p): p is { x: number; y: number } => p !== undefined && p !== null);
        setPreviousImpactPoints(points);
      };
      loadPrevShots();
    }, [currentSessionId])
  );

  const validate = (): boolean => {
    if (!shotOutcome.outcomeDirection || shotOutcome.ring === null) {
      Alert.alert('Incomplete', 'Please tap a zone and select a ring on the target diagram.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const saved = await submitSession();
      // Auto-increment shot number; if > 12, reset shot number to 1 and start next session
      const nextShot = (saved.shotIntention.shotNumber ?? 1) + 1;
      if (nextShot > 12) {
        resetSession(1, true); // newSession = true starts a fresh sessionId
        Alert.alert(
          'Session Completed',
          `You have completed all 12 shots! Starting Session ${(saved.sessionNumber ?? 1) + 1}.`,
          [{ text: 'OK' }]
        );
      } else {
        resetSession(nextShot, false, saved.sessionId);
      }
      setCurrentStep(1);
      navigation.navigate('Screen1');
    } catch (err) {
      Alert.alert('Error', 'Failed to save session. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrev = () => {
    setCurrentStep(3);
    navigation.goBack();
  };

  return (
    <View style={styles.root}>
      {/* Black status bar strip */}
      <View style={{ height: insets.top, backgroundColor: '#000000' }} />

      {/* Header */}
      <ScreenHeader title="Shot Outcome" hideBackBtn />

      {/* Content: Target Top (or Right), Summary Bottom (or Left) */}
      <ScrollView
        style={styles.scrollRoot}
        contentContainerStyle={[
          styles.scrollContent,
          { flexDirection: isLandscape ? 'row-reverse' : 'column' }
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* TOP/RIGHT: Target diagram */}
        <View style={[
          styles.rightPanel,
          {
            width: isLandscape ? 340 : '100%',
            alignItems: 'center',
            marginBottom: isLandscape ? 0 : Spacing.xl
          }
        ]}>
           <TargetDiagram
            selectedDirection={shotOutcome.outcomeDirection}
            selectedRing={shotOutcome.ring}
            impactPoint={shotOutcome.impactPoint}
            onDirectionChange={(d: Direction) => updateShotOutcome({ outcomeDirection: d })}
            onRingChange={(r: Ring) => updateShotOutcome({ ring: r })}
            onImpactPointChange={(point: { x: number; y: number }) => updateShotOutcome({ impactPoint: point })}
            previousImpactPoints={previousImpactPoints}
          />
        </View>

        {/* BOTTOM/LEFT: Summary card */}
        <View style={[styles.leftPanel, { flex: isLandscape ? 1 : undefined }]}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryIcon}>📋</Text>
              <Text style={styles.summaryTitle}>Session Summary</Text>
            </View>

            {/* Shot Info */}
            <Text style={styles.sectionLabel}>SHOT DETAILS</Text>
            <SummaryRow label="Shot Number" value={"#" + shotIntention.shotNumber} type="accent" />
            <SummaryRow label="Target Distance" value={(shotIntention.targetDistance ?? '—') + " yds"} />
            <SummaryRow label="Club" value={shotIntention.club || '—'} />

            {/* Pre-shot */}
            <Text style={[styles.sectionLabel, { marginTop: Spacing.md }]}>PRE-SHOT ROUTINE</Text>
            <SummaryRow label="Grip" value={preShotRoutine.grip} type="rating" />
            <SummaryRow label="Alignment" value={preShotRoutine.alignment} type="rating" />
            <SummaryRow label="Stance" value={preShotRoutine.stance} type="rating" />

            {/* During */}
            <Text style={[styles.sectionLabel, { marginTop: Spacing.md }]}>DURING THE SHOT</Text>
            <SummaryRow label="Backswing" value={duringShot.backswingComplete} type="rating" />
            <SummaryRow label="Hold Finish" value={duringShot.holdFinish} type="rating" />
            <SummaryRow label="Divot / Contact" value={duringShot.divotContact} type="rating" />

            {/* Outcome selected so far */}
            {shotOutcome.outcomeDirection && (
              <>
                <Text style={[styles.sectionLabel, { marginTop: Spacing.md }]}>OUTCOME</Text>
                <SummaryRow label="Direction" value={shotOutcome.outcomeDirection} type="accent" />
                <SummaryRow
                  label="Accuracy"
                  value={
                    shotOutcome.ring === 0
                      ? 'Center (Perfect)'
                      : shotOutcome.ring === 1
                      ? 'Ring 1 (Very Close)'
                      : shotOutcome.ring === 2
                      ? 'Ring 2 (Acceptable)'
                      : 'Ring 3 (Poor Miss)'
                  }
                />
              </>
            )}
          </View>
        </View>
      </ScrollView>

      <NavButtons
        onPrevious={handlePrev}
        onSubmit={handleSubmit}
        isLastStep
        isLoading={loading}
        nextDisabled={!shotOutcome.outcomeDirection || shotOutcome.ring === null}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollRoot: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  leftPanel: {
    // Layout dynamic based on flex parameter inline
  },
  summaryCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.medium,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  summaryIcon: {
    fontSize: 22,
  },
  summaryTitle: {
    ...Typography.headingMedium,
    color: Colors.textPrimary,
  },
  sectionLabel: {
    ...Typography.caption,
    color: Colors.accent,
    letterSpacing: 1.5,
    fontWeight: '700',
    marginBottom: Spacing.xs,
    marginTop: Spacing.xs,
  },
  rightPanel: {
    justifyContent: 'center',
  },
});

export default Screen4_ShotOutcome;
