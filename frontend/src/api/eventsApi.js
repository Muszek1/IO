const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message || 'Wystąpił nieoczekiwany błąd serwera.');
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });
  } catch {
    throw new ApiError(
      0,
      'Nie można połączyć się z backendem (http://localhost:8080). Upewnij się, że Spring Boot jest uruchomiony.'
    );
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.message || `Błąd HTTP ${response.status}`,
      data?.fieldErrors || {}
    );
  }

  return data;
}

export const eventsApi = {
  getCategories: () => request('/categories'),
  getMyEvents: () => request('/events/my'),
  getEventById: (id) => request(`/events/${id}`),
  createEvent: (payload) =>
    request('/events', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateEvent: (id, payload) =>
    request(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  publishEvent: (id) =>
    request(`/events/${id}/publish`, {
      method: 'PATCH'
    }),
  archiveEvent: (id) =>
    request(`/events/${id}/archive`, {
      method: 'PATCH'
    }),
  deleteEvent: (id) =>
    request(`/events/${id}`, {
      method: 'DELETE'
    })
};
