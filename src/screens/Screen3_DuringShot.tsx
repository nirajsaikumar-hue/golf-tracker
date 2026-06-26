import React from 'react';
import { View, Text, StyleSheet, Alert, ScrollView, useWindowDimensions, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList, Rating } from '../types';
import { useSession } from '../context/SessionContext';
import { Colors, Spacing, Typography } from '../constants/theme';
import NavButtons from '../components/common/NavButtons';
import ScreenHeader from '../components/common/ScreenHeader';
import RatingCard from '../components/common/RatingCard';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Screen3'>;

const Screen3_DuringShot: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { duringShot, updateDuringShot, setCurrentStep } = useSession();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const insets = useSafeAreaInsets();

  const validate = (): boolean => {
    if (!duringShot.backswingComplete || !duringShot.holdFinish || !duringShot.divotContact) {
      Alert.alert('Incomplete', 'Please rate all three aspects of your shot execution.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validate()) {
      setCurrentStep(4);
      navigation.navigate('Screen4');
    }
  };

  const handlePrev = () => {
    setCurrentStep(2);
    navigation.goBack();
  };

  const ratings = [duringShot.backswingComplete, duringShot.holdFinish, duringShot.divotContact];
  const filled = ratings.filter(Boolean).length;

  return (
    <View style={styles.root}>
      {/* Black status bar strip */}
      <View style={{ height: insets.top, backgroundColor: '#000000' }} />

      {/* Header */}
      <ScreenHeader title="During Shot" hideBackBtn />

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
          Evaluate your swing mechanics in real-time. {filled}/3 rated.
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
          title="Backswing Complete"
          icon="⬆️"
          value={duringShot.backswingComplete}
          onChange={(v: Rating) => updateDuringShot({ backswingComplete: v })}
        />
        <RatingCard
          title="Hold Finish"
          icon="🏅"
          value={duringShot.holdFinish}
          onChange={(v: Rating) => updateDuringShot({ holdFinish: v })}
        />
        <RatingCard
          title="Divot / Contact"
          icon="⛳"
          value={duringShot.divotContact}
          onChange={(v: Rating) => updateDuringShot({ divotContact: v })}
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
  pillGood: { backgroundColor: Colors.good },
  pillOkay: { backgroundColor: Colors.okay },
  pillUgly: { backgroundColor: Colors.ugly },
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

export default Screen3_DuringShot;
