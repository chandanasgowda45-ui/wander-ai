import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('wanderai_token') || null);
  const [loading, setLoading] = useState(true);

  // When token changes, fetch user profile
  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/v1/auth/profile', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        const data = await res.json();
        if (data.status === 'success') {
          setUser(data.data.user);
        } else {
          // Token is invalid or expired
          logout();
        }
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [token]);

  const login = async (email, password) => {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    if (data.status === 'success') {
      localStorage.setItem('wanderai_token', data.token);
      setToken(data.token);
      setUser(data.data.user);
      return { success: true };
    }

    return { success: false, error: data.error?.message || 'Login failed' };
  };

  const signup = async (name, email, password, preferredLanguage = 'en') => {
    const res = await fetch('/api/v1/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, preferredLanguage })
    });

    const data = await res.json();
    if (data.status === 'success') {
      localStorage.setItem('wanderai_token', data.token);
      setToken(data.token);
      setUser(data.data.user);
      return { success: true };
    }

    return { success: false, error: data.error?.message || 'Signup failed' };
  };

  const logout = () => {
    localStorage.removeItem('wanderai_token');
    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    isAuthenticated: !!user,
    loading,
    login,
    signup,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
