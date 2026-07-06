import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import useTaskStore from '../store/useTaskStore';
import { colors, spacing, borderRadius, shadows, textStyles } from '../theme';

const PRIORITY_CONFIG = {
  high: { color: colors.priorityHigh, label: 'High', icon: 'flame' },
  medium: { color: colors.priorityMedium, label: 'Medium', icon: 'time' },
  low: { color: colors.priorityLow, label: 'Low', icon: 'leaf' },
};

function ReviewTaskItem({ task, index, onUpdate, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;

  const handleSaveEdit = () => {
    onUpdate(index, { title });
    setEditing(false);
  };

  return (
    <View style={styles.taskItem}>
      <View style={styles.taskItemLeft}>
        <View style={[styles.priorityDot, { backgroundColor: priority.color }]} />
        <View style={styles.taskItemContent}>
          {editing ? (
            <TextInput
              style={styles.editInput}
              value={title}
              onChangeText={setTitle}
              autoFocus
              onBlur={handleSaveEdit}
              onSubmitEditing={handleSaveEdit}
            />
          ) : (
            <Text style={styles.taskTitle}>{task.title}</Text>
          )}
          <View style={styles.taskMeta}>
            {task.time && (
              <View style={styles.metaChip}>
                <Ionicons name="time-outline" size={11} color={colors.textMuted} />
                <Text style={styles.metaChipText}>{task.time}</Text>
              </View>
            )}
            <View style={[styles.metaChip, { backgroundColor: priority.color + '18' }]}>
              <Ionicons name={priority.icon} size={11} color={priority.color} />
              <Text style={[styles.metaChipText, { color: priority.color }]}>{priority.label}</Text>
            </View>
          </View>
        </View>
      </View>
      <View style={styles.taskItemActions}>
        <TouchableOpacity onPress={() => setEditing(!editing)} style={styles.actionBtn}>
          <Ionicons name="pencil-outline" size={16} color={colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onRemove(index)} style={styles.actionBtn}>
          <Ionicons name="close" size={16} color={colors.error} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function ReviewScreen({ navigation, route }) {
  const { tasks: initialTasks, imageUri } = route.params;
  const [tasks, setTasks] = useState(initialTasks || []);
  const [isSaving, setIsSaving] = useState(false);
  const { addTasks } = useTaskStore();

  const handleUpdate = (index, updates) => {
    setTasks((prev) => prev.map((t, i) => (i === index ? { ...t, ...updates } : t)));
  };

  const handleRemove = (index) => {
    if (tasks.length === 1) {
      Alert.alert('At Least One Task', 'You need at least one task in the list.');
      return;
    }
    setTasks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveAll = async () => {
    if (tasks.length === 0) return;
    setIsSaving(true);
    try {
      await addTasks(tasks);
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    } catch (error) {
      Alert.alert('Error', 'Failed to save tasks. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRescan = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleRescan} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Review Tasks</Text>
          <Text style={styles.headerSubtitle}>{tasks.length} tasks found by AI</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* AI Success Banner */}
      <View style={styles.successBanner}>
        <Text style={styles.successEmoji}>🎉</Text>
        <View style={styles.successText}>
          <Text style={styles.successTitle}>Tasks Extracted!</Text>
          <Text style={styles.successBody}>Review and edit before saving to your app.</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>EXTRACTED TASKS</Text>

        {tasks.map((task, index) => (
          <ReviewTaskItem
            key={index}
            task={task}
            index={index}
            onUpdate={handleUpdate}
            onRemove={handleRemove}
          />
        ))}

        {/* Tip */}
        <View style={styles.tipCard}>
          <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.tipText}>
            Tap the pencil icon to edit a task title. Tap ✕ to remove it.
          </Text>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Save Footer */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.rescanBtn} onPress={handleRescan}>
          <Ionicons name="refresh" size={18} color={colors.textSecondary} />
          <Text style={styles.rescanBtnText}>Rescan</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
          onPress={handleSaveAll}
          disabled={isSaving}
        >
          <Ionicons name="checkmark-circle" size={20} color={colors.textOnPrimary} />
          <Text style={styles.saveBtnText}>
            {isSaving ? 'Saving...' : `Save ${tasks.length} Tasks`}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  headerTitle: {
    ...textStyles.h4,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  headerSubtitle: {
    ...textStyles.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primarySurface,
    margin: spacing.base,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  successEmoji: {
    fontSize: 28,
  },
  successText: {
    flex: 1,
  },
  successTitle: {
    ...textStyles.bodyMedium,
    color: colors.primaryDark,
    fontWeight: '600',
  },
  successBody: {
    ...textStyles.small,
    color: colors.primary,
    marginTop: 2,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    gap: spacing.sm,
  },
  sectionLabel: {
    ...textStyles.caption,
    color: colors.textMuted,
    letterSpacing: 1.2,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  taskItem: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  taskItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  priorityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  taskItemContent: {
    flex: 1,
    gap: spacing.xs,
  },
  taskTitle: {
    ...textStyles.bodyMedium,
    color: colors.textPrimary,
    flexWrap: 'wrap',
  },
  editInput: {
    ...textStyles.bodyMedium,
    color: colors.textPrimary,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.primary,
    paddingBottom: 2,
  },
  taskMeta: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.border,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  metaChipText: {
    ...textStyles.caption,
    color: colors.textMuted,
  },
  taskItemActions: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginLeft: spacing.sm,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.primarySurface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginTop: spacing.xs,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  tipText: {
    ...textStyles.small,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.base,
    paddingBottom: 30,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rescanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.borderMedium,
    backgroundColor: colors.surface,
  },
  rescanBtnText: {
    ...textStyles.bodyMedium,
    color: colors.textSecondary,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary,
    ...shadows.lg,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    ...textStyles.bodyMedium,
    color: colors.textOnPrimary,
    fontWeight: '700',
  },
});
