import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Zap, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm();

  if (user) return <Navigate to="/dashboard" replace />;

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await login({
        usernameOrEmail: data.email,   // ✅ FIXED HERE
        password: data.password
      });

      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-logo">
          <div className="login-logo-icon">
            <Zap size={22} color="#fff" />
          </div>
          <div>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '1.15rem',
              letterSpacing: '-0.02em'
            }}>
              TaskFlow
            </div>
            <div style={{
              fontSize: '0.72rem',
              color: 'var(--text-muted)',
              letterSpacing: '0.08em',
              textTransform: 'uppercase'
            }}>
              Task Management
            </div>
          </div>
        </div>

        <div className="login-heading">Sign in</div>
        <div className="login-sub">Enter your credentials to continue</div>

        <form onSubmit={handleSubmit(onSubmit)}>

          {/* EMAIL / USERNAME */}
          <div className="form-group">
            <label className="form-label">Email or Username</label>
            <input
              className="form-input"
              type="text"
              placeholder="you@company.com or username"
              {...register('email', {
                required: 'Email or username is required'
              })}
            />
            {errors.email && (
              <div className="form-error">{errors.email.message}</div>
            )}
          </div>

          {/* PASSWORD */}
          <div className="form-group" style={{ position: 'relative' }}>
            <label className="form-label">Password</label>
            <input
              className="form-input"
              type={showPass ? 'text' : 'password'}
              placeholder="••••••••"
              style={{ paddingRight: 40 }}
              {...register('password', {
                required: 'Password is required'
              })}
            />

            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              style={{
                position: 'absolute',
                right: 10,
                top: 30,
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>

            {errors.password && (
              <div className="form-error">{errors.password.message}</div>
            )}
          </div>

          {/* SUBMIT */}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{
              width: '100%',
              justifyContent: 'center',
              marginTop: 8,
              padding: '11px'
            }}
          >
            {loading ? <span className="spinner"></span> : 'Sign in'}
          </button>
        </form>

        {/* DEMO INFO */}
        <div
          style={{
            marginTop: 20,
            padding: '14px',
            background: 'var(--bg-base)',
            borderRadius: 'var(--radius)',
            fontSize: '0.78rem',
            color: 'var(--text-muted)'
          }}
        >
          <strong style={{ color: 'var(--text-secondary)' }}>
            Default admin:
          </strong>
          <br />
          admin@taskmanager.com / admin123
        </div>
      </div>
    </div>
  );
}