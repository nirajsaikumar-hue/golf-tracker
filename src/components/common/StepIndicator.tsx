// ─────────────────────────────────────────────
// StepIndicator — "Step X of 4" progress bar
// ─────────────────────────────────────────────
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';

interface Props {
  currentStep: number;
  totalSteps: number;
}

const STEP_LABELS = ['Intention', 'Pre-Shot', 'During', 'Outcome'];

const StepIndicator: React.FC<Props> = ({ currentStep, totalSteps }) => {
  return (
    <View style={styles.container}>
      <View style={styles.stepsRow}>
        {Array.from({ length: totalSteps }, (_, i) => {
          const step = i + 1;
          const isDone = step < currentStep;
          const isActive = step === currentStep;
          return (
            <React.Fragment key={step}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.circle,
                    isDone && styles.circleDone,
                    isActive && styles.circleActive,
                  ]}
                >
                  {isDone ? (
                    <Text style={styles.checkmark}>✓</Text>
                  ) : (
                    <Text
                      style={[
                        styles.circleText,
                        isActive && styles.circleTextActive,
                      ]}
                    >
                      {step}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    isDone && styles.stepLabelDone,
                    isActive && styles.stepLabelActive,
                  ]}
                >
                  {STEP_LABELS[i]}
                </Text>
              </View>
              {i < totalSteps - 1 && (
                <View
                  style={[
                    styles.connector,
                    step < currentStep && styles.connectorDone,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
      <Text style={styles.stepText}>
        Step {currentStep} of {totalSteps}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.card,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentGlow,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  circleDone: {
    borderColor: Colors.stepDone,
    backgroundColor: Colors.stepDone,
  },
  circleText: {
    ...Typography.label,
    color: Colors.textMuted,
  },
  circleTextActive: {
    color: Colors.accent,
    fontWeight: '700',
  },
  checkmark: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: '700',
  },
  connector: {
    height: 2,
    width: 40,
    backgroundColor: Colors.border,
    marginBottom: 20,
    marginHorizontal: 4,
  },
  connectorDone: {
    backgroundColor: Colors.stepDone,
  },
  stepLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  stepLabelActive: {
    color: Colors.accent,
    fontWeight: '600',
  },
  stepLabelDone: {
    color: Colors.stepDone,
  },
  stepText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: 6,
  },
});

export default StepIndicator;
