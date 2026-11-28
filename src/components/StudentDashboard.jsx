import React, { useEffect, useState } from 'react';
import { BookmarkCheck, Check, Heart, MapPin, Trash2, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { campuses as defaultCampuses } from '../data/hostels.js';

const money = new Intl.NumberFormat('en-NG');

export default function StudentDashboard({ allHostels = [], onNotify }) {
  const { profile, savedHostelIds, updateProfile, toggleSavedHostel } = useAuth();
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [campus, setCampus] = useState(profile?.campus || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setFullName(profile?.fullName || '');
    setCampus(profile?.campus || '');
    setPhone(profile?.phone || '');
  }, [profile]);

  const savedHostels = allHostels.filter((hostel) => savedHostelIds.includes(hostel.id));

  async function handleProfileSave(event) {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    setSaving(true);
    try {
      await updateProfile({ fullName, campus, phone });
      setStatusMessage('Student profile updated.');
      if (onNotify) onNotify('Student profile updated.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveSaved(hostelId) {
    try {
      await toggleSavedHostel(hostelId);
      if (onNotify) onNotify('Removed hostel from saved list.');
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  return (
    <section className="dashboard-section" id="dashboard" aria-labelledby="student-dashboard-title">
      <div className="dashboard-header">
        <div>
          <div className="eyebrow muted-eyebrow">STUDENT DASHBOARD</div>
          <h2 id="student-dashboard-title">
            Welcome back, {profile?.fullName || 'Student'}
            <span className="heading-period">.</span>
          </h2>
          <p>Manage your campus preferences and keep track of your saved hostels.</p>
        </div>
        <div className="role-pill role-student">
          <UserCheck size={14} />
          <span>Student account</span>
        </div>
      </div>

      <div className="dashboard-grid">
        <article className="dashboard-card">
          <h3>Your student profile</h3>
          <p className="dashboard-card-sub">Private to your account ({profile?.email}).</p>

          <form className="auth-form" onSubmit={handleProfileSave}>
            <label>
              Full name
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </label>
            <label>
              Preferred campus
              <select value={campus} onChange={(e) => setCampus(e.target.value)}>
                <option value="">Select campus (optional)</option>
                {defaultCampuses.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Phone number (optional)
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 800 000 0000"
              />
            </label>
            <button className="auth-submit" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </form>

          {statusMessage && (
            <p className="auth-message" role="status">
              <Check size={14} />
              {statusMessage}
            </p>
          )}
          {errorMessage && (
            <p className="auth-message auth-message-error" role="alert">
              {errorMessage}
            </p>
          )}
        </article>

        <article className="dashboard-card">
          <div className="dashboard-card-head">
            <div>
              <h3>Saved hostels ({savedHostels.length})</h3>
              <p className="dashboard-card-sub">Your shortlist synced with your account.</p>
            </div>
            <BookmarkCheck size={18} />
          </div>

          {savedHostels.length === 0 ? (
            <div className="dashboard-empty">
              <Heart size={20} />
              <p>You haven’t saved any hostels yet. Tap the heart on any listing below.</p>
              <a className="clear-filters" href="#discover">
                Browse hostels
              </a>
            </div>
          ) : (
            <ul className="dashboard-list">
              {savedHostels.map((hostel) => (
                <li key={hostel.id} className="dashboard-list-item">
                  <div>
                    <strong>{hostel.name}</strong>
                    <p>
                      <MapPin size={12} /> {hostel.area} · {hostel.campus}
                    </p>
                    <span className="dashboard-price">
                      ₦{money.format(hostel.price)} / {hostel.period}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="icon-danger-btn"
                    onClick={() => handleRemoveSaved(hostel.id)}
                    aria-label={`Remove ${hostel.name} from saved`}
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </section>
  );
}
