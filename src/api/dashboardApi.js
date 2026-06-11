import api from './client';
import { taskApi } from './taskApi';
import { projectApi } from './projectApi';
import { userApi } from './userApi';

// Backend has no /dashboard or /notifications endpoints.
// Dashboard stats are computed from existing APIs.
export const dashboardApi = {
  get: async () => {
    const [projects, allTasks, users] = await Promise.all([
      projectApi.getAll(),
      taskApi.search({ size: 1000 }),
      userApi.getAll().catch(() => []),
    ]);

    const tasks = allTasks.content || [];

    const statusCounts = {};
    const priorityCounts = {};
    let completedTasks = 0;
    let inProgressTasks = 0;
    let overdueTasks = 0;

    tasks.forEach(t => {
      statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
      priorityCounts[t.priority] = (priorityCounts[t.priority] || 0) + 1;
      if (t.status === 'DONE' || t.status === 'CANCELLED') completedTasks++;
      if (t.status === 'IN_PROGRESS') inProgressTasks++;
      if (t.overdue) overdueTasks++;
    });

    return {
      totalProjects: projects.length,
      totalTasks: tasks.length,
      completedTasks,
      inProgressTasks,
      overdueTasks,
      activeUsers: users.length,
      tasksByStatus: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
      tasksByPriority: Object.entries(priorityCounts).map(([priority, count]) => ({ priority, count })),
    };
  },
};

// Telegram API
export const telegramApi = {
  generateLinkToken: () => api.post('/telegram/link-token').then(r => r.data),
  unlink: () => api.delete('/telegram/unlink'),
};
