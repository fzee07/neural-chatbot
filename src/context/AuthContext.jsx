import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api.js';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // On mount: check localStorage for existing session
  useEffect(() => {
    const storedToken = localStorage.getItem('neuralchat_token');
    const storedUser = localStorage.getItem('neuralchat_user');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('neuralchat_token');
        localStorage.removeItem('neuralchat_user');
      }
    }
    setLoading(false);
  }, []);

  const saveSession = useCallback((userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('neuralchat_token', authToken);
    localStorage.setItem('neuralchat_user', JSON.stringify(userData));
  }, []);

  const login = useCallback(async (email, password) => {
    const response = await authApi.login({ email, password });
    const { user: userData, token: authToken } = response.data;
    saveSession(
      { id: userData.id, name: userData.name, email: userData.email },
      authToken
    );
    return response;
  }, [saveSession]);

  const register = useCallback(async (name, email, password) => {
    const response = await authApi.register({ name, email, password });
    const { user: userData, token: authToken } = response.data;
    // Auto-login after registration
    saveSession(
      { id: userData.id, name: userData.name, email: userData.email },
      authToken
    );
    return response;
  }, [saveSession]);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('neuralchat_token');
    localStorage.removeItem('neuralchat_user');
  }, []);

  const value = {
    user,
    token,
    isAuthenticated: !!token,
    loading,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
