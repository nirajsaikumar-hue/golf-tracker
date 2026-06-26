import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import HeaderMenu from './HeaderMenu';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';

interface Props {
  title: string;
  hideMenu?: boolean;
  hideBackBtn?: boolean;
  showLogo?: boolean;
}

const ScreenHeader: React.FC<Props> = ({ title, hideMenu, hideBackBtn, showLogo }) => {
  const navigation = useNavigation();

  return (
    <View style={styles.header}>
      {showLogo && (
        <Image 
          source={require('../../../assets/icon.png')} 
          style={styles.logoImage} 
        />
      )}

      {!showLogo && !hideBackBtn ? (
        <TouchableOpacity 
          style={styles.backBtn} 
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
        >
          <Text style={styles.backIcon}>❮</Text>
        </TouchableOpacity>
      ) : (
        !showLogo && <View style={{ width: 40 }} /> // Spacer to balance the header
      )}
      
      {showLogo ? (
        <View style={styles.titleContainer}>
          <Text style={styles.brandingTitle}>Golf Practice Tracker</Text>
          <Text style={styles.screenTitleText}>{title}</Text>
        </View>
      ) : (
        <Text style={styles.screenTitle}>{title}</Text>
      )}
      
      {hideMenu ? (
        <View style={{ width: 40 }} /> // Spacer to balance the header
      ) : (
        <HeaderMenu />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 0,
    backgroundColor: Colors.card,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingLeft: Spacing.xs,
  },
  backIcon: {
    fontSize: 28,
    color: Colors.textPrimary,
    fontWeight: '700',
    marginTop: -4, // optical alignment
  },
  screenTitle: {
    ...Typography.displayMedium,
    color: Colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  logoImage: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    marginRight: Spacing.md,
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  brandingTitle: {
    ...Typography.caption,
    color: Colors.accentDark,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  screenTitleText: {
    ...Typography.headingLarge,
    color: Colors.textPrimary,
    fontWeight: '800',
    marginTop: -2,
  },
});

export default ScreenHeader;
