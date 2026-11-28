import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole = 'OPERATOR' | 'PASSENGER' | 'PLANNER';

export interface UserProfile {
  id: number;
  email: string;
  name: string;
  username: string;
  avatar: string;
  role: UserRole;
  auth_provider: 'google' | 'email';
  is_staff?: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  role: UserRole;
  loginWithGoogle: (payload: { email: string; name?: string; avatar?: string; role?: UserRole; credential?: string }) => Promise<void>;
  loginWithEmail: (email: string, password: string, role?: UserRole) => Promise<void>;
  signupWithEmail: (name: string, email: string, password: string, role?: UserRole) => Promise<void>;
  logout: () => void;
  switchRole: (role: UserRole) => void;
  isAuthModalOpen: boolean;
  openAuthModal: (initialMode?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
  authModalMode: 'signin' | 'signup';
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_USER = 'transittwin_auth_user';
const LOCAL_STORAGE_KEY_TOKEN = 'transittwin_auth_token';

// Default initial user for instant hackathon demo experience
const DEFAULT_DEMO_USER: UserProfile = {
  id: 101,
  email: 'aditya.bisoi@gmail.com',
  name: 'Aditya Bisoi',
  username: 'adityabisoi',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
  role: 'OPERATOR',
  auth_provider: 'google',
  is_staff: true,
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const savedUser = localStorage.getItem(LOCAL_STORAGE_KEY_USER);
    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch (e) {
        return DEFAULT_DEMO_USER;
      }
    }
    return DEFAULT_DEMO_USER;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(LOCAL_STORAGE_KEY_TOKEN) || 'demo_token_signed';
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');

  useEffect(() => {
    if (user) {
      localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEY_USER);
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem(LOCAL_STORAGE_KEY_TOKEN, token);
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEY_TOKEN);
    }
  }, [token]);

  const openAuthModal = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const loginWithGoogle = async (payload: {
    email: string;
    name?: string;
    avatar?: string;
    role?: UserRole;
    credential?: string;
  }) => {
    try {
      const res = await fetch('/api/v1/auth/google/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Google Authentication failed.');
      }

      const data = await res.json();
      setUser(data.user);
      setToken(data.token);
      setIsAuthModalOpen(false);
    } catch (err: any) {
      // Fallback local login for smooth offline/client-only operation
      const fallbackUser: UserProfile = {
        id: Math.floor(Math.random() * 1000) + 1,
        email: payload.email,
        name: payload.name || payload.email.split('@')[0],
        username: payload.email.split('@')[0],
        avatar: payload.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${payload.email}`,
        role: payload.role || 'OPERATOR',
        auth_provider: 'google',
        is_staff: true,
      };
      setUser(fallbackUser);
      setToken('client_google_token_' + Date.now());
      setIsAuthModalOpen(false);
    }
  };

  const loginWithEmail = async (email: string, password: string, role: UserRole = 'OPERATOR') => {
    const res = await fetch('/api/v1/auth/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role }),
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || 'Invalid email or password.');
    }

    const data = await res.json();
    setUser(data.user);
    setToken(data.token);
    setIsAuthModalOpen(false);
  };

  const signupWithEmail = async (name: string, email: string, password: string, role: UserRole = 'OPERATOR') => {
    const res = await fetch('/api/v1/auth/signup/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role }),
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || 'Failed to create account.');
    }

    const data = await res.json();
    setUser(data.user);
    setToken(data.token);
    setIsAuthModalOpen(false);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(LOCAL_STORAGE_KEY_USER);
    localStorage.removeItem(LOCAL_STORAGE_KEY_TOKEN);
  };

  const switchRole = (newRole: UserRole) => {
    if (user) {
      const updatedUser = { ...user, role: newRole };
      setUser(updatedUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        role: user?.role || 'PASSENGER',
        loginWithGoogle,
        loginWithEmail,
        signupWithEmail,
        logout,
        switchRole,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        authModalMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
