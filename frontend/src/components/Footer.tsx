import { Link } from 'react-router-dom';
import { ShieldCheck, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5 text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white">
                <Ticket className="h-4 w-4" />
              </span>
              <span className="text-base font-extrabold tracking-tight">
                Stage<span className="text-brand-600">Pass</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-500">
              Real-time event discovery and transactional ticket booking powered by PostgreSQL row-level seat locking,
              instant confirmation, and transparent seat restoration on cancellation.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zero-oversell atomic seat protection
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Discover</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/events" className="transition hover:text-brand-600">
                  All Upcoming Events
                </Link>
              </li>
              <li>
                <Link to="/events?category=Music" className="transition hover:text-brand-600">
                  Music & Concerts
                </Link>
              </li>
              <li>
                <Link to="/events?category=Tech" className="transition hover:text-brand-600">
                  Tech Conferences
                </Link>
              </li>
              <li>
                <Link to="/events?category=Comedy" className="transition hover:text-brand-600">
                  Comedy & Open Mic
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Account</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              {isAuthenticated ? (
                <>
                  <li>
                    <Link to="/bookings" className="transition hover:text-brand-600">
                      My Bookings
                    </Link>
                  </li>
                  {isAdmin && (
                    <li>
                      <Link to="/admin" className="transition hover:text-brand-600">
                        Admin Dashboard
                      </Link>
                    </li>
                  )}
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="transition hover:text-brand-600">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="transition hover:text-brand-600">
                      Create Account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} StagePass Event Ticketing Platform. All rights reserved.</p>
          <p>Built with React, TypeScript, Express & PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
}
