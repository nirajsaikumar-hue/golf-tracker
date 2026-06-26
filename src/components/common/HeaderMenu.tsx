import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../../constants/theme';
import { useSession } from '../../context/SessionContext';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const HeaderMenu: React.FC = () => {
  const [open, setOpen] = useState(false);
  const navigation = useNavigation<Nav>();
  const { activeStudentId } = useSession();


  const handleNavigateCoachProfile = () => {
    setOpen(false);
    navigation.navigate('CoachProfile');
  };

  const handleNavigateHistory = () => {
    setOpen(false);
    navigation.navigate('History', {});
  };

  return (
    <View>
      <TouchableOpacity 
        style={styles.historyBtn} 
        onPress={() => setOpen(true)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={styles.historyIcon}>⋮</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.menu}>
            <TouchableOpacity 
              style={styles.menuItem} 
              onPress={handleNavigateCoachProfile}
              activeOpacity={0.7}
            >
              <Text style={styles.menuIcon}>👤</Text>
              <Text style={styles.menuText}>Coach Profile</Text>
            </TouchableOpacity>

            <View style={styles.divider} />
            
            <TouchableOpacity 
              style={styles.menuItem} 
              onPress={handleNavigateHistory}
              activeOpacity={0.7}
            >
              <Text style={styles.menuIcon}>📂</Text>
              <Text style={styles.menuText}>
                {activeStudentId ? 'Student History' : 'Session Log'}
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  historyBtn: {
    padding: Spacing.sm,
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
  },
  historyIcon: {
    fontSize: 20,
    color: Colors.textPrimary,
    lineHeight: 20,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 100, // Approximate header height offset
    paddingRight: Spacing.lg,
  },
  menu: {
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.lg,
    width: 180,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadow.medium,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  menuIcon: {
    fontSize: 18,
    marginRight: Spacing.sm,
  },
  menuText: {
    ...Typography.bodyLarge,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
});

export default HeaderMenu;
