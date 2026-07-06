import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, shadows, textStyles } from '../theme';

const PRIORITY_CONFIG = {
  high: { color: colors.priorityHigh, bgColor: '#FEF2F2', label: 'High' },
  medium: { color: colors.priorityMedium, bgColor: '#FFFBEB', label: 'Medium' },
  low: { color: colors.priorityLow, bgColor: '#ECFDF5', label: 'Low' },
};

export default function TaskCard({ task, onToggle, onDelete, onPress }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;

  const handleToggle = () => {
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }),
    ]).start();
    onToggle();
  };

  const formatTime = (time) => {
    if (!time) return null;
    const [h, m] = time.split(':');
    const hour = parseInt(h, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayH = hour % 12 || 12;
    return `${displayH}:${m} ${ampm}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
        {/* Priority Stripe */}
        <View style={[styles.stripe, { backgroundColor: priority.color }]} />

        <View style={styles.content}>
          {/* Checkbox + Title */}
          <View style={styles.row}>
            <TouchableOpacity onPress={handleToggle} style={styles.checkbox}>
              {task.isCompleted ? (
                <View style={[styles.checkboxFilled, { backgroundColor: priority.color }]}>
                  <Ionicons name="checkmark" size={12} color="#fff" />
                </View>
              ) : (
                <View style={[styles.checkboxEmpty, { borderColor: priority.color }]} />
              )}
            </TouchableOpacity>

            <Text
              style={[styles.title, task.isCompleted && styles.titleCompleted]}
              numberOfLines={2}
            >
              {task.title}
            </Text>

            <TouchableOpacity onPress={onDelete} style={styles.deleteBtn} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
              <Ionicons name="trash-outline" size={15} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Meta Row */}
          <View style={styles.meta}>
            {task.date && (
              <View style={styles.chip}>
                <Ionicons name="calendar-outline" size={11} color={colors.textMuted} />
                <Text style={styles.chipText}>{formatDate(task.date)}</Text>
              </View>
            )}
            {task.time && (
              <View style={styles.chip}>
                <Ionicons name="time-outline" size={11} color={colors.textMuted} />
                <Text style={styles.chipText}>{formatTime(task.time)}</Text>
              </View>
            )}
            <View style={[styles.chip, { backgroundColor: priority.bgColor }]}>
              <Text style={[styles.chipText, { color: priority.color }]}>{priority.label}</Text>
            </View>
            {task.isSyncedToCalendar && (
              <View style={[styles.chip, { backgroundColor: colors.successSurface }]}>
                <Ionicons name="calendar-number-outline" size={11} color={colors.success} />
                <Text style={[styles.chipText, { color: colors.success }]}>Synced</Text>
              </View>
            )}
          </View>

          {/* Notes */}
          {task.notes ? (
            <Text style={styles.notes} numberOfLines={1}>
              {task.notes}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 2,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    flexDirection: 'row',
    overflow: 'hidden',
    ...shadows.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stripe: {
    width: 4,
  },
  content: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  checkbox: {
    marginTop: 2,
  },
  checkboxEmpty: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
  },
  checkboxFilled: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...textStyles.bodyMedium,
    color: colors.textPrimary,
    flex: 1,
    lineHeight: 20,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  deleteBtn: {
    padding: 2,
  },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginLeft: 28,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  chipText: {
    ...textStyles.caption,
    color: colors.textMuted,
  },
  notes: {
    ...textStyles.small,
    color: colors.textSecondary,
    marginLeft: 28,
    fontStyle: 'italic',
  },
});
