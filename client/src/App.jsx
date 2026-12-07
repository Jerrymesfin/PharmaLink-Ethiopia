
import { useEffect, useState } from 'react';
import './styles.css';
import {
  searchMedicines,
  getMedicineById,
  getMedicineListings,
  registerAccount,
  loginAccount,
  getSession,
  logoutAccount,
  registerPharmacy,
  getMyPharmacy,
  getManagedListings,
  createListing,
  updateListingPrice,
  updateListingAvailability,
  deactivateListing,
  getPendingPharmacies,
  getAdminPharmacy,
  reviewPharmacy,
  getVerificationDocument,
} from './services/medicineService';

const money = (value) =>
  `ETB ${Number(value || 0).toLocaleString('en-ET')}`;

function ErrorMessage({ children }) {
  return children ? <div className="notice error">{children}</div> : null;
}

function SuccessMessage({ children }) {
  return children ? <div className="notice success">{children}</div> : null;
}

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('home');
  const [authMode, setAuthMode] = useState('login');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [medicines, setMedicines] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [medicineListings, setMedicineListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const [authForm, setAuthForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
  });

  const [pharmacyForm, setPharmacyForm] = useState({
    name: '',
    address: '',
    city: '',
    phone: '',
    operatingHours: '',
  });
  const [documents, setDocuments] = useState([]);

  const [pharmacy, setPharmacy] = useState(null);
  const [ownerListings, setOwnerListings] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [listingForm, setListingForm] = useState({
    medicineId: '',
    price: '',
    availabilityStatus: 'in_stock',
    availableQuantity: '1',
  });

  const [pendingPharmacies, setPendingPharmacies] = useState([]);
  const [selectedAdminPharmacy, setSelectedAdminPharmacy] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getSession()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  function showError(message) {
    setError(message || 'Something went wrong. Please try again.');
  }

  function clearMessages() {
    setError('');
    setNotice('');
  }

  async function search(pageNumber = 1) {
    setLoading(true);
    setError('');
    setSearched(true);
    setSelectedMedicine(null);

    try {
      const data = await searchMedicines(query.trim(), city, pageNumber);
      setMedicines(data.medicines || []);
      setPagination(data.pagination || null);
    } catch (err) {
      showError(err.message);
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  }

  async function openMedicine(medicine) {
    setLoading(true);
    setError('');
    try {
      const [detail, listings] = await Promise.all([
        getMedicineById(medicine.id),
        getMedicineListings(medicine.id),
      ]);
      setSelectedMedicine(detail.medicine || detail);
      setMedicineListings(listings.listings || []);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAuth(event) {
    event.preventDefault();
    setBusy(true);
    clearMessages();

    try {
      if (authMode === 'register') {
        await registerAccount({
          fullName: authForm.fullName,
          email: authForm.email,
          password: authForm.password,
          phone: authForm.phone || undefined,
        });
      }

      const data = await loginAccount({
        email: authForm.email,
        password: authForm.password,
      });

      setUser(data.user);
      setAuthForm({ fullName: '', email: '', password: '', phone: '' });
      setPage('home');
      setNotice('You are now signed in.');
    } catch (err) {
      showError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await logoutAccount();
    } catch {
      // Clear the local interface even if the session has expired.
    }

    setUser(null);
    setPharmacy(null);
    setOwnerListings([]);
    setPage('home');
    setNotice('You have signed out.');
    clearMessages();
  }

  async function handlePharmacyRegistration(event) {
    event.preventDefault();
    setBusy(true);
    clearMessages();

    try {
      if (!documents.length) {
        throw new Error('Please upload at least one verification document.');
      }

      if (documents.some((file) => file.size > 5 * 1024 * 1024)) {
        throw new Error('Each document must be 5 MB or smaller.');
      }

      await registerPharmacy(pharmacyForm, documents);

      // Pharmacy registration changes the account role.
      // Sign in again to refresh the role stored in the session cookie.
      await logoutAccount();
      const loginData = await loginAccount({
        email: authForm.email,
        password: authForm.password,
      });

      setUser(loginData.user);
      setPage('owner');
      setNotice('Pharmacy registered. It is now waiting for admin verification.');
      await loadOwnerData();
    } catch (err) {
      showError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function loadOwnerData() {
    setError('');
    try {
      const data = await getMyPharmacy();
      const currentPharmacy = data.pharmacy || data;
      setPharmacy(currentPharmacy);

      const [listingData, catalogData] = await Promise.all([
        getManagedListings(currentPharmacy.id),
        searchMedicines('', '', 1),
      ]);

      setOwnerListings(listingData.listings || []);
      setCatalog(catalogData.medicines || []);
    } catch (err) {
      showError(err.message);
    }
  }

  async function openOwnerPage() {
    setPage('owner');
    setNotice('');
    await loadOwnerData();
  }

  async function handleCreateListing(event) {
    event.preventDefault();
    if (!pharmacy) return;

    setBusy(true);
    clearMessages();

    try {
      await createListing(pharmacy.id, {
        medicineId: Number(listingForm.medicineId),
        price: listingForm.price,
        availabilityStatus: listingForm.availabilityStatus,
        availableQuantity: Number(listingForm.availableQuantity),
      });

      setListingForm({
        medicineId: '',
        price: '',
        availabilityStatus: 'in_stock',
        availableQuantity: '1',
      });
      await loadOwnerData();
      setNotice('Medicine listing added successfully.');
    } catch (err) {
      showError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdatePrice(listing) {
    const price = window.prompt('Enter the new price in ETB:', listing.price);
    if (price === null) return;
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(price.trim())) {
      showError('Enter a valid price, for example 25.00.');
      return;
    }

    try {
      await updateListingPrice(pharmacy.id, listing.id, price.trim());
      await loadOwnerData();
      setNotice('Price updated.');
    } catch (err) {
      showError(err.message);
    }
  }

  async function handleUpdateAvailability(listing) {
    const availabilityStatus = window.prompt(
      'Enter in_stock, low_stock, or out_of_stock:',
      listing.availabilityStatus,
    );
    if (availabilityStatus === null) return;

    const allowed = ['in_stock', 'low_stock', 'out_of_stock'];
    if (!allowed.includes(availabilityStatus)) {
      showError('Choose in_stock, low_stock, or out_of_stock.');
      return;
    }

    const quantityText = window.prompt(
      'Enter available quantity:',
      String(listing.availableQuantity ?? 0),
    );
    if (quantityText === null) return;

    const quantity = Number(quantityText);
    if (!Number.isInteger(quantity) || quantity < 0) {
      showError('Quantity must be a whole number of zero or more.');
      return;
    }

    try {
      await updateListingAvailability(
        pharmacy.id,
        listing.id,
        availabilityStatus,
        quantity,
      );
      await loadOwnerData();
      setNotice('Availability updated.');
    } catch (err) {
      showError(err.message);
    }
  }

  async function handleDeactivate(listing) {
    if (!window.confirm(`Remove ${listing.medicine?.name || 'this listing'}?`)) return;

    try {
      await deactivateListing(pharmacy.id, listing.id);
      await loadOwnerData();
      setNotice('Listing deactivated.');
    } catch (err) {
      showError(err.message);
    }
  }

  async function openAdminPage() {
    setPage('admin');
    setSelectedAdminPharmacy(null);
    setError('');
    try {
      const data = await getPendingPharmacies();
      setPendingPharmacies(data.pharmacies || []);
    } catch (err) {
      showError(err.message);
    }
  }

  async function inspectPharmacy(item) {
    setError('');
    try {
      const data = await getAdminPharmacy(item.id);
      setSelectedAdminPharmacy(data.pharmacy || data);
    } catch (err) {
      showError(err.message);
    }
  }

  async function handleReview(decision) {
    if (!selectedAdminPharmacy) return;
    if (decision === 'reject' && !rejectReason.trim()) {
      showError('Please enter a reason for rejecting this pharmacy.');
      return;
    }

    if (!window.confirm(`Are you sure you want to ${decision} this pharmacy?`)) return;

    setBusy(true);
    clearMessages();

    try {
      await reviewPharmacy(
        selectedAdminPharmacy.id,
        decision,
        rejectReason.trim(),
      );
      setSelectedAdminPharmacy(null);
      setRejectReason('');
      const data = await getPendingPharmacies();
      setPendingPharmacies(data.pharmacies || []);
      setNotice(`Pharmacy ${decision === 'approve' ? 'approved' : 'rejected'}.`);
    } catch (err) {
      showError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function openDocument(pharmacyId, documentId) {
    try {
      const blob = await getVerificationDocument(pharmacyId, documentId);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      showError(err.message);
    }
  }

  function goToAuth(mode) {
    setAuthMode(mode);
    setPage('auth');
    clearMessages();
  }

  const isAdmin = user?.role === 'admin';
  const isOwner = user?.role === 'pharmacy_owner';

  return (
    <div className="app">
      <header className="navbar">
        <button className="brand" onClick={() => setPage('home')}>
          <span className="brand-mark">P</span>
          <span>Pharma<span>Link</span></span>
        </button>

        <nav className="nav-links">
          <button onClick={() => setPage('home')}>Find Medicine</button>
          {user && isOwner && (
            <button onClick={openOwnerPage}>Pharmacy Portal</button>
          )}
          {user && isAdmin && (
            <button onClick={openAdminPage}>Admin Panel</button>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="user-label">{user.fullName || user.email}</span>
              <button className="button button-outline button-small" onClick={handleLogout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <button className="nav-login" onClick={() => goToAuth('login')}>Sign in</button>
              <button className="button button-primary button-small" onClick={() => goToAuth('register')}>
                Create account
              </button>
            </>
          )}
        </div>
      </header>

      <main>
        <div className="page-container">
          <ErrorMessage>{error}</ErrorMessage>
          <SuccessMessage>{notice}</SuccessMessage>

          {page === 'home' && (
            <>
              {!selectedMedicine ? (
                <>
                  <section className="hero">
                    <div className="hero-content">
                      <div className="eyebrow"><span /> MEDICINE DISCOVERY IN ETHIOPIA</div>
                      <h1>Find the medicine you need, <em>with confidence.</em></h1>
                      <p>
                        Search medicines and discover pharmacies, prices, and
                        availability in your city.
                      </p>

                      <form
                        className="search-panel"
                        onSubmit={(event) => {
                          event.preventDefault();
                          search(1);
                        }}
                      >
                        <div className="search-field">
                          <label htmlFor="medicine-search">Medicine name</label>
                          <input
                            id="medicine-search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="e.g. Paracetamol, Amoxicillin..."
                          />
                        </div>
                        <div className="search-divider" />
                        <div className="search-field city-field">
                          <label htmlFor="city-search">City</label>
                          <input
                            id="city-search"
                            value={city}
                            onChange={(event) => setCity(event.target.value)}
                            placeholder="e.g. Bahir Dar"
                          />
                        </div>
                        <button className="button button-primary search-button" disabled={loading}>
                          <span>⌕</span> {loading ? 'Searching...' : 'Search medicines'}
                        </button>
                      </form>
                      <div className="search-hint">Search the medicine catalog without creating an account.</div>
                    </div>
                    <div className="hero-art">
                      <div className="art-circle">
                        <div className="medicine-box">
                          <div className="box-cross">+</div>
                          <strong>PHARMA</strong>
                          <small>CARE & WELLNESS</small>
                        </div>
                        <div className="art-pill pill-one" />
                        <div className="art-pill pill-two" />
                        <div className="art-leaf">✳</div>
                      </div>
                    </div>
                  </section>

                  <section className="trust-row">
                    <div><span className="trust-icon">⌕</span><strong>Search simply</strong><small>Find medicines by name</small></div>
                    <div><span className="trust-icon">⌖</span><strong>Compare pharmacies</strong><small>Explore local availability</small></div>
                    <div><span className="trust-icon">✓</span><strong>Verified pharmacies</strong><small>See approved providers</small></div>
                  </section>

                  {searched && (
                    <section className="results-section" id="results">
                      <div className="section-heading">
                        <div>
                          <div className="eyebrow">MEDICINE CATALOG</div>
                          <h2>Search results</h2>
                          <p>{pagination?.total ?? medicines.length} medicine(s) found</p>
                        </div>
                      </div>

                      {loading ? (
                        <div className="empty-state">Searching medicines...</div>
                      ) : medicines.length ? (
                        <>
                          <div className="medicine-grid">
                            {medicines.map((medicine) => (
                              <button
                                className="medicine-card"
                                key={medicine.id}
                                onClick={() => openMedicine(medicine)}
                              >
                                <div className="medicine-icon">✚</div>
                                <div className="medicine-card-content">
                                  <h3>{medicine.name}</h3>
                                  <p>{medicine.strength || 'Medicine'} {medicine.dosageForm || ''}</p>
                                  <span className="card-link">View pharmacies <span>→</span></span>
                                </div>
                              </button>
                            ))}
                          </div>

                          {pagination?.totalPages > 1 && (
                            <div className="pagination">
                              <button
                                disabled={pagination.page <= 1}
                                onClick={() => search(pagination.page - 1)}
                              >Previous</button>
                              <span>Page {pagination.page} of {pagination.totalPages}</span>
                              <button
                                disabled={pagination.page >= pagination.totalPages}
                                onClick={() => search(pagination.page + 1)}
                              >Next</button>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="empty-state">
                          <div className="empty-icon">⌕</div>
                          <h3>No medicines found</h3>
                          <p>Try another medicine name or city.</p>
                        </div>
                      )}
                    </section>
                  )}

                  {!searched && (
                    <section className="intro-section">
                      <div>
                        <div className="eyebrow">HOW IT WORKS</div>
                        <h2>A simpler way to find your medicine.</h2>
                        <p>Search the catalog, compare pharmacy listings, and contact a pharmacy to confirm availability.</p>
                      </div>
                      <div className="steps">
                        <div><b>01</b><strong>Search</strong><span>Enter a medicine name and your city.</span></div>
                        <div><b>02</b><strong>Compare</strong><span>Review pharmacy prices and stock information.</span></div>
                        <div><b>03</b><strong>Connect</strong><span>Contact the pharmacy before visiting.</span></div>
                      </div>
                    </section>
                  )}
                </>
              ) : (
                <section className="detail-section">
                  <button className="back-button" onClick={() => setSelectedMedicine(null)}>← Back to search results</button>
                  <div className="detail-header">
                    <div className="medicine-icon large">✚</div>
                    <div>
                      <div className="eyebrow">MEDICINE DETAILS</div>
                      <h1>{selectedMedicine.name}</h1>
                      <p>{selectedMedicine.strength} {selectedMedicine.dosageForm}</p>
                    </div>
                  </div>
                  {selectedMedicine.description && (
                    <div className="description-card">
                      <h3>About this medicine</h3>
                      <p>{selectedMedicine.description}</p>
                    </div>
                  )}

                  <div className="section-heading listing-heading">
                    <div><div className="eyebrow">LOCAL PHARMACIES</div><h2>Available pharmacy listings</h2></div>
                    <span className="result-count">{medicineListings.length} listing(s)</span>
                  </div>

                  {medicineListings.length ? (
                    <div className="pharmacy-grid">
                      {medicineListings.map((listing) => (
                        <article className="pharmacy-card" key={listing.id}>
                          <div className="pharmacy-card-top">
                            <div className="pharmacy-symbol">✚</div>
                            <span className={`status status-${listing.availabilityStatus}`}>
                              {listing.availabilityStatus?.replaceAll('_', ' ')}
                            </span>
                          </div>
                          <h3>{listing.pharmacy?.name}</h3>
                          <p className="muted">{listing.pharmacy?.address}, {listing.pharmacy?.city}</p>
                          <div className="price">{money(listing.price)}</div>
                          <div className="listing-meta">
                            <span>Quantity: {listing.availableQuantity ?? 'Not provided'}</span>
                            <span>Updated: {listing.availabilityUpdatedAt ? new Date(listing.availabilityUpdatedAt).toLocaleString() : 'Not provided'}</span>
                          </div>
                          <p className="muted">Hours: {listing.pharmacy?.operatingHours || 'Contact pharmacy'}</p>
                          {listing.pharmacy?.phone && (
                            <a className="button button-primary contact-button" href={`tel:${listing.pharmacy.phone}`}>
                              Call pharmacy
                            </a>
                          )}
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <h3>No pharmacy listings yet</h3>
                      <p>There are currently no active listings from approved pharmacies for this medicine.</p>
                    </div>
                  )}
                  <p className="disclaimer">Availability and prices are provided by pharmacies and may change. Please contact the pharmacy to confirm before visiting.</p>
                </section>
              )}
            </>
          )}

          {page === 'auth' && (
            <section className="form-page">
              <div className="form-card">
                <div className="eyebrow">WELCOME TO PHARMALINK</div>
                <h1>{authMode === 'login' ? 'Sign in to your account' : 'Create your account'}</h1>
                <p className="muted">Sign in to manage your pharmacy or access your account.</p>

                <form onSubmit={handleAuth} className="stack-form">
                  {authMode === 'register' && (
                    <>
                      <label>Full name<input required value={authForm.fullName} onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })} /></label>
                      <label>Phone number <span className="optional">(optional)</span><input value={authForm.phone} onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })} /></label>
                    </>
                  )}
                  <label>Email address<input required type="email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} /></label>
                  <label>Password<input required type="password" minLength="10" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} /></label>
                  <button className="button button-primary full-button" disabled={busy}>
                    {busy ? 'Please wait...' : authMode === 'login' ? 'Sign in' : 'Create account'}
                  </button>
                </form>
                <p className="switch-auth">
                  {authMode === 'login' ? "Don't have an account?" : 'Already have an account?'}
                  <button onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); clearMessages(); }}>
                    {authMode === 'login' ? 'Create one' : 'Sign in'}
                  </button>
                </p>
                <button className="back-button" onClick={() => setPage('home')}>← Back to home</button>
              </div>
            </section>
          )}

          {page === 'owner' && (
            <section className="portal-section">
              <div className="portal-heading">
                <div><div className="eyebrow">PHARMACY PORTAL</div><h1>Manage your pharmacy</h1><p className="muted">Manage your pharmacy information and medicine availability.</p></div>
                <button className="button button-outline" onClick={loadOwnerData}>Refresh</button>
              </div>

              {!pharmacy ? (
                <div className="form-card wide">
                  <h2>Register your pharmacy</h2>
                  <p className="muted">Create your pharmacy profile and submit at least one verification document.</p>
                  <form className="stack-form" onSubmit={handlePharmacyRegistration}>
                    <label>Pharmacy name<input required value={pharmacyForm.name} onChange={(e) => setPharmacyForm({ ...pharmacyForm, name: e.target.value })} /></label>
                    <label>Address<input required value={pharmacyForm.address} onChange={(e) => setPharmacyForm({ ...pharmacyForm, address: e.target.value })} /></label>
                    <label>City<input required value={pharmacyForm.city} onChange={(e) => setPharmacyForm({ ...pharmacyForm, city: e.target.value })} /></label>
                    <label>Phone<input required value={pharmacyForm.phone} onChange={(e) => setPharmacyForm({ ...pharmacyForm, phone: e.target.value })} /></label>
                    <label>Operating hours<input required placeholder="e.g. Mon-Sat, 8:00 AM - 8:00 PM" value={pharmacyForm.operatingHours} onChange={(e) => setPharmacyForm({ ...pharmacyForm, operatingHours: e.target.value })} /></label>
                    <label>Verification documents <span className="optional">(PDF, JPG, PNG; up to 5 MB each)</span>
                      <input required type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setDocuments(Array.from(e.target.files || []))} />
                    </label>
                    <div className="file-list">{documents.map((file) => <span key={`${file.name}-${file.size}`}>{file.name}</span>)}</div>
                    <button className="button button-primary full-button" disabled={busy}>{busy ? 'Submitting...' : 'Submit pharmacy registration'}</button>
                  </form>
                </div>
              ) : (
                <>
                  <div className="pharmacy-overview">
                    <div><span className="eyebrow">YOUR PHARMACY</span><h2>{pharmacy.name}</h2><p>{pharmacy.address}, {pharmacy.city}</p></div>
                    <span className={`status status-${pharmacy.verificationStatus}`}>{pharmacy.verificationStatus}</span>
                  </div>

                  {pharmacy.verificationStatus === 'pending' && (
                    <div className="notice warning">Your pharmacy registration is awaiting administrator verification. Your listings will not appear in public search until your pharmacy is approved.</div>
                  )}
                  {pharmacy.verificationStatus === 'rejected' && (
                    <div className="notice error">Registration rejected: {pharmacy.rejectionReason || 'Please contact the administrator.'}</div>
                  )}

                  <div className="section-heading"><div><div className="eyebrow">INVENTORY</div><h2>Your medicine listings</h2></div></div>

                  <div className="form-card wide">
                    <h3>Add a medicine listing</h3>
                    <form className="listing-form" onSubmit={handleCreateListing}>
                      <label>Medicine
                        <select required value={listingForm.medicineId} onChange={(e) => setListingForm({ ...listingForm, medicineId: e.target.value })}>
                          <option value="">Select a medicine</option>
                          {catalog.map((item) => <option key={item.id} value={item.id}>{item.name} {item.strength || ''}</option>)}
                        </select>
                      </label>
                      <label>Price (ETB)<input required type="number" min="0" step="0.01" value={listingForm.price} onChange={(e) => setListingForm({ ...listingForm, price: e.target.value })} /></label>
                      <label>Availability
                        <select value={listingForm.availabilityStatus} onChange={(e) => setListingForm({ ...listingForm, availabilityStatus: e.target.value })}>
                          <option value="in_stock">In stock</option>
                          <option value="low_stock">Low stock</option>
                          <option value="out_of_stock">Out of stock</option>
                        </select>
                      </label>
                      <label>Quantity<input required type="number" min="0" step="1" value={listingForm.availableQuantity} onChange={(e) => setListingForm({ ...listingForm, availableQuantity: e.target.value })} /></label>
                      <button className="button button-primary" disabled={busy}>Add listing</button>
                    </form>
                  </div>

                  <div className="owner-list">
                    {ownerListings.length ? ownerListings.map((listing) => (
                      <article className="owner-listing" key={listing.id}>
                        <div><h3>{listing.medicine?.name || listing.medicineName || `Medicine #${listing.medicineId}`}</h3><p>{money(listing.price)} · {listing.availabilityStatus?.replaceAll('_', ' ')} · Qty: {listing.availableQuantity}</p></div>
                        <div className="owner-actions">
                          <button onClick={() => handleUpdatePrice(listing)}>Edit price</button>
                          <button onClick={() => handleUpdateAvailability(listing)}>Update stock</button>
                          <button className="danger-text" onClick={() => handleDeactivate(listing)}>Deactivate</button>
                        </div>
                      </article>
                    )) : <div className="empty-state">You have not added any medicine listings yet.</div>}
                  </div>
                </>
              )}
            </section>
          )}

          {page === 'admin' && (
            <section className="portal-section">
              <div className="portal-heading">
                <div><div className="eyebrow">ADMINISTRATION</div><h1>Pharmacy verification</h1><p className="muted">Review pharmacy registrations and submitted documents.</p></div>
                <button className="button button-outline" onClick={openAdminPage}>Refresh</button>
              </div>

              {selectedAdminPharmacy ? (
                <div className="form-card wide">
                  <button className="back-button" onClick={() => setSelectedAdminPharmacy(null)}>← Back to pending pharmacies</button>
                  <div className="detail-admin">
                    <div><div className="eyebrow">PHARMACY APPLICATION</div><h2>{selectedAdminPharmacy.name}</h2><p>{selectedAdminPharmacy.address}, {selectedAdminPharmacy.city}</p></div>
                    <span className={`status status-${selectedAdminPharmacy.verificationStatus}`}>{selectedAdminPharmacy.verificationStatus}</span>
                  </div>
                  <div className="admin-info">
                    <p><strong>Phone:</strong> {selectedAdminPharmacy.phone}</p>
                    <p><strong>Operating hours:</strong> {selectedAdminPharmacy.operatingHours}</p>
                    <p><strong>Owner:</strong> {selectedAdminPharmacy.owner?.fullName || 'Not provided'}</p>
                    <p><strong>Owner email:</strong> {selectedAdminPharmacy.owner?.email}</p>
                  </div>

                  <h3>Verification documents</h3>
                  <div className="document-list">
                    {(selectedAdminPharmacy.documents || []).map((document) => (
                      <div key={document.id}>
                        <span>▤ {document.originalName}</span>
                        <button onClick={() => openDocument(selectedAdminPharmacy.id, document.id)}>Open document</button>
                      </div>
                    ))}
                    {!selectedAdminPharmacy.documents?.length && <p className="muted">No documents submitted.</p>}
                  </div>

                  {selectedAdminPharmacy.verificationStatus === 'pending' && (
                    <div className="review-actions">
                      <label>Reason for rejection (required only when rejecting)
                        <textarea rows="3" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Explain why this application is rejected..." />
                      </label>
                      <div>
                        <button className="button button-danger" disabled={busy} onClick={() => handleReview('reject')}>Reject application</button>
                        <button className="button button-primary" disabled={busy} onClick={() => handleReview('approve')}>Approve pharmacy</button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="admin-list">
                  <h2>Pending applications <span className="count-badge">{pendingPharmacies.length}</span></h2>
                  {pendingPharmacies.length ? pendingPharmacies.map((item) => (
                    <article className="admin-item" key={item.id}>
                      <div><h3>{item.name}</h3><p>{item.city} · {item.address}</p><small>{item.owner?.email || item.owner?.fullName || 'Pharmacy owner'}</small></div>
                      <button className="button button-primary button-small" onClick={() => inspectPharmacy(item)}>Review application</button>
                    </article>
                  )) : <div className="empty-state"><h3>No pending applications</h3><p>New pharmacy registrations will appear here.</p></div>}
                </div>
              )}
            </section>
          )}
        </div>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div className="brand footer-brand"><span className="brand-mark">P</span><span>Pharma<span>Link</span></span></div>
          <p>Helping people discover pharmacies and medicine availability in Ethiopia.</p>
          <small>Always contact a pharmacy to confirm availability and price. PharmaLink does not provide medical advice.</small>
          <small>© {new Date().getFullYear()} PharmaLink Ethiopia</small>
        </div>
      </footer>

      {!user && page === 'home' && (
        <button className="floating-owner" onClick={() => goToAuth('login')}>
          Pharmacy owner? <strong>Sign in or register →</strong>
        </button>
      )}
      {user && !isOwner && !isAdmin && page === 'home' && (
        <button className="floating-owner" onClick={openOwnerPage}>
          Register your pharmacy <strong>Get started →</strong>
        </button>
      )}
    </div>
  );
}

export default App;
