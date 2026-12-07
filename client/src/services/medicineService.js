
const API_URL = 'http://localhost:3000/api';

async function request(endpoint, options = {}) {
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${API_URL}${endpoint}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(isFormData ? {} : options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    throw new Error(
      data?.error?.message || data?.message || data || 'Something went wrong',
    );
  }

  return data;
}

const json = (method, body) => ({
  method,
  body: JSON.stringify(body),
});

export function searchMedicines(query = '', city = '', page = 1) {
  const params = new URLSearchParams({
    q: query,
    page: String(page),
    limit: '12',
  });

  if (city.trim()) params.set('city', city.trim());

  return request(`/medicines/search?${params.toString()}`);
}

export function getMedicineById(id) {
  return request(`/medicines/${id}`);
}

export function getMedicineListings(id) {
  return request(`/listings/medicine/${id}`);
}

export function registerAccount(details) {
  return request('/auth/register', json('POST', details));
}

export function loginAccount(details) {
  return request('/auth/login', json('POST', details));
}

export function getSession() {
  return request('/auth/session');
}

export function logoutAccount() {
  return request('/auth/logout', { method: 'POST' });
}

export function registerPharmacy(details, files) {
  const formData = new FormData();

  Object.entries(details).forEach(([key, value]) => {
    formData.append(key, value);
  });

  files.forEach((file) => formData.append('documents', file));

  return request('/pharmacies/register', {
    method: 'POST',
    body: formData,
  });
}

export function getMyPharmacy() {
  return request('/pharmacies/mine');
}

export function getManagedListings(pharmacyId) {
  return request(`/listings/pharmacy/${pharmacyId}/manage`);
}

export function createListing(pharmacyId, details) {
  return request(`/listings/pharmacy/${pharmacyId}`, json('POST', details));
}

export function updateListingPrice(pharmacyId, listingId, price) {
  return request(
    `/listings/pharmacy/${pharmacyId}/${listingId}/price`,
    json('PATCH', { price }),
  );
}

export function updateListingAvailability(
  pharmacyId,
  listingId,
  availabilityStatus,
  availableQuantity,
) {
  return request(
    `/listings/pharmacy/${pharmacyId}/${listingId}/availability`,
    json('PATCH', { availabilityStatus, availableQuantity }),
  );
}

export function deactivateListing(pharmacyId, listingId) {
  return request(
    `/listings/pharmacy/${pharmacyId}/${listingId}/deactivate`,
    { method: 'POST' },
  );
}

export function getPendingPharmacies() {
  return request('/pharmacies/admin?status=pending&limit=50');
}

export function getAdminPharmacy(id) {
  return request(`/pharmacies/admin/${id}`);
}

export function reviewPharmacy(id, decision, rejectionReason = '') {
  return request(
    `/pharmacies/admin/${id}/verify`,
    json('POST', { decision, ...(decision === 'reject' ? { rejectionReason } : {}) }),
  );
}

export async function getVerificationDocument(pharmacyId, documentId) {
  const response = await fetch(
    `${API_URL}/pharmacies/${pharmacyId}/documents/${documentId}`,
    { credentials: 'include' },
  );

  if (!response.ok) {
    let message = 'Could not open verification document';
    try {
      const data = await response.json();
      message = data.error?.message || message;
    } catch {
      // Keep the default message.
    }
    throw new Error(message);
  }

  return response.blob();
}
