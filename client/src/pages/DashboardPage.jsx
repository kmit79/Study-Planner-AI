import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

  async function handleDeleteCourse(course) {
    const confirmed = window.confirm(
      `למחוק את הקורס "${course.name}"? פעולה זו תמחק גם את כל המשימות המשויכות אליו.`
    );
    if (!confirmed) return;

    setError('');
    try {
      await apiRequest(`/api/courses/${course._id}`, { method: 'DELETE' });
      setCourses((prev) => prev.filter((c) => c._id !== course._id));
      setAllTasks((prev) => prev.filter((t) => t.courseId !== course._id));
      if (editingCourseId === course._id) {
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
    <div className="page">
      <Navbar />
      <main className="container main-content">
        <h1 className="page-title">לוח בקרה</h1>

        {error && <div className="alert alert-error">{error}</div>}

        <section className="stats-grid" aria-label="נתוני התקדמות">
          <div className="stat-card card">
            <span className="stat-label">משימות פתוחות</span>
            <strong className="stat-value">{openTasks}</strong>
          </div>
          <div className="stat-card card">
            <span className="stat-label">משימות שהושלמו</span>
            <strong className="stat-value">{completedTasks}</strong>
          </div>
          <div className="stat-card card">
            <span className="stat-label">אחוז השלמה</span>
            <strong className="stat-value">{completionPercent}%</strong>
          </div>
        </section>

        <section className="card section">
          <h2 className="section-title">
            {editingCourseId ? 'עריכת קורס' : 'הוספת קורס חדש'}
          </h2>
          <form onSubmit={handleSubmitCourse} className="form form-inline">
            <label className="field">
              <span>שם הקורס</span>
              <input
                type="text"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="לדוגמה: JavaScript"
                required
              />
            </label>
            <label className="field field-grow">
              <span>תיאור קצר</span>
              <input
                type="text"
                value={courseDescription}
                onChange={(e) => setCourseDescription(e.target.value)}
                placeholder="תיאור הקורס (לא חובה)"
              />
            </label>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'שומר...' : editingCourseId ? 'שמירת שינויים' : 'הוספת קורס'}
              </button>
              {editingCourseId && (
                <button type="button" className="btn btn-secondary" onClick={resetForm}>
                  ביטול
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card section">
          <h2 className="section-title">הקורסים שלי</h2>
          {loading ? (
            <p className="muted">טוען קורסים...</p>
          ) : courses.length === 0 ? (
            <p className="muted">אין עדיין קורסים. הוסיפו את הקורס הראשון שלכם למעלה.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>שם הקורס</th>
                    <th>תיאור</th>
                    <th>משימות</th>
                    <th>פעולות</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course) => {
                    const courseTasks = allTasks.filter((t) => t.courseId === course._id);
                    const doneCount = courseTasks.filter((t) => t.completed).length;
                    return (
                      <tr key={course._id}>
                        <td className="font-medium">{course.name}</td>
                        <td className="muted">{course.description || '—'}</td>
                        <td>
                          {doneCount} / {courseTasks.length} הושלמו
                        </td>
                        <td>
                          <div className="row-actions">
                            <Link to={`/courses/${course._id}`} className="btn btn-primary btn-sm">
                              כניסה
                            </Link>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => startEdit(course)}
                            >
                              עריכה
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteCourse(course)}
                            >
                              מחיקה
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
