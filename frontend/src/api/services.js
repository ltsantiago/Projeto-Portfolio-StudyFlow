import { apiRequest } from './client';

export const authApi = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  me: () => apiRequest('/auth/me'),
};

export const subjectsApi = {
  list: () => apiRequest('/subjects'),
  create: (payload) => apiRequest('/subjects', { method: 'POST', body: payload }),
  update: (id, payload) => apiRequest(`/subjects/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/subjects/${id}`, { method: 'DELETE' }),
};

export const sessionsApi = {
  list: (params) => apiRequest('/sessions', { params }),
  create: (payload) => apiRequest('/sessions', { method: 'POST', body: payload }),
  update: (id, payload) => apiRequest(`/sessions/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/sessions/${id}`, { method: 'DELETE' }),
};

export const reviewsApi = {
  list: (params) => apiRequest('/reviews', { params }),
  complete: (id) => apiRequest(`/reviews/${id}/complete`, { method: 'PATCH' }),
};

export const dashboardApi = {
  get: (params) => apiRequest('/dashboard', { params }),
};
