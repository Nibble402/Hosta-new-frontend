import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BedDouble,
  Check,
  ChevronDown,
  Heart,
  LogOut,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { campuses as demoCampuses, hostels as demoHostels } from './data/hostels.js';
import AuthSection from './AuthPage.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { fetchPublishedHostels } from './services/hostels.js';
import RoleGuard from './components/RoleGuard.jsx';
import StudentDashboard from './components/StudentDashboard.jsx';
import OwnerDashboard from './components/OwnerDashboard.jsx';
import { ROLES } from './utils/rbac.js';

const money = new Intl.NumberFormat('en-NG');

function Logo() {
  return (
    <a className="brand" href="#home" aria-label="Hosta home">
      <span className="brand-mark">H</span>
      <span>
        Hosta<span className="brand-period">.</span>
      </span>
    </a>
  );
}

function ListingCard({ hostel, saved, onToggleSave }) {
  return (
    <article className="listing-card">
      <div className={`listing-image ${hostel.tint || 'sage'}`}>
        <img src={hostel.image} alt={hostel.imageAlt || hostel.name} loading="lazy" />
        <span className="photo-tag">
          {hostel.verified ? <BadgeCheck size={13} /> : <Sparkles size={13} />}
          {hostel.verified ? 'Verified stay' : 'Student favourite'}
        </span>
        <button
          className={`save-button ${saved ? 'is-saved' : ''}`}
          onClick={() => onToggleSave(hostel.id)}
          aria-label={saved ? `Remove ${hostel.name} from saved` : `Save ${hostel.name}`}
          aria-pressed={saved}
        >
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="listing-content">
        <div className="listing-heading">
          <div>
            <h3>{hostel.name}</h3>
            <p className="location">
              <MapPin size={14} />
              {hostel.area}
              <span className="location-dot">·</span>
              {hostel.distance}
            </p>
          </div>
          <div className="rating">
            <Star size={14} fill="currentColor" />
            <span>{hostel.rating || 'New'}</span>
            {hostel.reviews ? <span className="review-count">({hostel.reviews})</span> : null}
          </div>
        </div>
        <p className="campus-line">
          Near <strong>{hostel.campus}</strong>
        </p>
        <div className="amenities">
          {(hostel.amenities || []).slice(0, 3).map((amenity) => (
            <span key={amenity}>{amenity}</span>
          ))}
        </div>
        <div className="card-footer">
          <div>
            <span className="price">₦{money.format(hostel.price)}</span>
            <span className="period"> / {hostel.period}</span>
          </div>
          <span className="room-count">
            <BedDouble size={15} />
            {hostel.rooms} {hostel.rooms === 1 ? 'room' : 'rooms'}
          </span>
        </div>
      </div>
    </article>
  );
}

