import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, Check, LockKeyhole, LogOut } from 'lucide-react';
import { useAuth } from './context/AuthContext.jsx';

function AuthForm({ mode }) {
  const isSignup = mode === 'signup';
  const [role, setRole] = useState('student');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { isConfigured, login, register } = useAuth();

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setErrorMessage('');
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      if (isSignup) {
        await register({
          fullName: formData.get('name'),
          email: formData.get('email'),
          password: formData.get('password'),
          confirmPassword: formData.get('confirmPassword'),
          role,
          campus: formData.get('campus'),
          phone: formData.get('phone'),
          businessName: formData.get('businessName'),
        });
        setMessage(role === 'hostel_owner'
          ? 'Account created. Your landlord account is pending review.'
          : 'Account created. You are now signed in.');
      } else {
        await login({ email: formData.get('email'), password: formData.get('password') });
        setMessage('You are now signed in.');
      }
    } catch (error) {
      setErrorMessage(error.message || 'Could not complete the request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <article className="auth-card">
      <div className="auth-card-heading">
        <span className="auth-mark"><LockKeyhole size={17} /></span>
        <div>
          <h3>{isSignup ? 'Create an account' : 'Log in'}</h3>
          <p>{isSignup ? 'Save places you love.' : 'Continue your hostel search.'}</p>
        </div>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {isSignup && (
          <>
            <label>
              Account type
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="student">Student</option>
                <option value="hostel_owner">Landlord / agent</option>
              </select>
            </label>
            <label>Full name<input name="name" type="text" autoComplete="name" placeholder="Your name" minLength={2} required /></label>
          </>
        )}
        <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
        <label>Password<input name="password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} minLength={isSignup ? 8 : undefined} required /></label>
        {isSignup && (
          <>
            <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" placeholder="Enter your password again" minLength={8} required /></label>
            <label>Campus<input name="campus" type="text" placeholder="Your campus" /></label>
            {role === 'hostel_owner' && (
              <>
                <label>Contact phone<input name="phone" type="tel" autoComplete="tel" placeholder="+234 800 000 0000" required /></label>
                <label>Business / agency name<input name="businessName" type="text" placeholder="Optional" /></label>
              </>
            )}
          </>
        )}
        <button className="auth-submit" type="submit" disabled={!isConfigured || submitting}>
          {submitting ? 'Connecting...' : isSignup ? 'Create account' : 'Log in'} <ArrowRight size={15} />
        </button>
      </form>

      {!isConfigured && <p className="auth-message auth-message-error" role="status">Firebase is not configured yet. Add the Firebase web app values to your local .env file.</p>}
      {message && <p className="auth-message" role="status"><Check size={14} />{message}</p>}
      {errorMessage && <p className="auth-message auth-message-error" role="alert">{errorMessage}</p>}
    </article>
  );
}

export default function AuthPage({ mode, onHome, onSwitch }) {
  const { isConfigured, isAuthenticated, isHostelOwner, isVerifiedOwner, profile, verificationLabel, logout } = useAuth();
  const [errorMessage, setErrorMessage] = useState('');

  async function handleLogout() {
    setErrorMessage('');
    try {
      await logout();
    } catch (error) {
      setErrorMessage(error.message);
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
          <h1 id="auth-section-title">{mode === 'signup' ? 'Find your place with Hosta.' : 'Welcome back.'}</h1>
          <p>{mode === 'signup' ? 'Create an account to save your favourite student stays.' : 'Log in to continue your hostel search and see your saved places.'}</p>
        </div>
      {isAuthenticated ? (
        <article className="auth-card account-session-card">
          <div className="auth-card-heading">
            <span className="auth-mark"><BadgeCheck size={17} /></span>
            <div>
              <h3>Signed in as {profile?.fullName || profile?.email || 'Hosta member'}</h3>
              <p>{profile?.email}</p>
            </div>
          </div>
          {isHostelOwner && <p className="auth-message" role="status">{isVerifiedOwner ? 'Your landlord account is verified.' : `Landlord status: ${verificationLabel}. You can submit listings for review.`}</p>}
          {!isConfigured && <p className="auth-message auth-message-error">Firebase is not configured.</p>}
          <button type="button" className="secondary-btn" onClick={handleLogout}><LogOut size={15} /> Log out</button>
          {errorMessage && <p className="auth-message auth-message-error" role="alert">{errorMessage}</p>}
        </article>
      ) : (
        <div className="auth-panels">
          <AuthForm mode={mode} />
        </div>
      )}
      <p className="auth-demo-note">Firebase secures sign-in and stores your Hosta profile. Never share your password or verification documents in chat.</p>
      {!isAuthenticated && <p className="auth-switch">{mode === 'signup' ? 'Already have an account?' : 'New to Hosta?'} <button type="button" onClick={() => onSwitch(mode === 'signup' ? 'login' : 'signup')}>{mode === 'signup' ? 'Log in' : 'Create an account'}</button></p>}
      </section>
    </main>
  );
}
