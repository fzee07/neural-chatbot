/* ══════════════════════════════════════════════════════════════
   API Service — Centralized HTTP Client
   ══════════════════════════════════════════════════════════════ */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// ── Helper ──────────────────────────────────────────────────

const request = async (endpoint, options = {}) => {
  const url = `${BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(url, config);
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
};

const authHeaders = (token) => ({
  Authorization: `Bearer ${token}`,
});

// ── Auth API ────────────────────────────────────────────────

export const authApi = {
  register: async ({ name, email, password }) => {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },

  login: async ({ email, password }) => {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
};

// ── Chat API ────────────────────────────────────────────────

export const chatApi = {
  createConversation: async (token, { title, chatRole }) => {
    return request('/api/chat/conversations', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ title, chatRole }),
    });
  },

  getConversations: async (token) => {
    return request('/api/chat/conversations', {
      method: 'GET',
      headers: authHeaders(token),
    });
  },

  getConversation: async (token, conversationId) => {
    return request(`/api/chat/conversations/${conversationId}`, {
      method: 'GET',
      headers: authHeaders(token),
    });
  },

  deleteConversation: async (token, conversationId) => {
    return request(`/api/chat/conversations/${conversationId}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  },

  getMessages: async (token, conversationId) => {
    return request(`/api/chat/conversations/${conversationId}/messages`, {
      method: 'GET',
      headers: authHeaders(token),
    });
  },

  sendMessage: async (token, conversationId, { message, stream }) => {
    return request(`/api/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ message, stream }),
    });
  },

  sendMessageStream: async (token, conversationId, message) => {
    const url = `${BASE_URL}/api/chat/conversations/${conversationId}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message, stream: true }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Stream request failed');
    }

    return response;
  },
};
