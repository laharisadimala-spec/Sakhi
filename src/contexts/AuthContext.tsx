import React, { createContext, useContext, useEffect, useState } from 'react';

interface AuthContextType {
  userId: string;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userId, setUserId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    try {
      const STORAGE_KEY = 'sakhi_anonymous_id';
      let id = localStorage.getItem(STORAGE_KEY);

      if (!id) {
        // Generate a new anonymous UUID
        id = crypto.randomUUID();
        localStorage.setItem(STORAGE_KEY, id);
        console.log('AuthContext: Generated new anonymous UUID for first launch:', id);
      } else {
        console.log('AuthContext: Loaded existing anonymous UUID:', id);
      }

      setUserId(id);
    } catch (error) {
      console.error('AuthContext: Failed to load/generate anonymous UUID:', error);
      // Fallback
      setUserId('fallback-anonymous-user-id');
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ userId, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
