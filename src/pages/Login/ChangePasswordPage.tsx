import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, FormField, Input } from '../../components/ui';
import { changePassword } from '../../api/auth';
import type { EventsRevokeState } from '../../api/auth';
import { toApiClientError } from '../../api/errors';
import { useAuth } from '../../auth/useAuth';
import { homePathFor } from '../../auth/homePath';
import EventsRevokeNotice from '../../components/auth/EventsRevokeNotice';
import '../../components/auth/revoke.css';
import './login.css';

function passwordAcceptable(password: string, username?: string | null): string | null {
  if (password.length < 8 || password.length > 72) return '新密码需要 8 到 72 位。';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return '新密码需要同时包含字母和数字。';
  }
  if (username && password.toLowerCase() === username.toLowerCase()) {
    return '新密码不能与账号相同。';
  }
  return null;
}

export default function ChangePasswordPage() {
  const { currentUser, replaceSession } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [revoke, setRevoke] = useState<EventsRevokeState | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('两次输入的新密码不一致。');
      return;
    }
    const invalid = passwordAcceptable(newPassword, currentUser?.username);
    if (invalid) {
      setError(invalid);
      return;
    }
    setSubmitting(true);
    try {
      const result = await changePassword({ currentPassword, newPassword });
      replaceSession(result);
      setRevoke(result.eventsRevoke);
      setDone(true);
    } catch (err) {
      setError(toApiClientError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-page__panel">
        <div className="login-page__brand">
          <h1 className="login-page__title">修改密码</h1>
          <p className="login-page__subtitle">
            {currentUser?.mustChangePassword
              ? '首次登录需要先设置新密码，完成后才能进入业务页面。'
              : '修改后需要使用新密码，旧的活动凭证会失效。'}
          </p>
        </div>
        {done ? (
          <div>
            <EventsRevokeNotice state={revoke} />
            <Button
              type="button"
              variant="primary"
              block
              onClick={() => navigate(homePathFor(currentUser), { replace: true })}
            >
              进入工作台
            </Button>
          </div>
        ) : (
          <form className="login-page__form" onSubmit={handleSubmit}>
            <FormField label="当前密码" htmlFor="currentPassword" required>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={submitting}
              />
            </FormField>
            <FormField label="新密码" htmlFor="newPassword" required>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={submitting}
              />
            </FormField>
            <FormField label="确认新密码" htmlFor="confirmPassword" required>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={submitting}
              />
            </FormField>
            {error && <div className="login-page__error">{error}</div>}
            <Button type="submit" variant="primary" block disabled={submitting}>
              {submitting ? '保存中…' : '保存新密码'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
