import React, { useState } from 'react';
import { ArrowRight, Check, LockKeyhole } from 'lucide-react';

function AuthForm({ mode }) {
  const isSignup = mode === 'signup';
  const [message, setMessage] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (isSignup && formData.get('password') !== formData.get('confirmPassword')) {
      setMessage('Those passwords do not match. Please check them and try again.');
      return;
    }

    setMessage('Preview only: authentication is not connected yet. No account or login was created.');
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
        {isSignup && <label>Full name<input name="name" type="text" autoComplete="name" placeholder="Your name" required /></label>}
        <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
        <label>Password<input name="password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} minLength={isSignup ? 8 : undefined} required /></label>
        {isSignup && <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" placeholder="Enter your password again" minLength={8} required /></label>}
        <button className="auth-submit" type="submit">{isSignup ? 'Create account' : 'Log in'} <ArrowRight size={15} /></button>
      </form>

      {message && <p className="auth-message" role="status"><Check size={14} />{message}</p>}
    </article>
  );
}

export default function AuthSection() {
  return (
    <section className="auth-section" id="account" aria-labelledby="auth-section-title">
      <div className="auth-section-heading">
        <div>
          <div className="eyebrow muted-eyebrow">YOUR HOSTA ACCOUNT</div>
          <h2 id="auth-section-title">Start or continue your search<span className="heading-period">.</span></h2>
        </div>
        <p>Sign up to save favourites, or log in to pick up where you left off.</p>
      </div>
      <div className="auth-panels">
        <AuthForm mode="login" />
        <AuthForm mode="signup" />
      </div>
      <p className="auth-demo-note">Demo forms · Details are not saved or sent. Authentication still needs a backend connection.</p>
    </section>
  );
}
