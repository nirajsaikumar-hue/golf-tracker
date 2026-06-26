// ─────────────────────────────────────────────
// CustomDropdown — Stylized modal picker
// ─────────────────────────────────────────────
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../../constants/theme';

export interface DropdownOption {
  label: string;
  isHeader?: boolean;
}

interface Props {
  label: string;
  placeholder?: string;
  value: string;
  options: (string | DropdownOption)[];
  onChange: (value: string) => void;
  error?: string;
}

const CustomDropdown: React.FC<Props> = ({
  label,
  placeholder = 'Select…',
  value,
  options,
  onChange,
  error,
}) => {
  const [open, setOpen] = useState(false);

  const handleSelect = (item: string | DropdownOption) => {
    const val = typeof item === 'string' ? item : item.label;
    if (typeof item !== 'string' && item.isHeader) return; // Prevent selecting headers
    onChange(val);
    setOpen(false);
  };

  const normalizedOptions = options.map((opt) => 
    typeof opt === 'string' ? { label: opt, isHeader: false } : opt
  );

  return (
    <View style={styles.wrapper}>
      {/* Label */}
      <Text style={styles.label}>{label}</Text>

      {/* Trigger */}
      <TouchableOpacity
        style={[styles.trigger, error ? styles.triggerError : null]}
        onPress={() => setOpen(true)}
        activeOpacity={0.8}
      >
        <Text style={value ? styles.triggerValue : styles.triggerPlaceholder}>
          {value || placeholder}
        </Text>
        <Text style={styles.arrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {/* Error */}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {/* Modal */}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text style={styles.closeBtn}>✕</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={normalizedOptions}
              keyExtractor={(item, index) => item.label + (item.isHeader ? '_header' : '') + index}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                if (item.isHeader) {
                  return (
                    <View style={styles.headerItem}>
                      <Text style={styles.headerItemText}>{item.label}</Text>
                    </View>
                  );
                }
                const isSelected = item.label === value;
                return (
                  <TouchableOpacity
                    style={[styles.option, isSelected && styles.optionSelected]}
                    onPress={() => handleSelect(item)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                      {item.label}
                    </Text>
                    {isSelected && <Text style={styles.checkIcon}>✓</Text>}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.xs,
  },
  label: {
    ...Typography.label,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.cardElevated,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 48,
  },
  triggerError: {
    borderColor: Colors.ugly,
  },
  triggerValue: {
    ...Typography.bodyLarge,
    color: Colors.textPrimary,
    flex: 1,
  },
  triggerPlaceholder: {
    ...Typography.bodyLarge,
    color: Colors.textMuted,
    flex: 1,
  },
  arrow: {
    color: Colors.accent,
    fontSize: 12,
    marginLeft: Spacing.sm,
  },
  errorText: {
    ...Typography.bodySmall,
    color: Colors.ugly,
  },
  // Modal
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheet: {
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.xl,
    width: 320,
    maxHeight: 400,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadow.medium,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetTitle: {
    ...Typography.headingMedium,
    color: Colors.textPrimary,
  },
  closeBtn: {
    color: Colors.textMuted,
    fontSize: 18,
    padding: 4,
  },
  headerItem: {
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerItemText: {
    ...Typography.label,
    color: Colors.textMuted,
    letterSpacing: 1,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  optionSelected: {
    backgroundColor: Colors.accentGlow,
  },
  optionText: {
    ...Typography.bodyLarge,
    color: Colors.textSecondary,
  },
  optionTextSelected: {
    color: Colors.accent,
    fontWeight: '600',
  },
  checkIcon: {
    color: Colors.accent,
    fontSize: 16,
    fontWeight: '700',
  },
});

export default CustomDropdown;
