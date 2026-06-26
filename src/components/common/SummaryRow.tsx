// ─────────────────────────────────────────────
// SummaryRow — Label + value row for review card
// ─────────────────────────────────────────────
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';
import { Rating } from '../../types';

interface Props {
  label: string;
  value: string | number | null;
  type?: 'default' | 'rating' | 'accent';
}

const RATING_COLORS: Record<Rating, string> = {
  Good: Colors.good,
  Okay: Colors.okay,
  Ugly: Colors.ugly,
};

const RATING_BG: Record<Rating, string> = {
  Good: Colors.goodBg,
  Okay: Colors.okayBg,
  Ugly: Colors.uglyBg,
};

const SummaryRow: React.FC<Props> = ({ label, value, type = 'default' }) => {
  const isRating = type === 'rating' && value && Object.keys(RATING_COLORS).includes(String(value));
  const ratingKey = isRating ? (value as Rating) : null;

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {ratingKey ? (
        <View style={[styles.ratingBadge, { backgroundColor: RATING_BG[ratingKey] }]}>
          <Text style={[styles.ratingText, { color: RATING_COLORS[ratingKey] }]}>
            {String(value)}
          </Text>
        </View>
      ) : (
        <Text
          style={[
            styles.value,
            type === 'accent' && styles.accentValue,
          ]}
        >
          {value ?? '—'}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  label: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    flex: 1,
  },
  value: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    fontWeight: '600',
    textAlign: 'right',
  },
  accentValue: {
    color: Colors.accent,
  },
  ratingBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  ratingText: {
    ...Typography.label,
    fontWeight: '700',
  },
});

export default SummaryRow;
