import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '../types';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../constants/theme';
import SummaryRow from '../components/common/SummaryRow';
import TargetDiagram from '../components/target/TargetDiagram';
import ScreenHeader from '../components/common/ScreenHeader';

type Nav = NativeStackNavigationProp<RootStackParamList, 'SessionDetail'>;
type Route = RouteProp<RootStackParamList, 'SessionDetail'>;

const SessionDetailScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { session } = route.params;

  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const insets = useSafeAreaInsets();

  const { shotIntention, preShotRoutine, duringShot, shotOutcome } = session;

  return (
    <View style={styles.root}>
      {/* Black status bar strip */}
      <View style={{ height: insets.top, backgroundColor: '#000000' }} />

      {/* Header */}
      <ScreenHeader title="Shot Details" hideMenu />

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
            readOnly={true}
          />
        </View>

        {/* BOTTOM/LEFT: Summary card */}
        <View style={[styles.leftPanel, { flex: isLandscape ? 1 : undefined }]}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryIcon}>📋</Text>
              <Text style={styles.summaryTitle}>Shot Record</Text>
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

            {/* Outcome */}
            <Text style={[styles.sectionLabel, { marginTop: Spacing.md }]}>OUTCOME</Text>
            <SummaryRow label="Direction" value={shotOutcome.outcomeDirection || '—'} type="accent" />
            <SummaryRow
              label="Accuracy"
              value={
                shotOutcome.ring === 0
                  ? 'Center (Perfect)'
                  : shotOutcome.ring === 1
                  ? 'Ring 1 (Very Close)'
                  : shotOutcome.ring === 2
                  ? 'Ring 2 (Acceptable)'
                  : shotOutcome.ring === 3
                  ? 'Ring 3 (Poor Miss)'
                  : '—'
              }
            />
          </View>

          {/* Back Button at bottom */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <Text style={styles.backButtonText}>Back to History</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  leftPanel: {},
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
  backButton: {
    backgroundColor: Colors.accent,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    marginTop: Spacing.xl,
    ...Shadow.small,
  },
  backButtonText: {
    ...Typography.headingSmall,
    color: '#000000',
    fontWeight: '700',
  },
});

export default SessionDetailScreen;
