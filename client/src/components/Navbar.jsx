import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Container,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import LogoutIcon from '@mui/icons-material/Logout';
import { clearAuth, getStoredUser } from '../api/client';

export default function Navbar() {
  const navigate = useNavigate();
  const user = getStoredUser();

  function handleLogout() {
    clearAuth();
    navigate('/auth', { replace: true });
  }

  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : '?';

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        borderBottom: '1px solid',
        borderColor: 'divider',
        backgroundColor: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ justifyContent: 'space-between', minHeight: 64 }}>
          <Stack
            component={RouterLink}
            to="/"
            direction="row"
            spacing={1.25}
            alignItems="center"
            sx={{ color: 'text.primary', textDecoration: 'none' }}
          >
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2,
                bgcolor: 'primary.main',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SchoolIcon fontSize="small" />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>
              Study Planner AI
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1.5} alignItems="center">
            {user && (
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{ display: { xs: 'none', sm: 'flex' } }}
              >
                <Avatar
                  sx={{
                    width: 30,
                    height: 30,
                    fontSize: '0.85rem',
                    bgcolor: 'primary.light',
                    color: '#fff',
                  }}
                >
                  {initial}
                </Avatar>
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                  שלום, {user.name}
                </Typography>
              </Stack>
            )}
            <Button
              variant="outlined"
              color="inherit"
              size="small"
              startIcon={<LogoutIcon fontSize="small" />}
              onClick={handleLogout}
              sx={{ borderColor: 'divider' }}
            >
              התנתקות
            </Button>
          </Stack>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
