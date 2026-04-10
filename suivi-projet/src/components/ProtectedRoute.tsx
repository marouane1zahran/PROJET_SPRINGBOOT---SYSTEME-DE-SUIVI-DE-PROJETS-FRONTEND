import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  // Fallback: vérifier aussi la présence du token dans localStorage
  // pour éviter une race condition entre le state et le localStorage
  const hasTokenInStorage = !!localStorage.getItem('token');
  const isUserAuthenticated = isAuthenticated || hasTokenInStorage;

  // Log pour debug
  console.log('🔐 [ProtectedRoute]', { isLoading, isAuthenticated, hasTokenInStorage, isUserAuthenticated });

  // Pendant le chargement, afficher un spinner ou un message
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Chargement...</div>
      </div>
    );
  }

  // Si non authentifié, rediriger vers le login
  if (!isUserAuthenticated) {
    console.warn('❌ [ProtectedRoute] Non authentifié - redirection vers /login');
    return <Navigate to="/login" replace />;
  }

  console.log('✅ [ProtectedRoute] Authentifié - affichage du contenu protégé');
  
  // Sinon, afficher le contenu protégé
  return <>{children}</>;
};

export default ProtectedRoute;