export default function App() {
  const {
    isAuthenticated,
    profile,
    user,
    role,
    isStudent,
    isHostelOwner,
    savedHostelIds,
    toggleSavedHostel,
    logout,
  } = useAuth();

  const [liveHostels, setLiveHostels] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [campus, setCampus] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortOrder, setSortOrder] = useState('low');
  const [localSaved, setLocalSaved] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [authMode, setAuthMode] = useState(null);

  function flashNotice(msg) {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3200);
  }

  async function loadLiveHostels() {
    const published = await fetchPublishedHostels();
    setLiveHostels(published);
  }

  useEffect(() => {
    loadLiveHostels();
  }, []);

  const allHostels = useMemo(() => {
    const liveIds = new Set(liveHostels.map((item) => item.id));
    return [...liveHostels, ...demoHostels.filter((item) => !liveIds.has(item.id))];
  }, [liveHostels]);

  const campuses = useMemo(
    () => [...new Set([...demoCampuses, ...liveHostels.map((item) => item.campus).filter(Boolean)])],
    [liveHostels],
  );

  const saved = isAuthenticated ? savedHostelIds : localSaved;

  const filteredHostels = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return allHostels
      .filter((hostel) => !campus || hostel.campus === campus)
      .filter((hostel) => !maxPrice || hostel.price <= Number(maxPrice))
      .filter(
        (hostel) =>
          !query ||
          `${hostel.name} ${hostel.area} ${hostel.campus} ${hostel.type}`
            .toLowerCase()
            .includes(query),
      )
      .sort((a, b) => (sortOrder === 'low' ? a.price - b.price : b.price - a.price));
  }, [allHostels, searchText, campus, maxPrice, sortOrder]);

  async function toggleSaved(id) {
    if (isAuthenticated) {
      try {
        const nowSaved = await toggleSavedHostel(id);
        flashNotice(nowSaved ? 'Saved to your account.' : 'Removed from saved hostels.');
      } catch (error) {
        flashNotice(error.message);
      }
      return;
    }

    setLocalSaved((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function showSaved() {
    flashNotice(
      saved.length
        ? `You have ${saved.length} saved ${saved.length === 1 ? 'hostel' : 'hostels'}.`
        : 'Tap the heart on a hostel to save it here.',
    );
  }

  function handleListHostelClick() {
    if (isHostelOwner || role === ROLES.ADMIN) {
      document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (isAuthenticated && isStudent) {
      flashNotice('Listing tools are available to Hostel Owner accounts.');
      return;
    }
    setAuthMode('signup');
  }

  async function handleHeaderLogout() {
    try {
      await logout();
      flashNotice('You have logged out.');
    } catch (error) {
      flashNotice(error.message);
    }
  }

  if (authMode) {
    return <AuthSection mode={authMode} onHome={() => setAuthMode(null)} onSwitch={setAuthMode} />;
  }

  return (
    <div id="home" className="app-shell">
      <div className="announcement">
        <span className="announcement-spark">✳</span> Your next chapter starts with the right
        room.{' '}
        <a href="#discover">
          Find your hostel <ArrowRight size={13} />
        </a>
      </div>
      <header className="site-header">
        <div className="nav-inner">
          <Logo />
          <nav
            className={`main-nav ${mobileMenuOpen ? 'nav-open' : ''}`}
            aria-label="Main navigation"
          >
            <a className="nav-active" href="#discover" onClick={() => setMobileMenuOpen(false)}>
              Find a hostel
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
              How it works
            </a>
            <a href="#why-hosta" onClick={() => setMobileMenuOpen(false)}>
              For students
            </a>
            {isAuthenticated ? (
              <>
                <a href="#dashboard" onClick={() => setMobileMenuOpen(false)}>
                  Dashboard
                </a>
                <button
                  type="button"
                  className="nav-logout-btn"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleHeaderLogout();
                  }}
                >
                  <LogOut size={13} />
                  Log out ({profile?.fullName?.split(' ')[0] || user?.email})
                </button>
              </>
            ) : (
              <>
                <a href="#login" onClick={(event) => { event.preventDefault(); setAuthMode('login'); setMobileMenuOpen(false); }}>
                  Log in
                </a>
                <a href="#signup" onClick={(event) => { event.preventDefault(); setAuthMode('signup'); setMobileMenuOpen(false); }}>
                  Sign up
                </a>
              </>
            )}
          </nav>
          <div className="nav-actions">
            <button className="saved-link" onClick={showSaved}>
              <Heart size={17} />
              Saved{saved.length > 0 && <span className="saved-count">{saved.length}</span>}
            </button>
            <button className="nav-cta" onClick={handleListHostelClick}>
              {isHostelOwner ? 'Manage hostels' : 'List your hostel'}
              <ArrowUpRight size={15} />
            </button>
          </div>
          <button
            className="menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-dot" /> MADE FOR CAMPUS LIFE
            </div>
            <h1>
              A place to land.
              <br />
              <span>A life to grow.</span>
            </h1>
            <p>
              Good rooms, fair prices, and one less thing to worry about. Find a student home that
              feels right.
            </p>
            <div className="hero-proof">
              <div className="avatar-stack">
                <span>O</span>
                <span>A</span>
                <span>T</span>
                <span>+</span>
              </div>
              <span>
                Made for students, by students <span className="proof-star">✳</span>
              </span>
            </div>
          </div>
          <div className="hero-art">
            <div className="art-halo" />
            <div className="hero-photo hero-photo-main">
              <img
                src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1100&q=90"
                alt="Sunlit, welcoming shared student bedroom"
              />
            </div>
            <div className="hero-photo hero-photo-small">
              <img
                src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=500&q=85"
                alt="A bright and comfortable room"
              />
            </div>
            <div className="floating-note">
              <div className="note-icon">
                <ShieldCheck size={18} />
              </div>
              <div>
                <strong>Feel good about where you stay</strong>
                <span>Student-friendly homes</span>
              </div>
            </div>
            <span className="art-spark spark-one">✳</span>
            <span className="art-spark spark-two">✴</span>
          </div>
        </section>

        <section className="search-section" aria-label="Search for a hostel">
          <form
            className="search-panel"
            onSubmit={(event) => {
              event.preventDefault();
              document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <label className="search-field search-destination">
              <span className="field-icon">
                <Search size={18} />
              </span>
              <span className="field-copy">
                <span className="field-label">Where are you studying?</span>
                <input
                  aria-label="Search by hostel, area or campus"
                  placeholder="Campus, city or hostel name"
                  value={searchText}
                  onChange={(event) => setSearchText(event.target.value)}
                />
              </span>
            </label>
            <label className="search-field campus-field">
              <span className="field-icon">
                <MapPin size={18} />
              </span>
              <span className="field-copy">
                <span className="field-label">Your campus</span>
                <span className="select-wrap">
                  <select
                    aria-label="Choose your campus"
                    value={campus}
                    onChange={(event) => setCampus(event.target.value)}
                  >
                    <option value="">All campuses</option>
                    {campuses.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} />
                </span>
              </span>
            </label>
            <label className="search-field budget-field">
              <span className="field-icon naira-icon">₦</span>
              <span className="field-copy">
                <span className="field-label">Budget per session</span>
                <span className="select-wrap">
                  <select
                    aria-label="Maximum budget per session"
                    value={maxPrice}
                    onChange={(event) => setMaxPrice(event.target.value)}
                  >
                    <option value="">Any budget</option>
                    <option value="200000">Up to ₦200,000</option>
                    <option value="300000">Up to ₦300,000</option>
                    <option value="450000">Up to ₦450,000</option>
                  </select>
                  <ChevronDown size={15} />
                </span>
              </span>
            </label>
            <button className="search-submit" type="submit">
              <Search size={17} />
              <span>Find my place</span>
            </button>
          </form>
          <div className="trust-note">
            <BadgeCheck size={14} />
            Real student needs. Thoughtfully selected places. <span>·</span>{' '}
            <strong>
              {liveHostels.length > 0
                ? `${liveHostels.length} live + ${demoHostels.length} demo listings`
                : 'Demo listings for now'}
            </strong>
          </div>
        </section>

        {isAuthenticated && isStudent && (
          <RoleGuard allowedRoles={[ROLES.STUDENT]}>
            <StudentDashboard allHostels={allHostels} onNotify={flashNotice} />
          </RoleGuard>
        )}

        {isAuthenticated && (isHostelOwner || role === ROLES.ADMIN) && (
          <RoleGuard allowedRoles={[ROLES.HOSTEL_OWNER, ROLES.ADMIN]}>
            <OwnerDashboard onListingsChanged={loadLiveHostels} onNotify={flashNotice} />
          </RoleGuard>
        )}

        <section className="discovery" id="discover">
          <div className="section-heading">
            <div>
              <div className="eyebrow muted-eyebrow">A GOOD PLACE TO START</div>
              <h2>
                Rooms near your campus<span className="heading-period">.</span>
              </h2>
              <p>
                Explore student-friendly places, from the easiest-on-your-pocket to a little more
                space.
              </p>
            </div>
            <div className="sort-control">
              <ArrowDownWideNarrow size={16} />
              <label htmlFor="sort-order">Sort by</label>
              <select
                id="sort-order"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
              >
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
              <ChevronDown size={14} />
            </div>
          </div>
          <div className="filter-chips">
            <button className={!campus ? 'chip active-chip' : 'chip'} onClick={() => setCampus('')}>
              <SlidersHorizontal size={14} />
              All stays
            </button>
            <button className="chip" onClick={() => setSearchText('shared room')}>
              Shared rooms
            </button>
            <button className="chip" onClick={() => setSearchText('private room')}>
              Private rooms
            </button>
            <button className="chip" onClick={() => setSearchText('self-contained')}>
              Self-contained
            </button>
            <span className="result-count">{filteredHostels.length} places to explore</span>
          </div>
          <div className="listing-grid">
            {filteredHostels.map((hostel) => (
              <ListingCard
                key={hostel.id}
                hostel={hostel}
                saved={saved.includes(hostel.id)}
                onToggleSave={toggleSaved}
              />
            ))}
          </div>
          {filteredHostels.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">
                <Search size={23} />
              </div>
              <h3>No places found just yet</h3>
              <p>Try a different campus or a wider budget to see more stays.</p>
              <button
                className="clear-filters"
                onClick={() => {
                  setSearchText('');
                  setCampus('');
                  setMaxPrice('');
                }}
              >
                Clear filters <ArrowRight size={15} />
              </button>
            </div>
          )}
          {filteredHostels.length > 0 && (
            <div className="browse-more">
              <span>
                Showing <strong>{filteredHostels.length}</strong> campus stays
              </span>
              <span className="browse-rule" />
              <button
                onClick={() =>
                  flashNotice('You’re all caught up — more campus stays are on the way!')
                }
              >
                You’ve seen them all <Check size={16} />
              </button>
            </div>
          )}
        </section>

        <section className="why-section" id="why-hosta">
          <div className="why-copy">
            <div className="eyebrow">
              <span className="eyebrow-dot" /> A LITTLE MORE PEACE OF MIND
            </div>
            <h2>
              Finding a room
              <br />
              should feel <span>simple.</span>
            </h2>
            <p>
              Hosta is being built around what students actually need: a fair price, a place close
              to class, and clear details before you decide.
            </p>
            <a href="#discover">
              Explore student stays <ArrowRight size={16} />
            </a>
          </div>
          <div className="why-cards">
            <article className="why-card">
              <span className="why-icon green-icon">
                <ShieldCheck size={20} />
              </span>
              <h3>Know what you’re getting</h3>
              <p>Clear listing details make it easier to compare a place with your needs.</p>
            </article>
            <article className="why-card">
              <span className="why-icon yellow-icon">
                <Sparkles size={20} />
              </span>
              <h3>Find your price range</h3>
              <p>Compare options from low to high and keep your budget in view.</p>
            </article>
            <article className="why-card">
              <span className="why-icon lilac-icon">
                <MapPin size={20} />
              </span>
              <h3>Stay close to campus</h3>
              <p>Browse places by university and get a feel for the surrounding area.</p>
            </article>
            <article className="why-card">
              <span className="why-icon peach-icon">
                <Heart size={20} />
              </span>
              <h3>Save your favourites</h3>
              <p>Keep the places you like close while you think through your options.</p>
            </article>
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="how-heading">
            <div className="eyebrow muted-eyebrow">A FEW EASY STEPS</div>
            <h2>Your search, made lighter.</h2>
          </div>
          <div className="steps">
            <article>
              <span className="step-number">01</span>
              <h3>Choose your campus</h3>
              <p>Start with your school, nearby area, and what fits your budget.</p>
            </article>
            <article>
              <span className="step-number">02</span>
              <h3>Compare your options</h3>
              <p>Look through room types, prices, amenities, and distance to campus.</p>
            </article>
            <article>
              <span className="step-number">03</span>
              <h3>Save what feels right</h3>
              <p>Keep your shortlist together as you plan your next move.</p>
            </article>
          </div>
        </section>

        <section className="bottom-cta">
          <div className="cta-flower">✳</div>
          <div>
            <span className="eyebrow">YOUR NEXT CHAPTER IS CLOSER</span>
            <h2>A better start begins with a place.</h2>
            <p>Take a look around and find somewhere that feels like yours.</p>
          </div>
          <a href="#discover">
            Explore hostels <ArrowRight size={16} />
          </a>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-top">
          <div>
            <Logo />
            <p>Room to find your rhythm.</p>
          </div>
          <div className="footer-links">
            <a href="#discover">Find a hostel</a>
            <a href="#how-it-works">How it works</a>
            <a href="#why-hosta">For students</a>
          </div>
          <button
            className="back-top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            Back to top <ArrowUpRight size={14} />
          </button>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Hosta. Made for the student journey.</span>
          <span className="demo-footer">
            {liveHostels.length > 0
              ? 'Connected to Firebase Firestore · Sample & live listings'
              : 'Demo experience · Listings and prices are sample data'}
          </span>
        </div>
      </footer>
      {notice && (
        <div className="toast" role="status">
          <Check size={17} />
          {notice}
          <button onClick={() => setNotice('')} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
