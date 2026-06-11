import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { projectApi } from '../../api/projectApi';
import { userApi } from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, X, Users } from 'lucide-react';
import { formatDate } from '../../utils/helpers';

function ProjectModal({ project, onClose, onSave }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: project || {},
  });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    try { await onSave(data); onClose(); }
    catch (e) { toast.error(e.response?.data?.message || 'Error saving project'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">{project ? 'Edit Project' : 'New Project'}</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input className="form-input" {...register('name', { required: 'Name required' })} placeholder="Project name" />
            {errors.name && <div className="form-error">{errors.name.message}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" {...register('description')} placeholder="What is this project about?" />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner"></span> : (project ? 'Save Changes' : 'Create Project')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MembersModal({ project, onClose }) {
  const qc = useQueryClient();
  const { data: members = [] } = useQuery({
    queryKey: ['project-members', project.id],
    queryFn: () => projectApi.getMembers(project.id),
  });
  const { data: users = [] } = useQuery({ queryKey: ['users'], queryFn: userApi.getAll });
  const [userId, setUserId] = useState('');

  const addMut = useMutation({
    mutationFn: () => projectApi.addMember(project.id, parseInt(userId)),
    onSuccess: () => { qc.invalidateQueries(['project-members', project.id]); setUserId(''); toast.success('Member added'); },
    onError: (e) => toast.error(e.response?.data?.message || 'Error'),
  });
  const removeMut = useMutation({
    mutationFn: (uid) => projectApi.removeMember(project.id, uid),
    onSuccess: () => qc.invalidateQueries(['project-members', project.id]),
  });

  const memberIds = members.map(m => m.user?.id);
  const available = users.filter(u => !memberIds.includes(u.id));

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">Members — {project.name}</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <select className="form-select" value={userId} onChange={e => setUserId(e.target.value)} style={{ flex: 1 }}>
            <option value="">Add a member…</option>
            {available.map(u => (
              <option key={u.id} value={u.id}>{u.firstName} {u.lastName} ({u.email})</option>
            ))}
          </select>
          <button className="btn btn-primary btn-sm" onClick={() => userId && addMut.mutate()} disabled={!userId || addMut.isPending}>
            Add
          </button>
        </div>

        <div>
          {members.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <div className="empty-state-title">No members yet</div>
            </div>
          ) : members.map(m => (
            <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <div className="user-avatar">{(m.user?.firstName?.[0] || '?').toUpperCase()}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{m.user?.firstName} {m.user?.lastName}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.user?.email}</div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={() => removeMut.mutate(m.user.id)}>Remove</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Projects() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [modal, setModal] = useState(null);
  const [membersProject, setMembersProject] = useState(null);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'], queryFn: projectApi.getAll,
  });

  const createMut = useMutation({
    mutationFn: projectApi.create,
    onSuccess: () => { qc.invalidateQueries(['projects']); toast.success('Project created'); },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => projectApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries(['projects']); toast.success('Project updated'); },
  });
  const deleteMut = useMutation({
    mutationFn: projectApi.delete,
    onSuccess: () => { qc.invalidateQueries(['projects']); toast.success('Project deleted'); },
  });

  const canManage = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  if (isLoading) return <div className="loading-center"><div className="spinner" style={{ width: 32, height: 32 }}></div></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Projects</div>
          <div className="page-subtitle">{projects.length} project{projects.length !== 1 ? 's' : ''}</div>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setModal('create')}>
            <Plus size={16} /> New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <div className="empty-state-title">No projects yet</div>
            <div className="empty-state-desc">Create your first project to get started.</div>
          </div>
        </div>
      ) : (
        <div className="project-grid">
          {projects.map(project => (
            <div key={project.id} className="project-card" onClick={() => navigate(`/tasks?projectId=${project.id}`)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div className="project-card-name">{project.name}</div>
                {canManage && (
                  <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setMembersProject(project)} title="Members">
                      <Users size={14} />
                    </button>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setModal(project)} title="Edit">
                      <Pencil size={14} />
                    </button>
                    <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }}
                      onClick={() => { if (window.confirm('Delete this project?')) deleteMut.mutate(project.id); }} title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
              <div className="project-card-desc">{project.description || 'No description provided.'}</div>
              <div className="project-card-meta">
                <div className="project-card-stat"><strong>{project.taskCount}</strong> tasks</div>
                <div className="project-card-stat"><strong>{project.memberCount}</strong> members</div>
                <div className="project-card-stat" style={{ marginLeft: 'auto' }}>{formatDate(project.createdAt)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal === 'create' && (
        <ProjectModal onClose={() => setModal(null)} onSave={(data) => createMut.mutateAsync(data)} />
      )}
      {modal && modal !== 'create' && (
        <ProjectModal project={modal} onClose={() => setModal(null)}
          onSave={(data) => updateMut.mutateAsync({ id: modal.id, data })} />
      )}
      {membersProject && (
        <MembersModal project={membersProject} onClose={() => setMembersProject(null)} />
      )}
    </div>
  );
}
