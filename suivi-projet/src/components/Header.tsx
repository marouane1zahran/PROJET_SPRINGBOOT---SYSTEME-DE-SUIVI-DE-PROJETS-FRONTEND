import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  Search,
  Bell,
  LogOut,
  Menu,
} from 'lucide-react';

interface HeaderProps {
  onMenuClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  /**
   * Formatte le rôle pour l'affichage
   * ROLE_ADMINISTRATEUR → Administrateur
   * ROLE_SECRETAIRE → Secrétaire
   * ROLE_USER → Utilisateur
   */
  const formatRole = (role?: string) => {
    if (!role) return 'Utilisateur';
    
    // Enlever le préfixe "ROLE_" s'il existe
    const cleanRole = role.replace('ROLE_', '');
    
    // Convertir de UPPER_SNAKE_CASE à Title Case
    return cleanRole
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
      <div className="px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          {/* Left Section: Menu Toggle + Search */}
          <div className="flex items-center space-x-4 flex-1">
            <button
              onClick={onMenuClick}
              className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Toggle menu"
            >
              <Menu className="w-6 h-6 text-gray-700" />
            </button>

            {/* Search Bar */}
            <div className="hidden md:flex flex-1 max-w-md">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Rechercher..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>

          {/* Right Section: Notifications + Profile */}
          <div className="flex items-center space-x-6">
            {/* Notification Bell */}
            <button className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <Bell className="w-6 h-6" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            {/* Divider */}
            <div className="h-6 w-px bg-gray-300 hidden sm:block" />

            {/* Profile Section */}
            <div className="flex items-center space-x-3">
              {/* Avatar */}
              <div className="flex flex-col items-end hidden sm:flex">
                <p className="text-sm font-semibold text-gray-900">
                  {user?.nomComplet || 'Utilisateur'}
                </p>
                <p className="text-xs text-gray-500">{formatRole(user?.role)}</p>
              </div>

              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                {getInitials(user?.nomComplet)}
              </div>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="hidden sm:flex items-center space-x-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="Se déconnecter"
              >
                <LogOut className="w-5 h-5" />
                <span className="text-sm">Se déconnecter</span>
              </button>
            </div>

            {/* Mobile Logout */}
            <button
              onClick={handleLogout}
              className="sm:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Se déconnecter"
            >
              <LogOut className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden mt-4">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
