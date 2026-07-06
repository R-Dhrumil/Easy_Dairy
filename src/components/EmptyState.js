import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, textStyles } from '../theme';

const CONFIGS = {
  today: {
    emoji: '📖',
    title: "Today's page is empty",
    subtitle: "Snap a photo of your diary to extract today's tasks with AI.",
    btnLabel: 'Scan Diary Now',
    showBtn: true,
  },
  upcoming: {
    emoji: '🗓️',
    title: 'No upcoming tasks',
    subtitle: 'Tasks with a future date will appear here.',
    btnLabel: null,
    showBtn: false,
  },
  completed: {
    emoji: '🎯',
    title: 'No completed tasks yet',
    subtitle: "Complete a task by tapping its checkbox — you're doing great!",
    btnLabel: null,
    showBtn: false,
  },
};

export default function EmptyState({ tab = 'today', onScanPress }) {
  const config = CONFIGS[tab] || CONFIGS.today;

  return (
    <View style={styles.container}>
      <View style={styles.emojiCircle}>
        <Text style={styles.emoji}>{config.emoji}</Text>
      </View>
      <Text style={styles.title}>{config.title}</Text>
      <Text style={styles.subtitle}>{config.subtitle}</Text>
      {config.showBtn && (
        <TouchableOpacity style={styles.btn} onPress={onScanPress}>
          <Ionicons name="camera" size={16} color={colors.textOnPrimary} />
          <Text style={styles.btnText}>{config.btnLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  emojiCircle: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  emoji: {
    fontSize: 36,
  },
  title: {
    ...textStyles.h4,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    ...textStyles.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.full,
    marginTop: spacing.sm,
  },
  btnText: {
    ...textStyles.bodyMedium,
    color: colors.textOnPrimary,
    fontWeight: '600',
  },
});
