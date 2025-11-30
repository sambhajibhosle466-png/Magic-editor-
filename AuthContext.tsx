import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  upgradeToPremium: () => void;
  incrementUsage: () => void;
  isLoading: boolean;
  FREE_LIMIT: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const FREE_LIMIT = 3; // Strict limit for free users

  useEffect(() => {
    // Check for existing session
    const storedEmail = localStorage.getItem('auth_email');
    if (storedEmail) {
      loadUser(storedEmail);
    } else {
      setIsLoading(false);
    }
  }, []);

  const loadUser = (email: string) => {
    const userDataStr = localStorage.getItem(`user_data_${email}`);
    let userData: User;

    if (userDataStr) {
      userData = JSON.parse(userDataStr);
      setUser(userData);
    }
    setIsLoading(false);
  };

  const saveUserData = (userData: User) => {
    localStorage.setItem(`user_data_${userData.email}`, JSON.stringify(userData));
  };

  const login = async (email: string, password: string): Promise<void> => {
    setIsLoading(true);
    
    // Simulate API network delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const userDataStr = localStorage.getItem(`user_data_${email}`);

    if (userDataStr) {
      // User exists - Attempt Login
      const userData: User = JSON.parse(userDataStr);
      
      // Check password
      // Note: In a real app, passwords would be hashed. For this demo, we store as plain text or handle legacy users.
      if (userData.password && userData.password !== password) {
        setIsLoading(false);
        throw new Error("Incorrect password. Please try again.");
      }

      // If user exists but has no password (migrating from old version), set it now.
      if (!userData.password) {
        userData.password = password;
        saveUserData(userData);
      }

      setUser(userData);
      localStorage.setItem('auth_email', email);
    } else {
      // User does not exist - Register new user
      const newUser: User = {
        email,
        password,
        isPremium: false,
        generationCount: 0
      };
      saveUserData(newUser);
      setUser(newUser);
      localStorage.setItem('auth_email', email);
    }

    setIsLoading(false);
  };

  const logout = () => {
    localStorage.removeItem('auth_email');
    setUser(null);
  };

  const upgradeToPremium = () => {
    if (user) {
      const updatedUser = { ...user, isPremium: true };
      setUser(updatedUser);
      saveUserData(updatedUser);
    }
  };

  const incrementUsage = () => {
    if (user) {
      const updatedUser = { ...user, generationCount: user.generationCount + 1 };
      setUser(updatedUser);
      saveUserData(updatedUser);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      logout, 
      upgradeToPremium, 
      incrementUsage,
      isLoading,
      FREE_LIMIT
    }}>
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
