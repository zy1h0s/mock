import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (email, password) =>
    api.post('/api/auth/register', { email, password }),

  login: (email, password) =>
    api.post('/api/auth/login', { email, password }),

  verify: (token) =>
    api.post('/api/auth/verify', { token }),
};

export const interviewAPI = {
  create: (interview_type, duration) =>
    api.post('/api/interview/create', { interview_type, duration }),

  join: (room_code, candidate_name) =>
    api.post('/api/interview/join', { room_code, candidate_name }),

  get: (session_id) =>
    api.get(`/api/interview/${session_id}`),

  start: (session_id) =>
    api.post('/api/interview/start', { session_id }),

  pause: (session_id) =>
    api.post('/api/interview/pause', { session_id }),

  resume: (session_id) =>
    api.post('/api/interview/resume', { session_id }),

  end: (session_id) =>
    api.post('/api/interview/end', { session_id }),
};

export const questionsAPI = {
  getAll: (category, difficulty) =>
    api.get('/api/questions', { params: { category, difficulty } }),

  create: (questionData) =>
    api.post('/api/questions', questionData),

  update: (id, questionData) =>
    api.put(`/api/questions/${id}`, questionData),

  delete: (id) =>
    api.delete(`/api/questions/${id}`),

  getTemplates: () =>
    api.get('/api/questions/templates'),
};

export const feedbackAPI = {
  generate: (session_id) =>
    api.post('/api/feedback/generate', { session_id }),

  get: (session_id) =>
    api.get(`/api/feedback/${session_id}`),
};

export const transcriptAPI = {
  get: (session_id) =>
    api.get(`/api/transcript/${session_id}`),

  addEntry: (session_id, speaker, text) =>
    api.post('/api/transcript/entry', { session_id, speaker, text }),
};

export default api;
