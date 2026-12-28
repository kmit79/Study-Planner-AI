import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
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

  function handleTabChange(_, nextMode) {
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
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #eff6ff 0%, #f4f6f9 55%, #ecfdf5 100%)',
        py: 4,
      }}
    >
      <Container maxWidth="xs">
        <Card sx={{ borderRadius: 3, boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)' }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Stack alignItems="center" spacing={1} sx={{ mb: 3 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2.5,
                  bgcolor: 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 0.5,
                }}
              >
                <SchoolIcon fontSize="medium" />
              </Box>
              <Typography variant="h5" component="h1" align="center">
                Study Planner AI
              </Typography>
              <Typography variant="body2" color="text.secondary" align="center">
                מערכת לניהול לימודים אישית ותכנון בעזרת AI
              </Typography>
            </Stack>

            <Tabs
              value={mode}
              onChange={handleTabChange}
              variant="fullWidth"
              sx={{
                mb: 2.5,
                bgcolor: '#f1f5f9',
                borderRadius: 2,
                p: 0.5,
                minHeight: 40,
                '& .MuiTab-root': {
                  minHeight: 34,
                  borderRadius: 1.5,
                  fontWeight: 600,
                },
                '& .Mui-selected': {
                  bgcolor: '#fff',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                },
                '& .MuiTabs-indicator': {
                  display: 'none',
                },
              }}
            >
              <Tab value="login" label="התחברות" />
              <Tab value="register" label="הרשמה" />
            </Tabs>

            <Stack spacing={2}>
              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert severity="success">{success}</Alert>}

              <Box component="form" onSubmit={handleSubmit} noValidate>
                <Stack spacing={2}>
                  {mode === 'register' && (
                    <TextField
                      label="שם מלא"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="לדוגמה: דנה כהן"
                      autoComplete="name"
                      required
                      fullWidth
                      size="small"
                    />
                  )}

                  <TextField
                    label={'כתובת דוא"ל'}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    required
                    fullWidth
                    size="small"
                    slotProps={{ htmlInput: { dir: 'ltr' } }}
                  />

                  <TextField
                    label="סיסמה"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="לפחות 6 תווים"
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    required
                    fullWidth
                    size="small"
                    slotProps={{ htmlInput: { dir: 'ltr' } }}
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
                    sx={{ py: 1.15, mt: 0.5 }}
                  >
                    {loading
                      ? 'שולח...'
                      : mode === 'register'
                      ? 'יצירת חשבון'
                      : 'כניסה למערכת'}
                  </Button>
                </Stack>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
