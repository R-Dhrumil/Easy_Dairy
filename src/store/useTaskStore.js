import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@easy_dairy_tasks';

const useTaskStore = create((set, get) => ({
  tasks: [],
  isLoading: false,

  // Load tasks from AsyncStorage on app start
  loadTasks: async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        set({ tasks: JSON.parse(stored) });
      }
    } catch (error) {
      console.error('Failed to load tasks:', error);
    }
  },

  // Save tasks to AsyncStorage
  _persist: async (tasks) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
      console.error('Failed to save tasks:', error);
    }
  },

  // Add a batch of new tasks (from AI scan)
  addTasks: async (newTasks) => {
    const currentTasks = get().tasks;
    const tasksWithIds = newTasks.map((task) => ({
      ...task,
      id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      isCompleted: false,
      isSyncedToCalendar: false,
    }));
    const updatedTasks = [...currentTasks, ...tasksWithIds];
    set({ tasks: updatedTasks });
    await get()._persist(updatedTasks);
    return tasksWithIds;
  },

  // Toggle a task's completion status
  toggleTask: async (taskId) => {
    const updatedTasks = get().tasks.map((task) =>
      task.id === taskId ? { ...task, isCompleted: !task.isCompleted } : task
    );
    set({ tasks: updatedTasks });
    await get()._persist(updatedTasks);
  },

  // Delete a single task
  deleteTask: async (taskId) => {
    const updatedTasks = get().tasks.filter((task) => task.id !== taskId);
    set({ tasks: updatedTasks });
    await get()._persist(updatedTasks);
  },

  // Update a task (for editing from review screen)
  updateTask: async (taskId, updates) => {
    const updatedTasks = get().tasks.map((task) =>
      task.id === taskId ? { ...task, ...updates } : task
    );
    set({ tasks: updatedTasks });
    await get()._persist(updatedTasks);
  },

  // Mark tasks as synced to calendar
  markAsSynced: async (taskIds) => {
    const updatedTasks = get().tasks.map((task) =>
      taskIds.includes(task.id) ? { ...task, isSyncedToCalendar: true } : task
    );
    set({ tasks: updatedTasks });
    await get()._persist(updatedTasks);
  },

  // Get today's tasks
  getTodaysTasks: () => {
    const today = new Date().toDateString();
    return get().tasks.filter((task) => {
      if (!task.date) return true; // Tasks without a date show today
      return new Date(task.date).toDateString() === today;
    });
  },

  // Get upcoming tasks (future only)
  getUpcomingTasks: () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return get().tasks.filter((task) => {
      if (!task.date) return false;
      return new Date(task.date) > today;
    });
  },

  // Clear all completed tasks
  clearCompleted: async () => {
    const updatedTasks = get().tasks.filter((task) => !task.isCompleted);
    set({ tasks: updatedTasks });
    await get()._persist(updatedTasks);
  },
}));

export default useTaskStore;
