// ─────────────────────────────────────────────
// NavButtons — Previous / Next / Submit
// ─────────────────────────────────────────────
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../../constants/theme';

interface Props {
  onPrevious?: () => void;
  onNext?: () => void;
  onSubmit?: () => void;
  isFirstStep?: boolean;
  isLastStep?: boolean;
  isLoading?: boolean;
  nextDisabled?: boolean;
}

const NavButtons: React.FC<Props> = ({
  onPrevious,
  onNext,
  onSubmit,
  isFirstStep = false,
  isLastStep = false,
  isLoading = false,
  nextDisabled = false,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[
      styles.container,
      { paddingBottom: Math.max(insets.bottom, Spacing.md) }
    ]}>
      {/* Previous */}
      {!isFirstStep ? (
        <TouchableOpacity style={styles.prevButton} onPress={onPrevious} activeOpacity={0.75}>
          <Text style={styles.prevIcon}>←</Text>
          <Text style={styles.prevText}>Previous</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.placeholder} />
      )}

      {/* Next / Submit */}
      {isLastStep ? (
        <TouchableOpacity
          style={[styles.nextButton, styles.submitButton, nextDisabled && styles.disabledButton]}
          onPress={onSubmit}
          activeOpacity={0.8}
          disabled={isLoading || nextDisabled}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.background} size="small" />
          ) : (
            <>
              <Text style={styles.nextText}>Submit Session</Text>
              <Text style={styles.nextIcon}>🏌️</Text>
            </>
          )}
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={[styles.nextButton, nextDisabled && styles.disabledButton]}
          onPress={onNext}
          activeOpacity={0.8}
          disabled={nextDisabled}
        >
          <Text style={styles.nextText}>Next</Text>
          <Text style={styles.nextIcon}>→</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  placeholder: {
    width: 120,
  },
  prevButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: 8,
  },
  prevIcon: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  prevText: {
    ...Typography.headingSmall,
    color: Colors.textSecondary,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: 8,
    ...Shadow.accent,
  },
  submitButton: {
    backgroundColor: Colors.gold,
    shadowColor: Colors.gold,
  },
  disabledButton: {
    opacity: 0.4,
  },
  nextText: {
    ...Typography.headingSmall,
    color: Colors.background,
    fontWeight: '700',
  },
  nextIcon: {
    fontSize: 16,
  },
});

export default NavButtons;
