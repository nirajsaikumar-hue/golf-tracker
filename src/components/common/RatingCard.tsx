import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Rating } from '../../types';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../../constants/theme';

interface Props {
  title: string;
  icon: string;
  value: Rating | null;
  onChange: (value: Rating) => void;
}

const RATING_CONFIG: Record<
  Rating,
  { label: string; color: string; bg: string; emoji: string }
> = {
  Good: { label: 'Good', color: Colors.good, bg: Colors.goodBg, emoji: '✅' },
  Okay: { label: 'Okay', color: Colors.okay, bg: Colors.okayBg, emoji: '⚠️' },
  Ugly: { label: 'Ugly', color: Colors.ugly, bg: Colors.uglyBg, emoji: '❌' },
};

const RatingCard: React.FC<Props> = ({ title, icon, value, onChange }) => {
  const activeConfig = value ? RATING_CONFIG[value] : null;

  return (
    <View
      style={[
        styles.card,
        activeConfig && { borderColor: activeConfig.color, borderWidth: 1.5 },
      ]}
    >
      {/* LEFT: Header (Icon + Name) */}
      <View style={styles.header}>
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.title}>{title}</Text>
      </View>

      {/* RIGHT: Checklist options */}
      <View style={styles.buttonsColumn}>
        {(Object.keys(RATING_CONFIG) as Rating[]).map((r) => {
          const cfg = RATING_CONFIG[r];
          const isSelected = value === r;
          return (
            <TouchableOpacity
              key={r}
              style={[
                styles.ratingBtn,
                isSelected && { backgroundColor: cfg.bg, borderColor: cfg.color },
              ]}
              onPress={() => onChange(r)}
              activeOpacity={0.7}
            >
              <View style={[styles.checkbox, isSelected && { backgroundColor: cfg.color, borderColor: cfg.color }]}>
                {isSelected && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={[styles.ratingLabel, isSelected && { color: cfg.color }]}>{cfg.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: Spacing.xs,
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadow.small,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1.5,
  },
  icon: {
    fontSize: 28,
  },
  title: {
    ...Typography.headingMedium,
    color: Colors.textPrimary,
    flex: 1,
  },
  buttonsColumn: {
    flexDirection: 'column',
    gap: Spacing.xs,
    flex: 1,
  },
  ratingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    gap: Spacing.xs,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 14,
  },
  ratingEmoji: {
    fontSize: 14,
  },
  ratingLabel: {
    ...Typography.bodyMedium,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});

export default RatingCard;
