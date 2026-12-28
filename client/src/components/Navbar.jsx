import { Link, useNavigate } from 'react-router-dom';
import { clearAuth, getStoredUser } from '../api/client';

export default function Navbar() {
  const navigate = useNavigate();
  const user = getStoredUser();

  function handleLogout() {
    clearAuth();
    navigate('/auth', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          Study Planner AI
        </Link>
        <div className="navbar-actions">
          {user && <span className="user-greeting">שלום, {user.name}</span>}
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            התנתקות
          </button>
        </div>
      </div>
    </header>
  );
}
