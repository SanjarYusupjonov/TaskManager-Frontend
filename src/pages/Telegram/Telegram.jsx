import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { telegramApi } from '../../api/dashboardApi';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Send, Link, Unlink, Copy, Check } from 'lucide-react';

export default function Telegram() {
  const { user, setUser } = useAuth();
  const [tokenData, setTokenData] = useState(null);
  const [copied, setCopied] = useState(false);

  const generateMut = useMutation({
    mutationFn: telegramApi.generateLinkToken,
    onSuccess: (data) => {
      if (data.error) {
        toast.error(data.error);
      } else {
        setTokenData(data);
        toast.success('Link token generated!');
      }
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Error generating token'),
  });

  const unlinkMut = useMutation({
    mutationFn: telegramApi.unlink,
    onSuccess: () => {
      setUser(prev => prev ? { ...prev, telegramLinked: false } : prev);
      setTokenData(null);
      toast.success('Telegram unlinked');
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Error unlinking'),
  });

  const copyCommand = () => {
    if (tokenData?.instruction) {
      navigator.clipboard.writeText(`/link ${tokenData.token}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Telegram Integration</div>
          <div className="page-subtitle">Link your account to receive task notifications via Telegram</div>
        </div>
      </div>

      <div className="telegram-card">
        {/* Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, padding: 16,
          background: 'var(--bg-base)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
          <Send size={20} style={{ color: user?.telegramLinked ? 'var(--accent)' : 'var(--text-muted)' }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              {user?.telegramLinked ? 'Telegram is linked' : 'Telegram is not linked'}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
              {user?.telegramLinked
                ? 'You will receive task assignment and deadline notifications.'
                : 'Link your Telegram account to get real-time task notifications.'}
            </div>
          </div>
          <div style={{ marginLeft: 'auto' }}>
            {user?.telegramLinked ? (
              <span style={{ background: 'rgba(34,197,94,0.15)', color: 'var(--accent)',
                padding: '3px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700 }}>
                ● Active
              </span>
            ) : (
              <span style={{ background: 'rgba(74,99,88,0.3)', color: 'var(--text-muted)',
                padding: '3px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700 }}>
                ○ Inactive
              </span>
            )}
          </div>
        </div>

        {!user?.telegramLinked ? (
          <>
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>How to link</div>
              <ol style={{ paddingLeft: 20, color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 2 }}>
                <li>Click <strong style={{ color: 'var(--accent)' }}>Generate Link Token</strong> below</li>
                <li>Open Telegram and find <strong style={{ color: 'var(--text-primary)' }}>@TaskManagerBot</strong></li>
                <li>Send the command shown in the token box</li>
                <li>Your account will be linked automatically</li>
              </ol>
            </div>

            <button
              className="btn btn-primary"
              onClick={() => generateMut.mutate()}
              disabled={generateMut.isPending}
              style={{ marginBottom: tokenData ? 16 : 0 }}
            >
              {generateMut.isPending ? <span className="spinner"></span> : <Link size={16} />}
              Generate Link Token
            </button>

            {tokenData && !tokenData.error && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
                  Your link command
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div className="telegram-token-box" style={{ flex: 1 }}>
                    /link {tokenData.token}
                  </div>
                  <button className="btn btn-secondary btn-icon" onClick={copyCommand} title="Copy command">
                    {copied ? <Check size={16} color="var(--accent)" /> : <Copy size={16} />}
                  </button>
                </div>
                <div style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--text-muted)', background: 'var(--bg-base)',
                  border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px 12px' }}>
                  💡 {tokenData.instruction}
                </div>
                <div style={{ marginTop: 8, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Token expires in 15 minutes. Generate a new one if it expires.
                </div>
              </div>
            )}
          </>
        ) : (
          <div>
            <div style={{ marginBottom: 16, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Your Telegram account is connected and you are receiving notifications. You can unlink your account below.
            </div>
            <button
              className="btn btn-danger"
              onClick={() => { if (window.confirm('Unlink your Telegram account?')) unlinkMut.mutate(); }}
              disabled={unlinkMut.isPending}
            >
              {unlinkMut.isPending ? <span className="spinner"></span> : <Unlink size={16} />}
              Unlink Telegram
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
