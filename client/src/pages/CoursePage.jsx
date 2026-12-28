import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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

  async function handleDeleteTask(task) {
    const confirmed = window.confirm(`למחוק את המשימה "${task.title}"?`);
    if (!confirmed) return;

    setError('');
    try {
      await apiRequest(`/api/tasks/${task._id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t._id !== task._id));
      if (editingTaskId === task._id) {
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

  return (
    <div className="page">
      <Navbar />
      <main className="container main-content">
        <div className="breadcrumb">
          <Link to="/" className="back-link">
            ← חזרה ללוח הבקרה
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <p className="muted">טוען נתוני קורס...</p>
        ) : !course ? (
          <div className="card section">
            <p className="muted">לא ניתן להציג קורס זה.</p>
          </div>
        ) : (
          <>
            <section className="course-header">
              <div>
                <h1 className="page-title">{course.name}</h1>
                {course.description && <p className="muted">{course.description}</p>}
              </div>
              <div className="badge-summary">
                {completedCount} / {tasks.length} משימות הושלמו
              </div>
            </section>

            <section className="card section">
              <h2 className="section-title">
                {editingTaskId ? 'עריכת משימה' : 'הוספת משימה חדשה'}
              </h2>
              <form onSubmit={handleSubmitTask} className="form form-inline">
                <label className="field">
                  <span>כותרת</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="לדוגמה: תרגול מערכים"
                    required
                  />
                </label>
                <label className="field field-grow">
                  <span>תיאור</span>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="מה צריך לבצע (לא חובה)"
                  />
                </label>
                <label className="field">
                  <span>תאריך יעד</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    required
                  />
                </label>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={savingTask}>
                    {savingTask ? 'שומר...' : editingTaskId ? 'עדכון משימה' : 'הוספת משימה'}
                  </button>
                  {editingTaskId && (
                    <button type="button" className="btn btn-secondary" onClick={resetTaskForm}>
                      ביטול
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="card section">
              <h2 className="section-title">משימות הקורס</h2>
              {tasks.length === 0 ? (
                <p className="muted">אין עדיין משימות בקורס זה. הוסיפו משימה ידנית או בעזרת AI.</p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>מצב</th>
                        <th>כותרת</th>
                        <th>תיאור</th>
                        <th>תאריך יעד</th>
                        <th>פעולות</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tasks.map((task) => (
                        <tr key={task._id} className={task.completed ? 'row-completed' : ''}>
                          <td>
                            <span
                              className={`status-badge ${
                                task.completed ? 'status-done' : 'status-open'
                              }`}
                            >
                              {task.completed ? 'הושלמה' : 'פתוחה'}
                            </span>
                          </td>
                          <td className="font-medium task-title-cell">{task.title}</td>
                          <td className="muted">{task.description || '—'}</td>
                          <td>{formatDate(task.dueDate)}</td>
                          <td>
                            <div className="row-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleToggleComplete(task)}
                              >
                                {task.completed ? 'סמן כפתוחה' : 'סמן כהושלמה'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => startEditTask(task)}
                              >
                                עריכה
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteTask(task)}
                              >
                                מחיקה
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="card section ai-section">
              <h2 className="section-title">יצירת תוכנית לימודים באמצעות AI</h2>
              <p className="muted section-subtitle">
                הזינו יעד לימודי ומספר שעות פנויות, וקבלו הצעות מסודרות. ההצעות אינן נשמרות אוטומטית —
                תוכלו לבחור אילו מהן להוסיף כמשימות.
              </p>

              <form onSubmit={handleGeneratePlan} className="form form-inline">
                <label className="field field-grow">
                  <span>יעד לימודי</span>
                  <input
                    type="text"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="לדוגמה: הכנה למבחן על פונקציות ומערכים"
                    required
                  />
                </label>
                <label className="field field-hours">
                  <span>שעות פנויות</span>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder="5"
                    required
                  />
                </label>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={aiLoading}>
                    {aiLoading ? 'יוצר תוכנית...' : 'צור תוכנית לימודים'}
                  </button>
                </div>
              </form>

              {aiLoading && (
                <div className="alert alert-info">מייצר עבורך תוכנית לימודים מותאמת...</div>
              )}

              {aiError && (
                <div className="alert alert-error alert-with-action">
                  <span>{aiError}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleGeneratePlan()}
                    disabled={aiLoading}
                  >
                    נסה שוב
                  </button>
                </div>
              )}

              {suggestions.length > 0 && (
                <div className="suggestions-list">
                  <h3 className="suggestions-heading">הצעות מוצעות (לפי סדר עבודה מומלץ)</h3>
                  {suggestions.map((item, index) => (
                    <div key={`${item.title}-${index}`} className="suggestion-item">
                      <div className="suggestion-content">
                        <div className="suggestion-title-row">
                          <strong>
                            {index + 1}. {item.title}
                          </strong>
                          <span className="hours-pill">{item.estimatedHours} שעות</span>
                        </div>
                        <p className="muted">{item.description}</p>
                      </div>

                      <div className="suggestion-actions">
                        {selectedSuggestionIdx === index ? (
                          <div className="suggestion-date-picker">
                            <input
                              type="date"
                              value={suggestionDueDate}
                              onChange={(e) => setSuggestionDueDate(e.target.value)}
                              aria-label="תאריך יעד למשימה"
                            />
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={addingSuggestion}
                              onClick={() => handleConfirmAddSuggestion(item, index)}
                            >
                              {addingSuggestion ? 'מוסיף...' : 'שמירה'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setSelectedSuggestionIdx(null);
                                setSuggestionDueDate('');
                              }}
                            >
                              ביטול
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openAddSuggestion(index)}
                          >
                            הוספה
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
