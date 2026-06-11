import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { userApi } from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, X, Shield } from 'lucide-react';
import { formatDate, getRoleBadgeClass, initials } from '../../utils/helpers';

const ROLES = ['ADMIN', 'MANAGER', 'EMPLOYEE'];

function UserModal({ user: editUser, onClose, onSave }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: editUser || { role: 'EMPLOYEE' },
  });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    try { await onSave(data); onClose(); }
    catch (e) { toast.error(e.response?.data?.message || 'Error saving user'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">{editUser ? 'Edit User' : 'New User'}</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input className="form-input" {...register('firstName', { required: 'Required' })} />
              {errors.firstName && <div className="form-error">{errors.firstName.message}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input className="form-input" {...register('lastName', { required: 'Required' })} />
              {errors.lastName && <div className="form-error">{errors.lastName.message}</div>}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input className="form-input" {...register('username', { required: 'Required' })} />
            {errors.username && <div className="form-error">{errors.username.message}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" {...register('email', { required: 'Required' })} />
            {errors.email && <div className="form-error">{errors.email.message}</div>}
          </div>
          {!editUser && (
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" {...register('password', {
                required: 'Required',
                minLength: { value: 6, message: 'Min 6 characters' }
              })} />
              {errors.password && <div className="form-error">{errors.password.message}</div>}
            </div>
          )}
          {/* Role shown in modal only for create; editing role uses separate assignRole endpoint */}
          {!editUser && (
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-select" {...register('role', { required: 'Required' })}>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner"></span> : (editUser ? 'Save Changes' : 'Create User')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AssignRoleModal({ user: targetUser, onClose }) {
  const qc = useQueryClient();
  const [role, setRole] = useState(targetUser.role);
  const [loading, setLoading] = useState(false);

  const save = async () => {
    setLoading(true);
    try {
      await userApi.assignRole(targetUser.id, role);
      qc.invalidateQueries(['users']);
      toast.success('Role updated');
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Error updating role');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 360 }}>
        <div className="modal-header">
          <div className="modal-title">Assign Role</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <div style={{ marginBottom: 16, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Changing role for <strong style={{ color: 'var(--text-primary)' }}>{targetUser.firstName} {targetUser.lastName}</strong>
        </div>
        <div className="form-group">
          <label className="form-label">Role</label>
          <select className="form-select" value={role} onChange={e => setRole(e.target.value)}>
            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save} disabled={loading}>
            {loading ? <span className="spinner"></span> : 'Save Role'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Users() {
  const { user: currentUser } = useAuth();
  const qc = useQueryClient();
  const [modal, setModal] = useState(null);
  const [roleModal, setRoleModal] = useState(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'], queryFn: userApi.getAll,
  });

  const createMut = useMutation({
    mutationFn: userApi.create,
    onSuccess: () => { qc.invalidateQueries(['users']); toast.success('User created'); },
    onError: (e) => toast.error(e.response?.data?.message || 'Error creating user'),
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => userApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries(['users']); toast.success('User updated'); },
    onError: (e) => toast.error(e.response?.data?.message || 'Error'),
  });
  const deleteMut = useMutation({
    mutationFn: userApi.delete,
    onSuccess: () => { qc.invalidateQueries(['users']); toast.success('User deleted'); },
    onError: (e) => toast.error(e.response?.data?.message || 'Error'),
  });

  if (isLoading) return <div className="loading-center"><div className="spinner" style={{ width: 32, height: 32 }}></div></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Users</div>
          <div className="page-subtitle">{users.length} users registered</div>
        </div>
        <button className="btn btn-primary" onClick={() => setModal('create')}>
          <Plus size={16} /> New User
        </button>
      </div>

      <div className="table-container">
        {users.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👤</div>
            <div className="empty-state-title">No users found</div>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Telegram</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="user-avatar">{initials(u.firstName, u.lastName)}</div>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {u.firstName} {u.lastName}
                      </span>
                    </div>
                  </td>
                  <td>@{u.username}</td>
                  <td>{u.email}</td>
                  <td><span className={`badge ${getRoleBadgeClass(u.role)}`}>{u.role}</span></td>
                  <td>
                    {u.telegramLinked
                      ? <span style={{ color: 'var(--success)', fontSize: '0.8rem', fontWeight: 600 }}>✓ Linked</span>
                      : <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Not linked</span>}
                  </td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setModal(u)} title="Edit profile">
                        <Pencil size={13} />
                      </button>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setRoleModal(u)} title="Assign role"
                        style={{ color: 'var(--accent)' }}>
                        <Shield size={13} />
                      </button>
                      {currentUser?.id !== u.id && (
                        <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }}
                          onClick={() => { if (window.confirm('Delete this user?')) deleteMut.mutate(u.id); }} title="Delete">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal === 'create' && (
        <UserModal onClose={() => setModal(null)} onSave={(data) => createMut.mutateAsync(data)} />
      )}
      {modal && modal !== 'create' && (
        <UserModal user={modal} onClose={() => setModal(null)}
          onSave={(data) => updateMut.mutateAsync({ id: modal.id, data })} />
      )}
      {roleModal && (
        <AssignRoleModal user={roleModal} onClose={() => setRoleModal(null)} />
      )}
    </div>
  );
}
