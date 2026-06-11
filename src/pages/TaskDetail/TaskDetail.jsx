import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { taskApi } from '../../api/taskApi';
import { userApi } from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { ArrowLeft, Send, Pencil, Trash2 } from 'lucide-react';
import {
  formatDate, formatDateTime, timeAgo, getStatusBadgeClass,
  getPriorityBadgeClass, getStatusLabel, getPriorityLabel,
  initials, isOverdue
} from '../../utils/helpers';

const STATUSES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'CANCELLED'];

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [comment, setComment] = useState('');
  const [editingComment, setEditingComment] = useState(null);
  const [editText, setEditText] = useState('');

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', id],
    queryFn: () => taskApi.getById(id),
  });
  const { data: comments = [] } = useQuery({
    queryKey: ['task-comments', id],
    queryFn: () => taskApi.getComments(id),
  });
  const { data: history = [] } = useQuery({
    queryKey: ['task-history', id],
    queryFn: () => taskApi.getHistory(id),
  });
  const { data: users = [] } = useQuery({ queryKey: ['users'], queryFn: userApi.getAll });

  const statusMut = useMutation({
    mutationFn: (status) => taskApi.changeStatus(id, status),
    onSuccess: () => { qc.invalidateQueries(['task', id]); qc.invalidateQueries(['tasks']); toast.success('Status updated'); },
    onError: (e) => toast.error(e.response?.data?.message || 'Error'),
  });
  const assignMut = useMutation({
    mutationFn: (assignedTo) => taskApi.update(id, { assignedTo: assignedTo ? parseInt(assignedTo) : null }),
    onSuccess: () => { qc.invalidateQueries(['task', id]); toast.success('Assignee updated'); },
    onError: (e) => toast.error(e.response?.data?.message || 'Error'),
  });
  const commentMut = useMutation({
    mutationFn: () => taskApi.addComment(id, comment),
    onSuccess: () => { qc.invalidateQueries(['task-comments', id]); setComment(''); toast.success('Comment added'); },
    onError: (e) => toast.error(e.response?.data?.message || 'Error'),
  });
  const editCommentMut = useMutation({
    mutationFn: ({ commentId, message }) => taskApi.editComment(commentId, message),
    onSuccess: () => { qc.invalidateQueries(['task-comments', id]); setEditingComment(null); },
  });
  const deleteCommentMut = useMutation({
    mutationFn: taskApi.deleteComment,
    onSuccess: () => qc.invalidateQueries(['task-comments', id]),
  });

  const canManage = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const overdue = task && isOverdue(task.deadline, task.status);

  if (isLoading) return <div className="loading-center"><div className="spinner" style={{ width: 32, height: 32 }}></div></div>;
  if (!task) return <div className="empty-state"><div className="empty-state-title">Task not found</div></div>;

  return (
    <div>
      <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
        <ArrowLeft size={14} /> Back
      </button>

      <div className="task-detail-header">
        <div className="task-detail-title">{task.title}</div>
        <div className="task-meta-row">
          <span className={`badge ${getStatusBadgeClass(task.status)}`}>{getStatusLabel(task.status)}</span>
          <span className={`badge ${getPriorityBadgeClass(task.priority)}`}>{getPriorityLabel(task.priority)}</span>
          {overdue && <span className="overdue-tag">⚠ Overdue</span>}
        </div>
      </div>

      <div className="task-detail-body">
        {/* Left: description + comments */}
        <div>
          {task.description && (
            <div className="card" style={{ marginBottom: 20 }}>
              <div className="card-title" style={{ marginBottom: 10 }}>Description</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                {task.description}
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              <div className="card-title">Comments ({comments.length})</div>
            </div>
            <div>
              {comments.length === 0 ? (
                <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No comments yet. Be the first to comment.
                </div>
              ) : comments.map(c => (
                <div key={c.id} className="comment">
                  <div className="user-avatar" style={{ width: 32, height: 32, flexShrink: 0 }}>
                    {initials(c.user?.firstName, c.user?.lastName)}
                  </div>
                  <div className="comment-body">
                    <div className="comment-header">
                      <span className="comment-author">{c.user?.firstName} {c.user?.lastName}</span>
                      <span className="comment-time">{timeAgo(c.createdAt)}</span>
                    </div>
                    {editingComment === c.id ? (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input className="form-input" value={editText} onChange={e => setEditText(e.target.value)} style={{ flex: 1 }} />
                        <button className="btn btn-primary btn-sm" onClick={() => editCommentMut.mutate({ commentId: c.id, message: editText })}>Save</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setEditingComment(null)}>Cancel</button>
                      </div>
                    ) : (
                      <div className="comment-text">{c.message}</div>
                    )}
                    {c.user?.id === user?.id && !editingComment && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                          onClick={() => { setEditingComment(c.id); setEditText(c.message); }}>
                          <Pencil size={11} /> Edit
                        </button>
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.72rem', padding: '2px 8px', color: 'var(--danger)' }}
                          onClick={() => deleteCommentMut.mutate(c.id)}>
                          <Trash2 size={11} /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <div className="user-avatar" style={{ width: 32, height: 32, flexShrink: 0 }}>
                {initials(user?.firstName, user?.lastName)}
              </div>
              <div style={{ flex: 1, display: 'flex', gap: 8 }}>
                <input
                  className="form-input"
                  placeholder="Write a comment…"
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && comment.trim()) { e.preventDefault(); commentMut.mutate(); } }}
                  style={{ flex: 1 }}
                />
                <button className="btn btn-primary" onClick={() => comment.trim() && commentMut.mutate()} disabled={!comment.trim() || commentMut.isPending}>
                  <Send size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* History */}
          {history.length > 0 && (
            <div className="card">
              <div className="card-header">
                <div className="card-title">Activity History</div>
              </div>
              {history.map(h => (
                <div key={h.id} className="history-item">
                  <div className="history-dot"></div>
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {h.changedBy?.firstName} {h.changedBy?.lastName}
                    </span>
                    {' '}changed <strong style={{ color: 'var(--text-primary)' }}>{h.fieldName}</strong>
                    {' '}from <span style={{ color: 'var(--text-muted)' }}>{h.oldValue || '—'}</span>
                    {' '}to <span style={{ color: 'var(--accent)' }}>{h.newValue}</span>
                    <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{timeAgo(h.createdAt)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: task info panel */}
        <div>
          <div className="task-info-panel">
            <div className="card-title" style={{ marginBottom: 12 }}>Details</div>

            <div className="task-info-row">
              <span className="task-info-label">Status</span>
              {canManage ? (
                <select className="form-select" style={{ width: 'auto', padding: '4px 8px', fontSize: '0.82rem' }}
                  value={task.status} onChange={e => statusMut.mutate(e.target.value)}>
                  {STATUSES.map(s => <option key={s} value={s}>{getStatusLabel(s)}</option>)}
                </select>
              ) : (
                <span className={`badge ${getStatusBadgeClass(task.status)}`}>{getStatusLabel(task.status)}</span>
              )}
            </div>

            <div className="task-info-row">
              <span className="task-info-label">Priority</span>
              <span className={`badge ${getPriorityBadgeClass(task.priority)}`}>{getPriorityLabel(task.priority)}</span>
            </div>

            <div className="task-info-row">
              <span className="task-info-label">Project</span>
              <span className="task-info-value">{task.projectName}</span>
            </div>

            <div className="task-info-row">
              <span className="task-info-label">Assigned To</span>
              {canManage ? (
                <select className="form-select" style={{ width: 'auto', padding: '4px 8px', fontSize: '0.82rem' }}
                  value={task.assignedTo?.id || ''} onChange={e => assignMut.mutate(e.target.value || null)}>
                  <option value="">Unassigned</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>)}
                </select>
              ) : (
                <span className="task-info-value">
                  {task.assignedTo ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}` : '—'}
                </span>
              )}
            </div>

            <div className="task-info-row">
              <span className="task-info-label">Created By</span>
              <span className="task-info-value">
                {task.createdBy ? `${task.createdBy.firstName} ${task.createdBy.lastName}` : '—'}
              </span>
            </div>

            <div className="task-info-row">
              <span className="task-info-label">Deadline</span>
              <span className="task-info-value" style={{ color: overdue ? 'var(--danger)' : 'inherit' }}>
                {formatDate(task.deadline)}
              </span>
            </div>

            <div className="task-info-row">
              <span className="task-info-label">Created</span>
              <span className="task-info-value">{formatDateTime(task.createdAt)}</span>
            </div>

            <div className="task-info-row">
              <span className="task-info-label">Updated</span>
              <span className="task-info-value">{formatDateTime(task.updatedAt)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
