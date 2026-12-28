import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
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
  LinearProgress,
  Paper,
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
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { apiRequest, clearAuth } from '../api/client';
import Navbar from '../components/Navbar';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('he-IL');
}

function toInputDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
}

export default function CoursePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Task form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [savingTask, setSavingTask] = useState(false);

  // Delete confirmation dialog state
  const [taskToDelete, setTaskToDelete] = useState(null);

  // AI study plan state
  const [goal, setGoal] = useState('');
  const [hours, setHours] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selectedSuggestionIdx, setSelectedSuggestionIdx] = useState(null);
  const [suggestionDueDate, setSuggestionDueDate] = useState('');
  const [addingSuggestion, setAddingSuggestion] = useState(false);

  const loadCourseData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [courseList, taskList] = await Promise.all([
        apiRequest('/api/courses'),
        apiRequest(`/api/courses/${id}/tasks`),
      ]);
      const found = courseList.find((c) => c._id === id);
      if (!found) {
        setError('הקורס לא נמצא או שאין לך הרשאה לצפות בו.');
        setCourse(null);
        setTasks([]);
        return;
      }
      setCourse(found);
      setTasks(taskList);
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        navigate('/auth', { replace: true });
        return;
      }
      setError(err.message || 'טעינת פרטי הקורס נכשלה.');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadCourseData();
  }, [loadCourseData]);

  function resetTaskForm() {
    setTitle('');
    setDescription('');
    setDueDate('');
    setEditingTaskId(null);
  }

  function startEditTask(task) {
    setEditingTaskId(task._id);
    setTitle(task.title);
    setDescription(task.description || '');
    setDueDate(toInputDate(task.dueDate));
    setError('');
  }

  async function handleSubmitTask(e) {
    e.preventDefault();
    if (!title.trim() || !dueDate) {
      setError('יש להזין כותרת ותאריך יעד למשימה.');
      return;
    }

    setSavingTask(true);
    setError('');
    try {
      if (editingTaskId) {
        const updated = await apiRequest(`/api/tasks/${editingTaskId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            dueDate,
          }),
        });
        setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
      } else {
        const created = await apiRequest(`/api/courses/${id}/tasks`, {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            dueDate,
          }),
        });
        setTasks((prev) => [...prev, created]);
      }
      resetTaskForm();
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        navigate('/auth', { replace: true });
        return;
      }
      setError(err.message || 'שמירת המשימה נכשלה.');
    } finally {
      setSavingTask(false);
    }
  }

  async function handleToggleComplete(task) {
    setError('');
    try {
      const updated = await apiRequest(`/api/tasks/${task._id}`, {
        method: 'PUT',
        body: JSON.stringify({ completed: !task.completed }),
      });
      setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        navigate('/auth', { replace: true });
        return;
      }
      setError(err.message || 'עדכון סטטוס המשימה נכשל.');
    }
  }

  async function handleConfirmDeleteTask() {
    if (!taskToDelete) return;
    const target = taskToDelete;
    setTaskToDelete(null);
    setError('');

    try {
      await apiRequest(`/api/tasks/${target._id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t._id !== target._id));
      if (editingTaskId === target._id) {
        resetTaskForm();
      }
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        navigate('/auth', { replace: true });
        return;
      }
      setError(err.message || 'מחיקת המשימה נכשלה.');
    }
  }

  async function handleGeneratePlan(e) {
    if (e) e.preventDefault();
    setAiError('');
    setSelectedSuggestionIdx(null);
    setSuggestionDueDate('');

    const trimmedGoal = goal.trim();
    const numericHours = Number(hours);

    if (!trimmedGoal) {
      setAiError('יש להזין יעד לימודי.');
      return;
    }
    if (!Number.isFinite(numericHours) || numericHours <= 0) {
      setAiError('מספר השעות הפנויות חייב להיות גדול מאפס.');
      return;
    }

    setAiLoading(true);
    try {
      const data = await apiRequest(`/api/courses/${id}/plan`, {
        method: 'POST',
        body: JSON.stringify({ goal: trimmedGoal, hours: numericHours }),
      });
      setSuggestions(Array.isArray(data?.plan) ? data.plan : []);
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        navigate('/auth', { replace: true });
        return;
      }
      setAiError(err.message || 'יצירת תוכנית הלימודים נכשלה. נסו שוב.');
    } finally {
      setAiLoading(false);
    }
  }

  function openAddSuggestion(index) {
    setSelectedSuggestionIdx(index);
    setSuggestionDueDate('');
    setAiError('');
  }

  async function handleConfirmAddSuggestion(suggestion, index) {
    if (!suggestionDueDate) {
      setAiError('יש לבחור תאריך יעד לפני הוספת ההצעה כמשימה.');
      return;
    }

    setAddingSuggestion(true);
    setAiError('');
    try {
      const created = await apiRequest(`/api/courses/${id}/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          title: suggestion.title,
          description: `${suggestion.description} (זמן משוער: ${suggestion.estimatedHours} שעות)`,
          dueDate: suggestionDueDate,
        }),
      });
      setTasks((prev) => [...prev, created]);
      setSuggestions((prev) => prev.filter((_, i) => i !== index));
      setSelectedSuggestionIdx(null);
      setSuggestionDueDate('');
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        navigate('/auth', { replace: true });
        return;
      }
      setAiError(err.message || 'הוספת ההצעה כמשימה נכשלה.');
    } finally {
      setAddingSuggestion(false);
    }
  }

  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPercent = tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Navbar />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Button
              component={RouterLink}
              to="/"
              color="inherit"
              size="small"
              startIcon={<ArrowForwardIcon />}
            >
              חזרה ללוח הבקרה
            </Button>
          </Box>

          {error && <Alert severity="error">{error}</Alert>}

          {loading ? (
            <Stack alignItems="center" sx={{ py: 6 }}>
              <CircularProgress />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                טוען נתוני קורס...
              </Typography>
            </Stack>
          ) : !course ? (
            <Card>
              <CardContent>
                <Typography color="text.secondary">לא ניתן להציג קורס זה.</Typography>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Course Header */}
              <Card>
                <CardContent sx={{ p: 3 }}>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    spacing={2}
                  >
                    <Box>
                      <Typography variant="h4" component="h1">
                        {course.name}
                      </Typography>
                      {course.description && (
                        <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
                          {course.description}
                        </Typography>
                      )}
                    </Box>
                    <Stack spacing={0.75} sx={{ minWidth: 180 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Chip
                          size="small"
                          color={progressPercent === 100 && tasks.length > 0 ? 'success' : 'primary'}
                          label={`${completedCount} / ${tasks.length} משימות הושלמו`}
                        />
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                          {progressPercent}%
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={progressPercent}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>

              {/* Add / Edit Task Form */}
              <Card>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    {editingTaskId ? 'עריכת משימה' : 'הוספת משימה חדשה'}
                  </Typography>
                  <Box component="form" onSubmit={handleSubmitTask}>
                    <Stack
                      direction={{ xs: 'column', md: 'row' }}
                      spacing={2}
                      alignItems={{ xs: 'stretch', md: 'center' }}
                    >
                      <TextField
                        label="כותרת"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="לדוגמה: תרגול מערכים"
                        required
                        size="small"
                        sx={{ minWidth: { md: 220 } }}
                      />
                      <TextField
                        label="תיאור"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="מה צריך לבצע (לא חובה)"
                        size="small"
                        fullWidth
                      />
                      <TextField
                        label="תאריך יעד"
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        required
                        size="small"
                        slotProps={{ inputLabel: { shrink: true } }}
                        sx={{ minWidth: { md: 170 } }}
                      />
                      <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                        <Button
                          type="submit"
                          variant="contained"
                          disabled={savingTask}
                          startIcon={editingTaskId ? <SaveIcon /> : <AddIcon />}
                        >
                          {savingTask
                            ? 'שומר...'
                            : editingTaskId
                            ? 'עדכון משימה'
                            : 'הוספת משימה'}
                        </Button>
                        {editingTaskId && (
                          <Button variant="outlined" color="inherit" onClick={resetTaskForm}>
                            ביטול
                          </Button>
                        )}
                      </Stack>
                    </Stack>
                  </Box>
                </CardContent>
              </Card>

              {/* Tasks Table */}
              <Card>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    משימות הקורס
                  </Typography>
                  {tasks.length === 0 ? (
                    <Box sx={{ py: 4, textAlign: 'center' }}>
                      <Typography color="text.secondary">
                        אין עדיין משימות בקורס זה. הוסיפו משימה ידנית או בעזרת AI.
                      </Typography>
                    </Box>
                  ) : (
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>מצב</TableCell>
                            <TableCell>כותרת</TableCell>
                            <TableCell>תיאור</TableCell>
                            <TableCell>תאריך יעד</TableCell>
                            <TableCell align="left">פעולות</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {tasks.map((task) => (
                            <TableRow
                              key={task._id}
                              hover
                              sx={{ bgcolor: task.completed ? 'rgba(240, 253, 244, 0.5)' : 'inherit' }}
                            >
                              <TableCell>
                                <Chip
                                  size="small"
                                  label={task.completed ? 'הושלמה' : 'פתוחה'}
                                  color={task.completed ? 'success' : 'warning'}
                                  icon={
                                    task.completed ? (
                                      <CheckCircleOutlineIcon />
                                    ) : (
                                      <RadioButtonUncheckedIcon />
                                    )
                                  }
                                />
                              </TableCell>
                              <TableCell
                                sx={{
                                  fontWeight: 600,
                                  textDecoration: task.completed ? 'line-through' : 'none',
                                  color: task.completed ? 'text.secondary' : 'text.primary',
                                }}
                              >
                                {task.title}
                              </TableCell>
                              <TableCell sx={{ color: 'text.secondary' }}>
                                {task.description || '—'}
                              </TableCell>
                              <TableCell>{formatDate(task.dueDate)}</TableCell>
                              <TableCell align="left">
                                <Stack direction="row" spacing={1} justifyContent="flex-end">
                                  <Button
                                    variant="outlined"
                                    color={task.completed ? 'inherit' : 'success'}
                                    size="small"
                                    onClick={() => handleToggleComplete(task)}
                                  >
                                    {task.completed ? 'סמן כפתוחה' : 'סמן כהושלמה'}
                                  </Button>
                                  <Button
                                    variant="outlined"
                                    color="inherit"
                                    size="small"
                                    startIcon={<EditOutlinedIcon fontSize="small" />}
                                    onClick={() => startEditTask(task)}
                                    sx={{ borderColor: 'divider' }}
                                  >
                                    עריכה
                                  </Button>
                                  <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    startIcon={<DeleteOutlineIcon fontSize="small" />}
                                    onClick={() => setTaskToDelete(task)}
                                  >
                                    מחיקה
                                  </Button>
                                </Stack>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </CardContent>
              </Card>

              {/* AI Study Plan Section */}
              <Card sx={{ borderTop: '4px solid', borderTopColor: 'primary.main' }}>
                <CardContent sx={{ p: 3 }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                    <AutoAwesomeIcon color="primary" />
                    <Typography variant="h6">יצירת תוכנית לימודים באמצעות AI</Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                    הזינו יעד לימודי ומספר שעות פנויות, וקבלו הצעות מסודרות. ההצעות אינן נשמרות
                    אוטומטית — תוכלו לבחור אילו מהן להוסיף כמשימות.
                  </Typography>

                  <Box component="form" onSubmit={handleGeneratePlan}>
                    <Stack
                      direction={{ xs: 'column', md: 'row' }}
                      spacing={2}
                      alignItems={{ xs: 'stretch', md: 'center' }}
                    >
                      <TextField
                        label="יעד לימודי"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        placeholder="לדוגמה: הכנה למבחן על פונקציות ומערכים"
                        required
                        size="small"
                        fullWidth
                      />
                      <TextField
                        label="שעות פנויות"
                        type="number"
                        value={hours}
                        onChange={(e) => setHours(e.target.value)}
                        placeholder="5"
                        required
                        size="small"
                        slotProps={{ htmlInput: { min: 0.5, step: 0.5 } }}
                        sx={{ minWidth: { md: 140 } }}
                      />
                      <Button
                        type="submit"
                        variant="contained"
                        disabled={aiLoading}
                        startIcon={
                          aiLoading ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : (
                            <AutoAwesomeIcon />
                          )
                        }
                        sx={{ flexShrink: 0 }}
                      >
                        {aiLoading ? 'יוצר תוכנית...' : 'צור תוכנית לימודים'}
                      </Button>
                    </Stack>
                  </Box>

                  {aiLoading && (
                    <Box sx={{ mt: 2 }}>
                      <Alert severity="info" sx={{ mb: 1 }}>
                        מייצר עבורך תוכנית לימודים מותאמת...
                      </Alert>
                      <LinearProgress />
                    </Box>
                  )}

                  {aiError && (
                    <Alert
                      severity="error"
                      sx={{ mt: 2 }}
                      action={
                        <Button
                          color="inherit"
                          size="small"
                          onClick={() => handleGeneratePlan()}
                          disabled={aiLoading}
                        >
                          נסה שוב
                        </Button>
                      }
                    >
                      {aiError}
                    </Alert>
                  )}

                  {suggestions.length > 0 && (
                    <Box sx={{ mt: 3 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
                        הצעות מוצעות (לפי סדר עבודה מומלץ)
                      </Typography>
                      <Stack spacing={1.5}>
                        {suggestions.map((item, index) => (
                          <Paper
                            key={`${item.title}-${index}`}
                            variant="outlined"
                            sx={{ p: 2, bgcolor: '#f8fafc' }}
                          >
                            <Stack
                              direction={{ xs: 'column', sm: 'row' }}
                              justifyContent="space-between"
                              alignItems={{ xs: 'flex-start', sm: 'center' }}
                              spacing={2}
                            >
                              <Box sx={{ flex: 1 }}>
                                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                    {index + 1}. {item.title}
                                  </Typography>
                                  <Chip
                                    size="small"
                                    color="primary"
                                    variant="outlined"
                                    icon={<AccessTimeIcon fontSize="small" />}
                                    label={`${item.estimatedHours} שעות`}
                                  />
                                </Stack>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                  {item.description}
                                </Typography>
                              </Box>

                              {selectedSuggestionIdx === index ? (
                                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                  <TextField
                                    type="date"
                                    size="small"
                                    label="תאריך יעד"
                                    value={suggestionDueDate}
                                    onChange={(e) => setSuggestionDueDate(e.target.value)}
                                    slotProps={{ inputLabel: { shrink: true } }}
                                  />
                                  <Button
                                    variant="contained"
                                    size="small"
                                    disabled={addingSuggestion}
                                    onClick={() => handleConfirmAddSuggestion(item, index)}
                                  >
                                    {addingSuggestion ? 'מוסיף...' : 'שמירה'}
                                  </Button>
                                  <Button
                                    variant="outlined"
                                    color="inherit"
                                    size="small"
                                    onClick={() => {
                                      setSelectedSuggestionIdx(null);
                                      setSuggestionDueDate('');
                                    }}
                                  >
                                    ביטול
                                  </Button>
                                </Stack>
                              ) : (
                                <Button
                                  variant="outlined"
                                  size="small"
                                  startIcon={<AddIcon fontSize="small" />}
                                  onClick={() => openAddSuggestion(index)}
                                >
                                  הוספה
                                </Button>
                              )}
                            </Stack>
                          </Paper>
                        ))}
                      </Stack>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </Stack>
      </Container>

      {/* Delete Task Confirmation Dialog */}
      <Dialog open={Boolean(taskToDelete)} onClose={() => setTaskToDelete(null)}>
        <DialogTitle>מחיקת משימה</DialogTitle>
        <DialogContent>
          <DialogContentText>
            האם למחוק את המשימה &quot;{taskToDelete?.title}&quot;?
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setTaskToDelete(null)} color="inherit">
            ביטול
          </Button>
          <Button onClick={handleConfirmDeleteTask} color="error" variant="contained">
            מחיקה
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
