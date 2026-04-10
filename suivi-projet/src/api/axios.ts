import axios from 'axios';
import type { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

/**
 * Instance Axios configurée pour l'API Spring Boot
 * - Injecte automatiquement le Bearer Token JWT
 * - 401 → déconnexion + redirect /login
 * - 403 → rejet simple (pas de déconnexion)
 */

const axiosInstance: AxiosInstance = axios.create({
  baseURL: 'http://localhost:8080/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─────────────────────────────────────────────────────────────────
// INTERCEPTEUR DE REQUÊTE — Injection du Bearer Token
// ─────────────────────────────────────────────────────────────────
axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = 'Bearer ' + token;
    }

    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────────
// INTERCEPTEUR DE RÉPONSE — Gestion des erreurs d'auth
// ─────────────────────────────────────────────────────────────────
axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;

    if (status === 401) {
      // Token invalide ou expiré → déconnexion complète
      localStorage.clear();
      window.location.href = '/login';
    }

    // 403 : droits insuffisants → on rejette sans déconnecter
    // La page affichera le message d'erreur approprié
    return Promise.reject(error);
  }
);

export default axiosInstance;
