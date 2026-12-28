import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest, getToken, setAuth } from '../api/client';

export default function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (getToken()) {
    return <Navigate to="/" replace />;
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setSuccess('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (mode === 'register' && !trimmedName) {
      setError('יש להזין שם מלא.');
      return;
    }
    if (!trimmedEmail || !password) {
      setError('יש להזין כתובת דוא"ל וסיסמה.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError('הסיסמה חייבת להכיל לפחות 6 תווים.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name: trimmedName, email: trimmedEmail, password }),
        });
        setSuccess('ההרשמה הושלמה בהצלחה! כעת ניתן להתחבר.');
        setMode('login');
        setPassword('');
      } else {
        const data = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: trimmedEmail, password }),
        });
        setAuth(data.token, data.user);
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'אירעה שגיאה, נסו שוב.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card card">
        <h1 className="auth-title">Study Planner AI</h1>
        <p className="auth-subtitle">מערכת לניהול לימודים אישית ותכנון בעזרת AI</p>

        <div className="tab-row">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            התחברות
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            הרשמה
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="form">
          {mode === 'register' && (
            <label className="field">
              <span>שם מלא</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="לדוגמה: דנה כהן"
                autoComplete="name"
                required
              />
            </label>
          )}

          <label className="field">
            <span>כתובת דוא"ל</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              dir="ltr"
              required
            />
          </label>

          <label className="field">
            <span>סיסמה</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="לפחות 6 תווים"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              dir="ltr"
              required
            />
          </label>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading
              ? 'שולח...'
              : mode === 'register'
              ? 'יצירת חשבון'
              : 'כניסה למערכת'}
          </button>
        </form>
      </div>
    </div>
  );
}
