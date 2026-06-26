// ─────────────────────────────────────────────
// Screen 2 — Pre-Shot Routine
// ─────────────────────────────────────────────
import React from 'react';
import { View, Text, StyleSheet, Alert, ScrollView, useWindowDimensions, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList, Rating } from '../types';
import { useSession } from '../context/SessionContext';
import { Colors, Spacing, Typography, BorderRadius } from '../constants/theme';
import NavButtons from '../components/common/NavButtons';
import RatingCard from '../components/common/RatingCard';
import ScreenHeader from '../components/common/ScreenHeader';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Screen2'>;

const Screen2_PreShotRoutine: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { preShotRoutine, updatePreShotRoutine, setCurrentStep } = useSession();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const insets = useSafeAreaInsets();

  const validate = (): boolean => {
    if (!preShotRoutine.grip || !preShotRoutine.alignment || !preShotRoutine.stance) {
      Alert.alert('Incomplete', 'Please rate Grip, Alignment, and Stance before continuing.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validate()) {
      setCurrentStep(3);
      navigation.navigate('Screen3');
    }
  };

  const handlePrev = () => {
    setCurrentStep(1);
    navigation.goBack();
  };

  // Overall pre-shot score indicator
  const ratings = [preShotRoutine.grip, preShotRoutine.alignment, preShotRoutine.stance];
  const filled = ratings.filter(Boolean).length;

  return (
    <View style={styles.root}>
      {/* Black status bar strip */}
      <View style={{ height: insets.top, backgroundColor: '#000000' }} />

      {/* Header */}
      <ScreenHeader title="Pre-Shot" hideBackBtn />

      {/* Progress pills */}
      <View style={styles.stepBar}>
        <View style={styles.progressPills}>
          {ratings.map((r, i) => (
            <View
              key={i}
              style={[
                styles.pill,
                r === 'Good' && styles.pillGood,
                r === 'Okay' && styles.pillOkay,
                r === 'Ugly' && styles.pillUgly,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Subtitle */}
      <View style={styles.subtitleRow}>
        <Text style={styles.subtitle}>
          Rate your setup before the shot. {filled}/3 completed.
        </Text>
      </View>

      {/* Cards */}
      <ScrollView
        style={styles.cardsScrollRoot}
        contentContainerStyle={[
          styles.cardsScrollContent,
          {
            flexDirection: 'column',
            paddingLeft: Math.max(insets.left, Spacing.lg),
            paddingRight: Math.max(insets.right, Spacing.lg),
          }
        ]}
        showsVerticalScrollIndicator={false}
      >
        <RatingCard
          title="Grip"
          icon="🤜"
          value={preShotRoutine.grip}
          onChange={(v: Rating) => updatePreShotRoutine({ grip: v })}
        />
        <RatingCard
          title="Alignment"
          icon="🎯"
          value={preShotRoutine.alignment}
          onChange={(v: Rating) => updatePreShotRoutine({ alignment: v })}
        />
        <RatingCard
          title="Stance"
          icon="🦶"
          value={preShotRoutine.stance}
          onChange={(v: Rating) => updatePreShotRoutine({ stance: v })}
        />
      </ScrollView>

      <NavButtons onPrevious={handlePrev} onNext={handleNext} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  stepBar: {
    backgroundColor: Colors.card,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  scrollRoot: {
    padding: Spacing.xs,
  },
  historyIcon: {
    fontSize: 28,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  progressPills: {
    flexDirection: 'row',
    gap: 6,
  },
  pill: {
    width: 32,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  pillGood: {
    backgroundColor: Colors.good,
  },
  pillOkay: {
    backgroundColor: Colors.okay,
  },
  pillUgly: {
    backgroundColor: Colors.ugly,
  },
  subtitleRow: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.cardElevated,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  subtitle: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
  },
  cardsScrollRoot: {
    flex: 1,
  },
  cardsScrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
});

export default Screen2_PreShotRoutine;
