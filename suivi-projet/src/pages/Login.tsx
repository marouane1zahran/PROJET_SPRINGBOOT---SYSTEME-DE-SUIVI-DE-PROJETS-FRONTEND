import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login: authLogin } = useAuth();
  // États du formulaire
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  

  /**
   * Gestion de la soumission du formulaire
   * Appel API via le contexte d'authentification
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      console.log('🔐 Tentative de connexion avec login:', login);

      // Utiliser la fonction login du contexte d'authentification
      await authLogin(login, password);

      console.log('✓ Connexion réussie!');
      console.log('✓ Token et infos utilisateur stockés dans AuthContext');
      console.log('🔄 Redirection vers le dashboard...');

      // Vérifier que le token est bien stocké dans localStorage
      const token = localStorage.getItem('token');
      console.log('💾 Token présent dans localStorage:', !!token);

      // Naviguer vers le dashboard
      // Pas besoin de setTimeout - le token est déjà dans localStorage
      // ProtectedRoute va le vérifier comme fallback
        navigate('/dashboard');
      console.log('✅ Redirection exécutée vers /dashboard');

    } catch (err: unknown) {
      console.error('❌ Erreur de connexion:', err);

      // Extraire le message d'erreur de la réponse
      let errorMsg = 'Login ou mot de passe incorrect';

      if (err && typeof err === 'object') {
        if ('response' in err) {
          const axiosError = err as {
            response?: {
              status?: number;
              data?: {
                message?: string;
              };
            };
          };
          
          // Si c'est une erreur 400/401, afficher le message du backend
          if (axiosError.response?.status === 400 || axiosError.response?.status === 401) {
            errorMsg =
              axiosError.response?.data?.message || 'Login ou mot de passe incorrect';
          } else {
            errorMsg = 'Erreur lors de la connexion. Vérifiez votre serveur backend.';
          }
        }
      }

      setErrorMessage(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Suivi de Projets</h1>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100">
          <div className="px-6 sm:px-8 py-8">
            {/* Title */}
            <h2 className="text-2xl font-bold text-gray-900 mb-1">
              Connexion
            </h2>
            <p className="text-gray-600 text-sm mb-6">
              Entrez vos identifiants pour continuer
            </p>

            {/* Error Message */}
            {errorMessage && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-red-800">{errorMessage}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Login Input (remplace Email) */}
              <div>
                <label
                  htmlFor="login"
                  className="block text-sm font-medium text-gray-900 mb-2"
                >
                  Login
                </label>
                <input
                  id="login"
                  name="login"
                  type="text"
                  autoComplete="username"
                  required
                  placeholder="Entrez votre login"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>

              {/* Password Input */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-900 mb-2"
                >
                  Mot de passe
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>

              {/* Remember me + Forgot password */}
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isLoading}
                    className="w-4 h-4 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer disabled:opacity-50"
                  />
                  <span className="text-gray-700">Se souvenir de moi</span>
                </label>
                <a
                  href="#"
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Mot de passe oublié?
                </a>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading || !login || !password}
                className="w-full mt-6 py-2.5 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center space-x-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Connexion en cours...</span>
                  </span>
                ) : (
                  'Se connecter'
                )}
              </button>
            </form>
          </div>

          {/* Footer */}
          <div className="px-6 sm:px-8 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl text-center">
            <p className="text-sm text-gray-600">
              Besoin d'aide?{' '}
              <a href="#" className="text-blue-600 hover:text-blue-700 font-medium">
                Contactez le support
              </a>
            </p>
          </div>
        </div>

        {/* Extra Info */}
        <div className="mt-8 text-center text-xs text-gray-600">
          <p>© 2026 ERP System. Tous droits réservés.</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
