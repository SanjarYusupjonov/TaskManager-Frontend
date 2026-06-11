import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { taskApi } from '../../api/taskApi';
import { projectApi } from '../../api/projectApi';
import { userApi } from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, X, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import {
  formatDate, getStatusBadgeClass, getPriorityBadgeClass,
  getStatusLabel, getPriorityLabel, initials, isOverdue
} from '../../utils/helpers';

const STATUSES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'CANCELLED'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

function TaskModal({ task, onClose, onSave }) {
  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: projectApi.getAll });
  const { data: users = [] } = useQuery({ queryKey: ['users'], queryFn: userApi.getAll });
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: task ? {
      ...task,
      projectId: task.projectId,
      assignedTo: task.assignedTo?.id,
      deadline: task.deadline ? task.deadline.slice(0, 16) : '',
    } : { priority: 'MEDIUM', status: 'TODO' },
  });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const payload = {
        ...data,
        projectId: data.projectId ? parseInt(data.projectId) : undefined,
        assignedTo: data.assignedTo ? parseInt(data.assignedTo) : undefined,
        deadline: data.deadline || undefined,
      };
      await onSave(payload);
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Error saving task');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">{task ? 'Edit Task' : 'New Task'}</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form-group">
            <label className="form-label">Title</label>
            <input className="form-input" {...register('title', { required: 'Title required', minLength: { value: 3, message: 'Min 3 characters' } })} placeholder="Task title" />
            {errors.title && <div className="form-error">{errors.title.message}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" {...register('description')} placeholder="Describe the task…" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Project</label>
              <select className="form-select" {...register('projectId', { required: 'Project required' })}>
                <option value="">Select project</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              {errors.projectId && <div className="form-error">{errors.projectId.message}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Assign To</label>
              <select className="form-select" {...register('assignedTo')}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" {...register('priority')}>
                {PRIORITIES.map(p => <option key={p} value={p}>{getPriorityLabel(p)}</option>)}
              </select>
            </div>
            {task && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" {...register('status')}>
                  {STATUSES.map(s => <option key={s} value={s}>{getStatusLabel(s)}</option>)}
                </select>
              </div>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">Deadline</label>
            <input className="form-input" type="datetime-local" {...register('deadline')} />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner"></span> : (task ? 'Save Changes' : 'Create Task')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Tasks() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();
  const [modal, setModal] = useState(null);
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState({
    projectId: searchParams.get('projectId') || '',
    assignedTo: '',
    status: '',
    priority: '',
    search: '',
  });

  useEffect(() => {
    const pid = searchParams.get('projectId');
    if (pid) setFilters(f => ({ ...f, projectId: pid }));
  }, [searchParams]);

  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: projectApi.getAll });
  const { data: users = [] } = useQuery({ queryKey: ['users'], queryFn: userApi.getAll });

  const queryParams = {
    page, size: 20,
    ...(filters.projectId && { projectId: filters.projectId }),
    ...(filters.assignedTo && { assignedTo: filters.assignedTo }),
    ...(filters.status && { status: filters.status }),
    ...(filters.priority && { priority: filters.priority }),
    ...(filters.search && { search: filters.search }),
  };

  const { data: tasksPage, isLoading } = useQuery({
    queryKey: ['tasks', queryParams],
    queryFn: () => taskApi.search(queryParams),
  });

  const tasks = tasksPage?.content || [];
  const totalPages = tasksPage?.totalPages || 0;

  const createMut = useMutation({
    mutationFn: taskApi.create,
    onSuccess: () => { qc.invalidateQueries(['tasks']); qc.invalidateQueries(['dashboard']); toast.success('Task created'); },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => taskApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries(['tasks']); toast.success('Task updated'); },
  });
  const deleteMut = useMutation({
    mutationFn: taskApi.delete,
    onSuccess: () => { qc.invalidateQueries(['tasks']); qc.invalidateQueries(['dashboard']); toast.success('Task deleted'); },
  });

  const canManage = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Tasks</div>
          <div className="page-subtitle">{tasksPage?.totalElements ?? 0} total tasks</div>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setModal('create')}>
            <Plus size={16} /> New Task
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="form-input"
            placeholder="Search tasks…"
            style={{ paddingLeft: 30, width: 200 }}
            value={filters.search}
            onChange={e => { setFilters(f => ({ ...f, search: e.target.value })); setPage(0); }}
          />
        </div>
        <select className="form-select" value={filters.projectId} onChange={e => { setFilters(f => ({ ...f, projectId: e.target.value })); setPage(0); }}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="form-select" value={filters.status} onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setPage(0); }}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{getStatusLabel(s)}</option>)}
        </select>
        <select className="form-select" value={filters.priority} onChange={e => { setFilters(f => ({ ...f, priority: e.target.value })); setPage(0); }}>
          <option value="">All Priorities</option>
          {PRIORITIES.map(p => <option key={p} value={p}>{getPriorityLabel(p)}</option>)}
        </select>
        <select className="form-select" value={filters.assignedTo} onChange={e => { setFilters(f => ({ ...f, assignedTo: e.target.value })); setPage(0); }}>
          <option value="">All Assignees</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>)}
        </select>
        {Object.values(filters).some(Boolean) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setFilters({ projectId: '', assignedTo: '', status: '', priority: '', search: '' }); setPage(0); }}>
            <X size={14} /> Clear
          </button>
        )}
      </div>

      <div className="table-container">
        {isLoading ? (
          <div className="loading-center"><div className="spinner"></div></div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-title">No tasks found</div>
            <div className="empty-state-desc">Try adjusting your filters or create a new task.</div>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Project</th>
                <th>Assigned To</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Deadline</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id} style={{ cursor: 'pointer' }}>
                  <td onClick={() => navigate(`/tasks/${task.id}`)}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{task.title}</div>
                    {isOverdue(task.deadline, task.status) && (
                      <span className="overdue-tag">⚠ Overdue</span>
                    )}
                  </td>
                  <td onClick={() => navigate(`/tasks/${task.id}`)}>{task.projectName}</td>
                  <td onClick={() => navigate(`/tasks/${task.id}`)}>
                    {task.assignedTo ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div className="user-avatar" style={{ width: 24, height: 24, fontSize: '0.65rem' }}>
                          {initials(task.assignedTo.firstName, task.assignedTo.lastName)}
                        </div>
                        <span>{task.assignedTo.firstName} {task.assignedTo.lastName}</span>
                      </div>
                    ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td onClick={() => navigate(`/tasks/${task.id}`)}>
                    <span className={`badge ${getPriorityBadgeClass(task.priority)}`}>{getPriorityLabel(task.priority)}</span>
                  </td>
                  <td onClick={() => navigate(`/tasks/${task.id}`)}>
                    <span className={`badge ${getStatusBadgeClass(task.status)}`}>{getStatusLabel(task.status)}</span>
                  </td>
                  <td onClick={() => navigate(`/tasks/${task.id}`)} style={{ color: isOverdue(task.deadline, task.status) ? 'var(--danger)' : 'inherit' }}>
                    {formatDate(task.deadline)}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {canManage && (
                        <button className="btn btn-ghost btn-sm" onClick={() => setModal(task)} title="Edit">Edit</button>
                      )}
                      {canManage && (
                        <button className="btn btn-danger btn-sm" title="Delete"
                          onClick={() => { if (window.confirm('Delete this task?')) deleteMut.mutate(task.id); }}>
                          Del
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            <button onClick={() => setPage(p => p - 1)} disabled={page === 0}><ChevronLeft size={14} /></button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              const p = totalPages <= 7 ? i : Math.max(0, Math.min(page - 3, totalPages - 7)) + i;
              return (
                <button key={p} className={page === p ? 'active' : ''} onClick={() => setPage(p)}>
                  {p + 1}
                </button>
              );
            })}
            <button onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}><ChevronRight size={14} /></button>
          </div>
        )}
      </div>

      {modal === 'create' && (
        <TaskModal onClose={() => setModal(null)} onSave={(data) => createMut.mutateAsync(data)} />
      )}
      {modal && modal !== 'create' && (
        <TaskModal task={modal} onClose={() => setModal(null)}
          onSave={(data) => updateMut.mutateAsync({ id: modal.id, data })} />
      )}
    </div>
  );
}
