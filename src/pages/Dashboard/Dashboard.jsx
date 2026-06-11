import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../../api/dashboardApi';
import { useAuth } from '../../context/AuthContext';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  FolderKanban, CheckSquare, CheckCircle2,
  Clock, AlertTriangle, Users
} from 'lucide-react';

const STATUS_COLORS = {
  TODO: '#4a6358', IN_PROGRESS: '#22c55e',
  REVIEW: '#a855f7', DONE: '#16a34a', CANCELLED: '#3d5049'
};
const PRIORITY_COLORS = {
  LOW: '#4ade80', MEDIUM: '#fbbf24', HIGH: '#fb923c', URGENT: '#f87171'
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 8, padding: '10px 14px', fontSize: '0.82rem'
    }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label || payload[0]?.name}</div>
      <div style={{ color: 'var(--accent)', fontWeight: 700 }}>{payload[0]?.value} tasks</div>
    </div>
  );
};

export default function Dashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.get,
    staleTime: 60000,
  });

  const stats = [
    { label: 'Projects', value: data?.totalProjects ?? 0, icon: FolderKanban, variant: 'accent' },
    { label: 'Total Tasks', value: data?.totalTasks ?? 0, icon: CheckSquare, variant: 'info' },
    { label: 'Completed', value: data?.completedTasks ?? 0, icon: CheckCircle2, variant: 'success' },
    { label: 'In Progress', value: data?.inProgressTasks ?? 0, icon: Clock, variant: 'warning' },
    { label: 'Overdue', value: data?.overdueTasks ?? 0, icon: AlertTriangle, variant: 'danger' },
    { label: 'Users', value: data?.activeUsers ?? 0, icon: Users, variant: 'accent' },
  ];

  const statusData = (data?.tasksByStatus || []).map(s => ({
    name: s.status.replace('_', ' '),
    value: s.count,
    fill: STATUS_COLORS[s.status] || '#4a6358',
  }));

  const priorityData = (data?.tasksByPriority || []).map(p => ({
    name: p.priority,
    value: p.count,
    fill: PRIORITY_COLORS[p.priority] || '#4a6358',
  }));

  if (isLoading) {
    return <div className="loading-center"><div className="spinner" style={{ width: 32, height: 32 }}></div></div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">
            Welcome back, {user?.firstName}. Here's your overview.
          </div>
        </div>
      </div>

      <div className="stats-grid">
        {stats.map(({ label, value, icon: Icon, variant }) => (
          <div key={label} className={`stat-card ${variant}`}>
            <div className="stat-icon"><Icon size={22} /></div>
            <div className="stat-label">{label}</div>
            <div className="stat-value">{value}</div>
          </div>
        ))}
      </div>

      <div className="charts-row">
        <div className="card">
          <div className="card-header">
            <div className="card-title">Tasks by Status</div>
          </div>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={statusData} margin={{ top: 4, right: 8, bottom: 4, left: -20 }}>
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(34,197,94,0.05)' }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {statusData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">
              <div className="empty-state-title">No task data yet</div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Tasks by Priority</div>
          </div>
          {priorityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={priorityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  dataKey="value"
                  paddingAngle={3}
                >
                  {priorityData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  formatter={(val) => <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">
              <div className="empty-state-title">No task data yet</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
