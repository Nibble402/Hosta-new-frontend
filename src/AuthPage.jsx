import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  LockKeyhole,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from './context/AuthContext.jsx';
import { campuses } from './data/hostels.js';
import { ROLES } from './utils/rbac.js';
import './auth-page.css';

function AuthForm({ mode }) {
  const isSignup = mode === 'signup';
  const { register, login, isConfigured } = useAuth();

  const [role, setRole] = useState(ROLES.STUDENT);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);

    const payload = {
      fullName: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
      confirmPassword: formData.get('confirmPassword'),
      role,
      campus: formData.get('campus') || '',
      phone: formData.get('phone') || '',
      businessName: formData.get('businessName') || '',
    };

    setSubmitting(true);
    try {
      if (isSignup) {
        await register(payload);
        setMessage(
          role === ROLES.HOSTEL_OWNER
            ? 'Owner account created. You are registered as an ordinary owner pending verification.'
            : 'Student account created! Your student dashboard is ready below.',
        );
        formElement.reset();
      } else {
        await login(payload);
        setMessage('Logged in successfully.');
        formElement.reset();
      }
    } catch (err) {
      setError(err.message || 'Unable to authenticate right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <article className="auth-card">
      <div className="auth-card-heading">
        <span className="auth-mark">
          <LockKeyhole size={17} />
        </span>
        <div>
          <h3>{isSignup ? 'Create an account' : 'Log in'}</h3>
          <p>{isSignup ? 'Join as a student or hostel owner.' : 'Continue your hostel search.'}</p>
        </div>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {isSignup && (
          <>
            <div className="auth-role-field">
              <span className="auth-role-label">Account type</span>
              <div className="auth-role-toggle" role="radiogroup" aria-label="Account type">
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === ROLES.STUDENT}
                  className={`role-option ${role === ROLES.STUDENT ? 'is-selected' : ''}`}
                  onClick={() => setRole(ROLES.STUDENT)}
                >
                  Student
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === ROLES.HOSTEL_OWNER}
                  className={`role-option ${role === ROLES.HOSTEL_OWNER ? 'is-selected' : ''}`}
                  onClick={() => setRole(ROLES.HOSTEL_OWNER)}
                >
                  Hostel owner
                </button>
              </div>
            </div>

            <label>
              Full name
              <input
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Your full name"
                minLength={2}
                required
              />
            </label>
          </>
        )}

        <label>
          Email address
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </label>

        {isSignup && role === ROLES.STUDENT && (
          <label>
            Campus (optional)
            <select name="campus" defaultValue="">
              <option value="">Choose your campus</option>
              {campuses.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        )}

        {isSignup && role === ROLES.HOSTEL_OWNER && (
          <>
            <label>
              Contact phone
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+234 800 000 0000"
                required
              />
            </label>
            <label>
              Hostel or business name (optional)
              <input
                name="businessName"
                type="text"
                placeholder="e.g., Green Courts Management"
              />
            </label>
          </>
        )}

        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            placeholder={isSignup ? 'At least 8 chars (letter + number)' : 'Enter your password'}
            minLength={isSignup ? 8 : undefined}
            required
          />
        </label>

        {isSignup && (
          <label>
            Confirm password
            <input
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Enter your password again"
              minLength={8}
              required
            />
          </label>
        )}

        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting
            ? isSignup
              ? 'Creating account...'
              : 'Logging in...'
            : isSignup
              ? 'Create account'
              : 'Log in'}{' '}
          <ArrowRight size={15} />
        </button>
      </form>

      {!isConfigured && (
        <p className="auth-message auth-message-warn" role="note">
          <ShieldAlert size={14} />
          Firebase keys are not set in <code>.env</code> yet. Validation runs locally; add your{' '}
          <code>VITE_FIREBASE_*</code> config to enable live accounts.
        </p>
      )}
      {error && (
        <p className="auth-message auth-message-error" role="alert">
          <ShieldAlert size={14} />
          {error}
        </p>
      )}
      {message && (
        <p className="auth-message" role="status">
          <Check size={14} />
          {message}
        </p>
      )}
    </article>
  );
}

export default function AuthSection({ mode, onHome, onSwitch }) {
  const {
    isAuthenticated,
    loading,
    profile,
    user,
    isHostelOwner,
    isVerifiedOwner,
    verificationLabel,
    logout,
  } = useAuth();
  const [logoutError, setLogoutError] = useState('');

  async function handleLogout() {
    setLogoutError('');
    try {
      await logout();
    } catch (err) {
      setLogoutError(err.message);
    }
  }

  return (
    <main className="auth-page">
      <header className="auth-header">
        <a className="brand" href="#home" aria-label="Hosta home" onClick={(event) => { event.preventDefault(); onHome(); }}><span className="brand-mark">H</span><span>Hosta<span className="brand-period">.</span></span></a>
        <button type="button" className="auth-back" onClick={onHome}><ArrowLeft size={16} /> Back to Hosta</button>
      </header>
      <section className="auth-page-content" aria-labelledby="auth-section-title">
        <div className="auth-page-heading">
          <div className="eyebrow muted-eyebrow">YOUR HOSTA ACCOUNT</div>
          <h1 id="auth-section-title">{isAuthenticated ? 'You are signed in.' : mode === 'signup' ? 'Find your place with Hosta.' : 'Welcome back.'}</h1>
          <p>{isAuthenticated ? 'Access your role-specific dashboard below or log out at any time.' : mode === 'signup' ? 'Create an account to save your favourite student stays.' : 'Log in to continue your hostel search and see your saved places.'}</p>
        </div>

      {loading ? (
        <div className="auth-card auth-signed-in">
          <p className="auth-intro">Checking your session...</p>
        </div>
      ) : isAuthenticated ? (
        <article className="auth-card auth-signed-in">
          <div className="signed-in-row">
            <div>
              <h3>{profile?.fullName || user?.displayName || user?.email}</h3>
              <p className="dashboard-card-sub">{profile?.email || user?.email}</p>
              <div className="signed-in-badges">
                <span className="role-pill role-student">
                  {isHostelOwner ? 'Hostel owner' : 'Student'}
                </span>
                {isHostelOwner && (
                  <span
                    className={`role-pill ${isVerifiedOwner ? 'role-verified' : 'role-pending'}`}
                  >
                    {isVerifiedOwner ? <BadgeCheck size={14} /> : <Clock size={14} />}
                    {verificationLabel}
                  </span>
                )}
              </div>
            </div>

            <div className="signed-in-actions">
              <a className="auth-submit signed-in-link" href="#dashboard">
                Open dashboard <ArrowRight size={15} />
              </a>
              <button type="button" className="secondary-btn" onClick={handleLogout}>
                <LogOut size={15} />
                Log out
              </button>
            </div>
          </div>
          {logoutError && (
            <p className="auth-message auth-message-error" role="alert">
              {logoutError}
            </p>
          )}
        </article>
      ) : (
        <>
          <div className="auth-panels"><AuthForm mode={mode} /></div>
          <p className="auth-demo-note">New hostel owner accounts start as ordinary registered owners until verified.</p>
        </>
      )}
      {!isAuthenticated && <p className="auth-switch">{mode === 'signup' ? 'Already have an account?' : 'New to Hosta?'} <button type="button" onClick={() => onSwitch(mode === 'signup' ? 'login' : 'signup')}>{mode === 'signup' ? 'Log in' : 'Create an account'}</button></p>}
      </section>
    </main>
  );
}
