import { format, formatDistanceToNow, isPast } from 'date-fns';

export const formatDate = (date) => {
  if (!date) return '—';
  return format(new Date(date), 'MMM d, yyyy');
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  return format(new Date(date), 'MMM d, yyyy HH:mm');
};

export const timeAgo = (date) => {
  if (!date) return '';
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

export const isOverdue = (deadline, status) => {
  if (!deadline || status === 'DONE' || status === 'CANCELLED') return false;
  return isPast(new Date(deadline));
};

export const getStatusBadgeClass = (status) => {
  const map = {
    TODO: 'badge-todo',
    IN_PROGRESS: 'badge-inprogress',
    REVIEW: 'badge-review',
    DONE: 'badge-done',
    CANCELLED: 'badge-cancelled',
  };
  return map[status] || 'badge-todo';
};

export const getPriorityBadgeClass = (priority) => {
  const map = {
    LOW: 'badge-low',
    MEDIUM: 'badge-medium',
    HIGH: 'badge-high',
    URGENT: 'badge-urgent',
  };
  return map[priority] || 'badge-medium';
};

export const getStatusLabel = (status) => {
  const map = {
    TODO: 'To Do',
    IN_PROGRESS: 'In Progress',
    REVIEW: 'Review',
    DONE: 'Done',
    CANCELLED: 'Cancelled',
  };
  return map[status] || status;
};

export const getPriorityLabel = (priority) => {
  const map = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', URGENT: 'Urgent' };
  return map[priority] || priority;
};

export const getRoleBadgeClass = (role) => {
  const map = { ADMIN: 'badge-admin', MANAGER: 'badge-manager', EMPLOYEE: 'badge-employee' };
  return map[role] || 'badge-employee';
};

export const initials = (firstName, lastName) => {
  return `${(firstName || '?')[0]}${(lastName || '')[0] || ''}`.toUpperCase();
};
