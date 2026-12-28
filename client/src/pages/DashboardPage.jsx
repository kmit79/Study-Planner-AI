import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { apiRequest, clearAuth } from '../api/client';
import Navbar from '../components/Navbar';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Course form state (used for both add and edit)
  const [courseName, setCourseName] = useState('');
  const [courseDescription, setCourseDescription] = useState('');
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation dialog state
  const [courseToDelete, setCourseToDelete] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const courseList = await apiRequest('/api/courses');
      setCourses(courseList);

      if (courseList.length === 0) {
        setAllTasks([]);
        return;
      }

      const taskArrays = await Promise.all(
        courseList.map((course) => apiRequest(`/api/courses/${course._id}/tasks`))
      );
      setAllTasks(taskArrays.flat());
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        navigate('/auth', { replace: true });
        return;
      }
      setError(err.message || 'טעינת הנתונים נכשלה.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function resetForm() {
    setCourseName('');
    setCourseDescription('');
    setEditingCourseId(null);
  }

  function startEdit(course) {
    setEditingCourseId(course._id);
    setCourseName(course.name);
    setCourseDescription(course.description || '');
    setError('');
  }

  async function handleSubmitCourse(e) {
    e.preventDefault();
    const trimmedName = courseName.trim();
    if (!trimmedName) {
      setError('יש להזין שם קורס.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      if (editingCourseId) {
        const updated = await apiRequest(`/api/courses/${editingCourseId}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: trimmedName,
            description: courseDescription.trim(),
          }),
        });
        setCourses((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
      } else {
        const created = await apiRequest('/api/courses', {
          method: 'POST',
          body: JSON.stringify({
            name: trimmedName,
            description: courseDescription.trim(),
          }),
        });
        setCourses((prev) => [created, ...prev]);
      }
      resetForm();
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        navigate('/auth', { replace: true });
        return;
      }
      setError(err.message || 'שמירת הקורס נכשלה.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDeleteCourse() {
    if (!courseToDelete) return;
    const target = courseToDelete;
    setCourseToDelete(null);
    setError('');

    try {
      await apiRequest(`/api/courses/${target._id}`, { method: 'DELETE' });
      setCourses((prev) => prev.filter((c) => c._id !== target._id));
      setAllTasks((prev) => prev.filter((t) => t.courseId !== target._id));
      if (editingCourseId === target._id) {
        resetForm();
      }
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        navigate('/auth', { replace: true });
        return;
      }
      setError(err.message || 'מחיקת הקורס נכשלה.');
    }
  }

  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.completed).length;
  const openTasks = totalTasks - completedTasks;
  const completionPercent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Navbar />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" component="h1">
              לוח בקרה
            </Typography>
            <Typography variant="body2" color="text.secondary">
              סיכום התקדמות הלימודים וניהול הקורסים האישיים שלך
            </Typography>
          </Box>

          {error && <Alert severity="error">{error}</Alert>}

          {/* Progress Stats */}
          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={4}>
              <Card sx={{ height: '100%' }}>
                <CardContent
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        משימות פתוחות
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 700 }}>
                        {openTasks}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 2,
                        bgcolor: '#fef3c7',
                        color: '#b45309',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AssignmentOutlinedIcon />
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={4}>
              <Card sx={{ height: '100%' }}>
                <CardContent
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        משימות שהושלמו
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 700 }}>
                        {completedTasks}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 2,
                        bgcolor: '#dcfce7',
                        color: '#15803d',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <CheckCircleOutlineIcon />
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={4}>
              <Card sx={{ height: '100%' }}>
                <CardContent
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        אחוז השלמה
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 700 }}>
                        {completionPercent}%
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 2,
                        bgcolor: '#dbeafe',
                        color: '#1d4ed8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <TrendingUpIcon />
                    </Box>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={completionPercent}
                    sx={{ mt: 1.5, height: 6, borderRadius: 3 }}
                  />
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Add / Edit Course */}
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                {editingCourseId ? 'עריכת קורס' : 'הוספת קורס חדש'}
              </Typography>
              <Box component="form" onSubmit={handleSubmitCourse}>
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  spacing={2}
                  alignItems={{ xs: 'stretch', md: 'center' }}
                >
                  <TextField
                    label="שם הקורס"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    placeholder="לדוגמה: JavaScript"
                    required
                    size="small"
                    sx={{ minWidth: { md: 240 } }}
                  />
                  <TextField
                    label="תיאור קצר"
                    value={courseDescription}
                    onChange={(e) => setCourseDescription(e.target.value)}
                    placeholder="תיאור הקורס (לא חובה)"
                    size="small"
                    fullWidth
                  />
                  <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={submitting}
                      startIcon={editingCourseId ? <SaveIcon /> : <AddIcon />}
                    >
                      {submitting
                        ? 'שומר...'
                        : editingCourseId
                        ? 'שמירת שינויים'
                        : 'הוספת קורס'}
                    </Button>
                    {editingCourseId && (
                      <Button variant="outlined" color="inherit" onClick={resetForm}>
                        ביטול
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Box>
            </CardContent>
          </Card>

          {/* Courses Table */}
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                הקורסים שלי
              </Typography>

              {loading ? (
                <Stack alignItems="center" sx={{ py: 5 }}>
                  <CircularProgress size={32} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                    טוען קורסים...
                  </Typography>
                </Stack>
              ) : courses.length === 0 ? (
                <Box sx={{ py: 4, textAlign: 'center' }}>
                  <Typography color="text.secondary">
                    אין עדיין קורסים. הוסיפו את הקורס הראשון שלכם למעלה.
                  </Typography>
                </Box>
              ) : (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>שם הקורס</TableCell>
                        <TableCell>תיאור</TableCell>
                        <TableCell>משימות</TableCell>
                        <TableCell align="left">פעולות</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {courses.map((course) => {
                        const courseTasks = allTasks.filter((t) => t.courseId === course._id);
                        const doneCount = courseTasks.filter((t) => t.completed).length;
                        const allDone = courseTasks.length > 0 && doneCount === courseTasks.length;

                        return (
                          <TableRow key={course._id} hover>
                            <TableCell sx={{ fontWeight: 600 }}>{course.name}</TableCell>
                            <TableCell sx={{ color: 'text.secondary' }}>
                              {course.description || '—'}
                            </TableCell>
                            <TableCell>
                              <Chip
                                size="small"
                                label={`${doneCount} / ${courseTasks.length} הושלמו`}
                                color={allDone ? 'success' : 'default'}
                                variant={allDone ? 'filled' : 'outlined'}
                              />
                            </TableCell>
                            <TableCell align="left">
                              <Stack direction="row" spacing={1} justifyContent="flex-end">
                                <Button
                                  component={RouterLink}
                                  to={`/courses/${course._id}`}
                                  variant="contained"
                                  size="small"
                                  startIcon={<OpenInNewIcon fontSize="small" />}
                                >
                                  כניסה
                                </Button>
                                <Button
                                  variant="outlined"
                                  color="inherit"
                                  size="small"
                                  startIcon={<EditOutlinedIcon fontSize="small" />}
                                  onClick={() => startEdit(course)}
                                  sx={{ borderColor: 'divider' }}
                                >
                                  עריכה
                                </Button>
                                <Button
                                  variant="outlined"
                                  color="error"
                                  size="small"
                                  startIcon={<DeleteOutlineIcon fontSize="small" />}
                                  onClick={() => setCourseToDelete(course)}
                                >
                                  מחיקה
                                </Button>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Stack>
      </Container>

      {/* Delete Course Confirmation Dialog */}
      <Dialog open={Boolean(courseToDelete)} onClose={() => setCourseToDelete(null)}>
        <DialogTitle>מחיקת קורס</DialogTitle>
        <DialogContent>
          <DialogContentText>
            האם למחוק את הקורס &quot;{courseToDelete?.name}&quot;? פעולה זו תמחק גם את כל המשימות
            המשויכות אליו.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCourseToDelete(null)} color="inherit">
            ביטול
          </Button>
          <Button onClick={handleConfirmDeleteCourse} color="error" variant="contained">
            מחיקה
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
