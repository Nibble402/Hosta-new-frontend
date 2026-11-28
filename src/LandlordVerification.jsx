import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, ImagePlus, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import { useAuth } from './context/AuthContext.jsx';
import { campuses } from './data/hostels.js';
import { createHostelListing, uploadHostelPhotos } from './services/hostels.js';

function Logo({ onHome }) {
  return (
    <a className="brand" href="#home" aria-label="Hosta home" onClick={(event) => { event.preventDefault(); onHome(); }}>
      <span className="brand-mark">H</span><span>Hosta<span className="brand-period">.</span></span>
    </a>
  );
}

export default function LandlordVerification({ onHome, onAssistant }) {
  const { isConfigured, loading, isAuthenticated, isHostelOwner, isVerifiedOwner, verificationLabel, profile, claims } = useAuth();
  const [photos, setPhotos] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savedListingId, setSavedListingId] = useState('');

  useEffect(() => {
    const previews = photos.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPhotoPreviews(previews);
    return () => previews.forEach((photo) => URL.revokeObjectURL(photo.url));
  }, [photos]);

  function handlePhotos(event) {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (selected.length > 6) {
      setErrorMessage('Choose up to 6 photos.');
      return;
    }
    if (selected.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setErrorMessage('Photos must be JPG, PNG or WebP.');
      return;
    }
    if (selected.some((file) => file.size > 5 * 1024 * 1024)) {
      setErrorMessage('Each photo must be 5 MB or smaller.');
      return;
    }
    setPhotos(selected);
    setErrorMessage('');
    setMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setErrorMessage('');

    if (!isConfigured) {
      setErrorMessage('Firebase is not configured yet. Add the Firebase web app values to .env before submitting.');
      return;
    }
    if (!isAuthenticated || !isHostelOwner) {
      setErrorMessage('Sign in with a landlord / agent account before submitting a property.');
      return;
    }
    if (photos.length === 0) {
      setErrorMessage('Choose at least one property photo before submitting or retrying this listing.');
      return;
    }

    const form = event.currentTarget;
    setSubmitting(true);
    let listingId = savedListingId;
    try {
      if (!listingId) {
        const formData = new FormData(event.currentTarget);
        const listing = await createHostelListing(profile, {
          name: formData.get('propertyName'),
          area: formData.get('area'),
          campus: formData.get('campus'),
          distance: formData.get('distance'),
          price: formData.get('price'),
          period: formData.get('period'),
          rooms: formData.get('rooms'),
          available: formData.get('available'),
          type: formData.get('type'),
          amenities: formData.get('amenities'),
          contactPhone: formData.get('contactPhone'),
          tint: 'sage',
        }, claims);
        listingId = listing.id;
        setSavedListingId(listingId);
      }

      await uploadHostelPhotos(profile, listingId, photos, claims);
      setSavedListingId('');
      setPhotos([]);
      form.reset();
      setMessage(isVerifiedOwner
        ? 'Listing and photos uploaded. Your verified listing is ready for students.'
        : 'Listing and photos uploaded. The listing is pending verification and is not public yet.');
    } catch (error) {
      setErrorMessage(listingId
        ? `The listing is saved. Its photos did not finish uploading; submit again to retry. ${error.message}`
        : error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="secondary-page">
      <header className="secondary-header">
        <Logo onHome={onHome} />
        <button type="button" className="auth-back" onClick={onHome}><ArrowLeft size={16} /> Back to Hosta</button>
      </header>
      <section className="landlord-page-content">
        <div className="landlord-intro">
          <div className="eyebrow"><span className="eyebrow-dot" /> FOR LANDLORDS AND AGENTS</div>
          <h1>List a place students can trust.</h1>
          <p>Submit your property details and photos. New landlord accounts enter a manual review queue before listings become public.</p>
          {isAuthenticated && isHostelOwner && (
            <div className="verification-note"><ShieldCheck size={17} /> {verificationLabel}. Property ID documents are not collected on this page.</div>
          )}
        </div>

        {loading ? (
          <div className="verification-status"><LoaderCircle size={18} /><span><strong>Checking your account…</strong></span></div>
        ) : !isConfigured ? (
          <div className="verification-status"><ShieldCheck size={18} /><span><strong>Firebase setup required</strong><small>Add Firebase values to .env and configure the Firebase project before submitting listings.</small></span></div>
        ) : !isAuthenticated ? (
          <div className="verification-status">
            <ShieldCheck size={18} />
            <span><strong>Sign in to submit a property</strong><small>Create an account in the home page account section, choosing Landlord / agent.</small></span>
            <button type="button" className="secondary-btn" onClick={onHome}>Go to sign in <ArrowRight size={14} /></button>
          </div>
        ) : !isHostelOwner ? (
          <div className="verification-status">
            <ShieldCheck size={18} />
            <span><strong>Use a landlord / agent account</strong><small>This signed-in account is registered as a student. Log out and create a landlord / agent account to submit a property.</small></span>
          </div>
        ) : (
          <form className="landlord-form" onSubmit={handleSubmit}>
            <div className="form-section-title"><span>01</span><div><h2>Property details</h2><p>Submitted under {profile?.businessName || profile?.fullName || profile?.email}.</p></div></div>
            <div className="landlord-fields">
              <label>Hostel or property name<input name="propertyName" type="text" minLength={2} required disabled={Boolean(savedListingId)} /></label>
              <label>Area / neighborhood<input name="area" type="text" placeholder="Akoka, Lagos" minLength={2} required disabled={Boolean(savedListingId)} /></label>
              <label>Campus<input name="campus" type="text" list="hosta-campus-options" placeholder="Nearby university" minLength={2} required disabled={Boolean(savedListingId)} /><datalist id="hosta-campus-options">{campuses.map((campus) => <option value={campus} key={campus} />)}</datalist></label>
              <label>Distance to campus<input name="distance" type="text" placeholder="6 min walk" minLength={2} required disabled={Boolean(savedListingId)} /></label>
              <label>Price (₦)<input name="price" type="number" min="1" required disabled={Boolean(savedListingId)} /></label>
              <label>Price period<select name="period" defaultValue="per session" disabled={Boolean(savedListingId)}><option value="per session">Per session</option><option value="per semester">Per semester</option><option value="per month">Per month</option><option value="per year">Per year</option></select></label>
              <label>Total rooms<input name="rooms" type="number" min="1" max="1000" defaultValue="1" required disabled={Boolean(savedListingId)} /></label>
              <label>Available spaces<input name="available" type="number" min="0" defaultValue="1" required disabled={Boolean(savedListingId)} /></label>
              <label>Room type<select name="type" defaultValue="Shared room" disabled={Boolean(savedListingId)}><option value="Shared room">Shared room</option><option value="Private room">Private room</option><option value="Self-contained">Self-contained</option></select></label>
              <label>Amenities, separated by commas<input name="amenities" type="text" placeholder="Water, Security, Wi-Fi" defaultValue="Water, Security" required disabled={Boolean(savedListingId)} /></label>
              <label>Contact phone<input name="contactPhone" type="tel" defaultValue={profile?.phone || ''} disabled={Boolean(savedListingId)} /></label>
            </div>

            <div className="form-section-title"><span>02</span><div><h2>Property photos</h2><p>Upload 1–6 recent images of this property. JPG, PNG or WebP, up to 5 MB each.</p></div></div>
            <label className="photo-upload-box">
              <ImagePlus size={22} />
              <strong>Choose property photos</strong>
              <span>Photos upload to your Firebase listing.</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePhotos} disabled={Boolean(savedListingId) && submitting} />
            </label>
            {photoPreviews.length > 0 && (
              <div className="photo-preview-grid">
                {photoPreviews.map((photo, index) => (
                  <div className="photo-preview" key={`${photo.file.name}-${index}`}>
                    <img src={photo.url} alt={`Selected property photo ${index + 1}`} />
                    <span title={photo.file.name}>{photo.file.name}</span>
                    <button type="button" aria-label={`Remove ${photo.file.name}`} onClick={() => setPhotos((current) => current.filter((_, itemIndex) => itemIndex !== index))}><X size={14} /></button>
                  </div>
                ))}
              </div>
            )}

            <div className="form-section-title"><span>03</span><div><h2>Verification status</h2><p>New landlord accounts start unverified; an admin reviews the listing before it appears publicly.</p></div></div>
            <div className="verification-status"><BadgeCheck size={18} /><span><strong>{verificationLabel}</strong><small>Only property details and property photos are submitted here. No ID documents are collected.</small></span></div>
            {savedListingId && <p className="auth-message" role="status">The listing has been saved. Choose the same property photos and submit again to retry the upload.</p>}
            {message && <p className="auth-message" role="status">{message}</p>}
            {errorMessage && <p className="auth-message auth-message-error" role="alert">{errorMessage}</p>}
            <button className="auth-submit landlord-submit" type="submit" disabled={submitting}>
              {submitting ? 'Saving property and photos…' : savedListingId ? 'Retry photo upload' : 'Submit property for review'} <ArrowRight size={16} />
            </button>
            {savedListingId && <button type="button" className="assistant-inline-link" onClick={() => { setSavedListingId(''); setErrorMessage(''); setMessage(''); }}>Start a different listing</button>}
          </form>
        )}
        <button className="assistant-inline-link" type="button" onClick={onAssistant}>Questions? Ask the Hosta AI guide <ArrowRight size={14} /></button>
      </section>
    </main>
  );
}
