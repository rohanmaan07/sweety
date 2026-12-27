import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../lib/auth.jsx';
import { Avatar, Logo } from './ui.jsx';

export default function Layout() {
  const { user, setUser, request } = useAuth();
  const { search } = useLocation();
  const [error, setError] = useState('');

  async function logOut() {
    setError('');
    try {
      await request('/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <>
      <header className="bg-plum-900 text-white">
        <div className="shell flex flex-wrap items-center gap-x-8 gap-y-2 py-3">
          <Link to="/" aria-label="Sweety home"><Logo /></Link>
          <nav
            className="order-last flex w-full gap-1 rounded-2xl bg-plum-950/40 p-1 sm:order-none sm:w-auto"
            aria-label="Main"
          >
            {user.role === 'DOCTOR' ? (
              <NavLink className="navtab" to="/patients">Patients</NavLink>
            ) : (
              <>
                <NavLink className="navtab" to={{ pathname: '/readings', search }}>Readings</NavLink>
                <NavLink className="navtab" to={{ pathname: '/reports', search }}>Reports</NavLink>
                <NavLink className="navtab" to="/sharing">Sharing</NavLink>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Avatar name={user.name} />
            <span className="hidden max-w-48 truncate font-semibold md:inline">{user.name}</span>
            <button
              type="button"
              className="rounded-xl px-3 py-2 text-base font-semibold text-white/80 hover:bg-white/10 hover:text-white"
              onClick={logOut}
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      {error && <p className="bg-rose-200 px-5 py-3 text-center font-bold text-rose-950" role="alert">{error}</p>}
      <main className="pb-24">
        <Outlet />
      </main>
    </>
  );
}
