import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import axiosInstance from '../api/axios';

// Interfaces et types
export interface User {
  id: string;
  nomComplet: string;
  email: string;
  role: string;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (login: string, password: string) => Promise<void>;
  logout: () => void;
}

// Création du contexte
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Fournisseur du contexte
interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialiser l'état depuis localStorage au montage
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    console.log('📂 [AuthContext] Initialisation depuis localStorage - Token présent:', !!storedToken);

    if (storedToken && storedUser) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setToken(storedToken);
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        console.log('✅ [AuthContext] User chargé depuis localStorage:', parsedUser);
      } catch (error) {
        console.error('Erreur lors du parsing de l\'utilisateur stocké:', error);
        localStorage.removeItem('user');
      }
    }

    setIsLoading(false);
  }, []);

  // Fonction de connexion
  const login = async (login: string, password: string) => {
    try {
      console.log('🔐 [AuthContext] Appel POST /auth/login avec login:', login);
      const response = await axiosInstance.post('/auth/login', {
        login,
        password,
      });

      console.log('📦 [AuthContext] Réponse du backend:', response.data);
      
      const { token: newToken, user: newUser } = response.data;

      // Stocker le token et l'utilisateur
      localStorage.setItem('token', newToken);
      localStorage.setItem('user', JSON.stringify(newUser));

      console.log('💾 [AuthContext] Token et user stockés dans localStorage');
      
      setToken(newToken);
      setUser(newUser);
      
      console.log('✅ [AuthContext] État mis à jour - isAuthenticated:', !!newToken);
    } catch (error: unknown) {
      console.error('❌ [AuthContext] Erreur de connexion:', error);
      throw error;
    }
  };

  // Fonction de déconnexion
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const isAuthenticated = !!token;

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated,
    isLoading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Hook personnalisé pour utiliser le contexte
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé au sein d\'un AuthProvider');
  }
  return context;
};
