import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Check,
  Clock,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { campuses as defaultCampuses } from '../data/hostels.js';
import {
  createHostelListing,
  deleteHostelListing,
  fetchOwnerHostels,
  updateHostelListing,
} from '../services/hostels.js';

const money = new Intl.NumberFormat('en-NG');

const INITIAL_FORM = {
  name: '',
  area: '',
  campus: defaultCampuses[0] || '',
  distance: '',
  price: '',
  period: 'per session',
  rooms: '1',
  available: '1',
  type: 'Shared room',
  amenities: 'Water, Security',
  contactPhone: '',
  image: '',
  tint: 'sage',
};

export default function OwnerDashboard({ onListingsChanged, onNotify }) {
  const {
    user,
    profile,
    claims,
    isVerifiedOwner,
    verificationLabel,
    updateProfile,
  } = useAuth();

  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [businessName, setBusinessName] = useState(profile?.businessName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [feedback, setFeedback] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setFullName(profile?.fullName || '');
    setBusinessName(profile?.businessName || '');
    setPhone(profile?.phone || '');
  }, [profile]);

  async function loadListings() {
    if (!user?.uid) return;
    setLoadingListings(true);
    try {
      const items = await fetchOwnerHostels(user.uid);
      setListings(items);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setLoadingListings(false);
    }
  }

  useEffect(() => {
    loadListings();
  }, [user?.uid]);

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function startEdit(hostel) {
    setEditingId(hostel.id);
    setForm({
      name: hostel.name || '',
      area: hostel.area || '',
      campus: hostel.campus || '',
      distance: hostel.distance || '',
      price: String(hostel.price || ''),
      period: hostel.period || 'per session',
      rooms: String(hostel.rooms || 1),
      available: String(hostel.available ?? 1),
      type: hostel.type || 'Shared room',
      amenities: Array.isArray(hostel.amenities) ? hostel.amenities.join(', ') : '',
      contactPhone: hostel.contactPhone || '',
      image: hostel.image || '',
      tint: hostel.tint || 'sage',
    });
    setErrorMessage('');
    setFeedback('');
  }

  function resetForm() {
    setEditingId(null);
    setForm(INITIAL_FORM);
  }

  async function handleListingSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setFeedback('');
    setSubmitting(true);

    try {
      if (editingId) {
        const existing = listings.find((item) => item.id === editingId);
        await updateHostelListing(profile, editingId, existing?.ownerId, form, claims);
        setFeedback('Hostel listing updated.');
        if (onNotify) onNotify('Hostel listing updated.');
      } else {
        await createHostelListing(profile, form, claims);
        setFeedback(
          isVerifiedOwner
            ? 'Verified hostel listing published.'
            : 'Listing saved as pending verification until your owner account is verified.',
        );
        if (onNotify) onNotify('Hostel listing saved.');
      }
      resetForm();
      await loadListings();
      if (onListingsChanged) await onListingsChanged();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(hostel) {
    setErrorMessage('');
    setFeedback('');
    try {
      await deleteHostelListing(profile, hostel.id, hostel.ownerId, claims);
      setListings((prev) => prev.filter((item) => item.id !== hostel.id));
      if (editingId === hostel.id) resetForm();
      setFeedback('Hostel listing removed.');
      if (onNotify) onNotify('Hostel listing removed.');
      if (onListingsChanged) await onListingsChanged();
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  async function handleOwnerProfileSave(event) {
    event.preventDefault();
    setErrorMessage('');
    setFeedback('');
    setSavingProfile(true);
    try {
      await updateProfile({ fullName, businessName, phone });
      setFeedback('Owner profile updated.');
      if (onNotify) onNotify('Owner profile updated.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <section className="dashboard-section" id="dashboard" aria-labelledby="owner-dashboard-title">
      <div className="dashboard-header">
        <div>
          <div className="eyebrow muted-eyebrow">HOSTEL OWNER DASHBOARD</div>
          <h2 id="owner-dashboard-title">
            {profile?.businessName || profile?.fullName || 'Hostel Owner'}
            <span className="heading-period">.</span>
          </h2>
          <p>Create and manage your campus hostel listings securely.</p>
        </div>
        <div className={`role-pill ${isVerifiedOwner ? 'role-verified' : 'role-pending'}`}>
          {isVerifiedOwner ? <BadgeCheck size={15} /> : <Clock size={15} />}
          <span>{verificationLabel}</span>
        </div>
      </div>

      {!isVerifiedOwner && (
        <div className="verification-banner" role="note">
          <ShieldAlert size={18} />
          <div>
            <strong>Ordinary Registered Owner — Verification Pending</strong>
            <p>
              You can draft and submit hostel details now, but listings created before admin
              verification are flagged as <code>pending_verification</code> and do not receive a
              verified badge until your account is verified.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <p className="auth-message" role="status">
          <Check size={14} />
          {feedback}
        </p>
      )}
      {errorMessage && (
        <p className="auth-message auth-message-error" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="dashboard-grid">
        <article className="dashboard-card">
          <h3>{editingId ? 'Edit hostel listing' : 'Add a hostel listing'}</h3>
          <p className="dashboard-card-sub">
            {isVerifiedOwner
              ? 'Publishes immediately with your verified owner badge.'
              : 'Saved under your account as pending verification.'}
          </p>

          <form className="auth-form" onSubmit={handleListingSubmit}>
            <label>
              Hostel name
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                placeholder="e.g., Green Courts Residence"
                required
              />
            </label>
            <div className="form-row-two">
              <label>
                Area / Neighborhood
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => handleFieldChange('area', e.target.value)}
                  placeholder="Akoka, Lagos"
                  required
                />
              </label>
              <label>
                Distance to campus
                <input
                  type="text"
                  value={form.distance}
                  onChange={(e) => handleFieldChange('distance', e.target.value)}
                  placeholder="6 min walk"
                  required
                />
              </label>
            </div>
            <label>
              Campus
              <input
                type="text"
                list="hosta-campus-list"
                value={form.campus}
                onChange={(e) => handleFieldChange('campus', e.target.value)}
                placeholder="University of Lagos"
                required
              />
              <datalist id="hosta-campus-list">
                {defaultCampuses.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <div className="form-row-two">
              <label>
                Price (₦)
                <input
                  type="number"
                  min="1"
                  value={form.price}
                  onChange={(e) => handleFieldChange('price', e.target.value)}
                  placeholder="220000"
                  required
                />
              </label>
              <label>
                Room type
                <select
                  value={form.type}
                  onChange={(e) => handleFieldChange('type', e.target.value)}
                >
                  <option value="Shared room">Shared room</option>
                  <option value="Private room">Private room</option>
                  <option value="Self-contained">Self-contained</option>
                </select>
              </label>
            </div>
            <div className="form-row-two">
              <label>
                Total rooms
                <input
                  type="number"
                  min="1"
                  value={form.rooms}
                  onChange={(e) => handleFieldChange('rooms', e.target.value)}
                  required
                />
              </label>
              <label>
                Available spaces
                <input
                  type="number"
                  min="0"
                  value={form.available}
                  onChange={(e) => handleFieldChange('available', e.target.value)}
                  required
                />
              </label>
            </div>
            <label>
              Amenities (comma-separated)
              <input
                type="text"
                value={form.amenities}
                onChange={(e) => handleFieldChange('amenities', e.target.value)}
                placeholder="24/7 power, Wi-Fi, Water"
                required
              />
            </label>
            <label>
              Contact phone
              <input
                type="tel"
                value={form.contactPhone}
                onChange={(e) => handleFieldChange('contactPhone', e.target.value)}
                placeholder="+234 800 000 0000"
              />
            </label>
            <label>
              Photo URL (optional)
              <input
                type="url"
                value={form.image}
                onChange={(e) => handleFieldChange('image', e.target.value)}
                placeholder="https://..."
              />
            </label>

            <div className="form-actions-row">
              <button className="auth-submit" type="submit" disabled={submitting}>
                <Plus size={15} />
                {submitting ? 'Saving...' : editingId ? 'Update listing' : 'Submit listing'}
              </button>
              {editingId && (
                <button type="button" className="secondary-btn" onClick={resetForm}>
                  Cancel edit
                </button>
              )}
            </div>
          </form>
        </article>

        <div className="dashboard-stack">
          <article className="dashboard-card">
            <div className="dashboard-card-head">
              <div>
                <h3>Your hostel listings ({listings.length})</h3>
                <p className="dashboard-card-sub">Only you can edit or delete your listings.</p>
              </div>
              <Building2 size={18} />
            </div>

            {loadingListings ? (
              <p className="dashboard-card-sub">Loading your listings...</p>
            ) : listings.length === 0 ? (
              <div className="dashboard-empty">
                <Building2 size={20} />
                <p>No hostel listings yet. Add your first property using the form.</p>
              </div>
            ) : (
              <ul className="dashboard-list">
                {listings.map((hostel) => (
                  <li key={hostel.id} className="dashboard-list-item">
                    <div>
                      <strong>{hostel.name}</strong>
                      <p>
                        {hostel.area} · {hostel.campus}
                      </p>
                      <div className="listing-status-row">
                        <span className="dashboard-price">
                          ₦{money.format(hostel.price)} / {hostel.period}
                        </span>
                        <span
                          className={`status-badge ${
                            hostel.verified ? 'status-verified' : 'status-pending'
                          }`}
                        >
                          {hostel.verified ? 'Verified & Published' : 'Pending Verification'}
                        </span>
                      </div>
                    </div>
                    <div className="item-actions">
                      <button
                        type="button"
                        className="icon-edit-btn"
                        onClick={() => startEdit(hostel)}
                        aria-label={`Edit ${hostel.name}`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-danger-btn"
                        onClick={() => handleDelete(hostel)}
                        aria-label={`Delete ${hostel.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="dashboard-card">
            <h3>Owner profile</h3>
            <p className="dashboard-card-sub">Account email: {profile?.email}</p>
            <form className="auth-form" onSubmit={handleOwnerProfileSave}>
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
                Hostel / Business name
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                />
              </label>
              <label>
                Contact phone
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </label>
              <button className="auth-submit" type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save owner profile'}
              </button>
            </form>
          </article>
        </div>
      </div>
    </section>
  );
}
