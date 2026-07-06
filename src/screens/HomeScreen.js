import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Animated,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import useTaskStore from '../store/useTaskStore';
import { colors, spacing, borderRadius, shadows, textStyles } from '../theme';
import TaskCard from '../components/TaskCard';
import EmptyState from '../components/EmptyState';
import StatsCard from '../components/StatsCard';

export default function HomeScreen({ navigation }) {
  const { tasks, loadTasks, toggleTask, deleteTask, clearCompleted, getTodaysTasks } = useTaskStore();
  const [activeTab, setActiveTab] = useState('today');
  const [refreshing, setRefreshing] = useState(false);
  const fabScale = new Animated.Value(1);

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTasks();
    setRefreshing(false);
  };

  const todaysTasks = getTodaysTasks();
  const completedCount = tasks.filter((t) => t.isCompleted).length;
  const totalCount = tasks.length;

  const displayTasks =
    activeTab === 'today'
      ? tasks.filter((t) => {
          if (!t.date) return true;
          return new Date(t.date).toDateString() === new Date().toDateString();
        })
      : activeTab === 'upcoming'
      ? tasks.filter((t) => {
          if (!t.date) return false;
          const d = new Date(t.date);
          d.setHours(0, 0, 0, 0);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return d > today;
        })
      : tasks.filter((t) => t.isCompleted);

  const handleDelete = (taskId) => {
    Alert.alert('Delete Task', 'Are you sure you want to delete this task?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTask(taskId) },
    ]);
  };

  const handleFabPress = () => {
    Animated.sequence([
      Animated.spring(fabScale, { toValue: 0.92, useNativeDriver: true }),
      Animated.spring(fabScale, { toValue: 1, useNativeDriver: true }),
    ]).start();
    navigation.navigate('Scan');
  };

  const greetingText = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning ☀️';
    if (hour < 17) return 'Good Afternoon 👋';
    return 'Good Evening 🌙';
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{greetingText()}</Text>
            <Text style={styles.date}>{today}</Text>
          </View>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => navigation.navigate('History')}
          >
            <Ionicons name="time-outline" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatsCard
            label="Total Tasks"
            value={totalCount}
            icon="list-outline"
            color={colors.primary}
            bgColor={colors.primarySurface}
          />
          <StatsCard
            label="Completed"
            value={completedCount}
            icon="checkmark-circle-outline"
            color={colors.success}
            bgColor={colors.successSurface}
          />
          <StatsCard
            label="Pending"
            value={totalCount - completedCount}
            icon="time-outline"
            color={colors.warning}
            bgColor={colors.warningSurface}
          />
        </View>

        {/* Scan Banner */}
        <TouchableOpacity style={styles.scanBanner} onPress={() => navigation.navigate('Scan')} activeOpacity={0.88}>
          <View style={styles.scanBannerLeft}>
            <View style={styles.scanIconCircle}>
              <Ionicons name="camera" size={22} color={colors.textOnPrimary} />
            </View>
            <View>
              <Text style={styles.scanBannerTitle}>Scan Your Diary</Text>
              <Text style={styles.scanBannerSubtitle}>Snap a photo to extract tasks with AI</Text>
            </View>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.textOnPrimary} />
        </TouchableOpacity>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          {['today', 'upcoming', 'completed'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Task List */}
        <View style={styles.taskList}>
          {displayTasks.length === 0 ? (
            <EmptyState
              tab={activeTab}
              onScanPress={() => navigation.navigate('Scan')}
            />
          ) : (
            displayTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onToggle={() => toggleTask(task.id)}
                onDelete={() => handleDelete(task.id)}
                onPress={() => navigation.navigate('TaskDetail', { task })}
              />
            ))
          )}
        </View>

        {/* Clear Completed */}
        {activeTab === 'completed' && displayTasks.length > 0 && (
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={() => {
              Alert.alert('Clear All Completed', 'This will remove all completed tasks.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear', style: 'destructive', onPress: clearCompleted },
              ]);
            }}
          >
            <Ionicons name="trash-outline" size={16} color={colors.error} />
            <Text style={styles.clearBtnText}>Clear Completed</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <Animated.View style={[styles.fabContainer, { transform: [{ scale: fabScale }] }]}>
        <TouchableOpacity style={styles.fab} onPress={handleFabPress} activeOpacity={0.85}>
          <Ionicons name="camera" size={26} color={colors.textOnPrimary} />
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  greeting: {
    ...textStyles.h3,
    color: colors.textPrimary,
  },
  date: {
    ...textStyles.small,
    color: colors.textSecondary,
    marginTop: 2,
  },
  notificationBtn: {
    width: 42,
    height: 42,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  scanBanner: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
    ...shadows.lg,
  },
  scanBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  scanIconCircle: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBannerTitle: {
    ...textStyles.bodyMedium,
    color: colors.textOnPrimary,
    fontWeight: '600',
  },
  scanBannerSubtitle: {
    ...textStyles.small,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    padding: 4,
    marginBottom: spacing.base,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.surface,
    ...shadows.sm,
  },
  tabText: {
    ...textStyles.smallMedium,
    color: colors.textMuted,
  },
  tabTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  taskList: {
    gap: spacing.sm,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.base,
    padding: spacing.md,
  },
  clearBtnText: {
    ...textStyles.smallMedium,
    color: colors.error,
  },
  fabContainer: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.xl,
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});
