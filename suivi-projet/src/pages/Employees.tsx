import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, AlertCircle, Loader, User } from 'lucide-react';
import axiosInstance from '../api/axios';

/**
 * INTERFACES - Basées sur le Swagger du backend
 */
interface EmployeResponseDTO {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  profilId: number;
}

interface EmployeCreateDTO {
  matricule: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  login: string;
  password: string;
  profilId: number;
}

// Formulaire de modification — correspond exactement à EmployeResponseDTO (sans login/password)
interface EmployeUpdateDTO {
  matricule: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  profilId: number;
}

const EMPTY_CREATE: EmployeCreateDTO = {
  matricule: '',
  nom: '',
  prenom: '',
  email: '',
  telephone: '',
  login: '',
  password: '',
  profilId: 1,
};

const EMPTY_UPDATE: EmployeUpdateDTO = {
  matricule: '',
  nom: '',
  prenom: '',
  email: '',
  telephone: '',
  profilId: 1,
};

const Employees: React.FC = () => {
  // États principaux
  const [employes, setEmployes] = useState<EmployeResponseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Formulaire création
  const [createForm, setCreateForm] = useState<EmployeCreateDTO>(EMPTY_CREATE);
  // Formulaire modification (sans login/password)
  const [updateForm, setUpdateForm] = useState<EmployeUpdateDTO>(EMPTY_UPDATE);

  // ─────────────────────────────────────────────
  // APPELS API
  // ─────────────────────────────────────────────

  /** GET /employes */
  const fetchEmployes = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axiosInstance.get<EmployeResponseDTO[]>('/employes');
      setEmployes(response.data);
      console.log('✓ Employés chargés:', response.data);
    } catch (err) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? (err as { message: string }).message
          : 'Erreur lors du chargement des employés';
      setError(msg);
      console.error('❌ Erreur:', msg);
    } finally {
      setLoading(false);
    }
  };

  /** POST /employes */
  const createEmploye = async (data: EmployeCreateDTO) => {
    try {
      setIsSaving(true);
      const response = await axiosInstance.post<EmployeResponseDTO>('/employes', data);
      setEmployes(prev => [...prev, response.data]);
      console.log('✓ Employé créé:', response.data);
      closeModal();
    } catch (err) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? (err as { message: string }).message
          : 'Erreur lors de la création';
      setError(msg);
      console.error('❌ Erreur:', msg);
    } finally {
      setIsSaving(false);
    }
  };

  /** PUT /employes/:id */
  const updateEmploye = async (id: number, data: EmployeUpdateDTO) => {
    try {
      setIsSaving(true);

      const payload: EmployeUpdateDTO = {
        ...data,
        profilId: parseInt(data.profilId.toString(), 10),
      };

      console.log('📤 Payload envoyé :', payload);

      const response = await axiosInstance.put<EmployeResponseDTO>(`/employes/${id}`, payload);
      setEmployes(prev => prev.map(e => (e.id === id ? response.data : e)));
      console.log('✓ Employé modifié:', response.data);
      closeModal();
    } catch (err) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? (err as { message: string }).message
          : 'Erreur lors de la modification';
      setError(msg);
      console.error('❌ Erreur:', msg);
    } finally {
      setIsSaving(false);
    }
  };

  /** DELETE /employes/:id */
  const deleteEmploye = async (id: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet employé ?')) return;
    try {
      setIsSaving(true);
      await axiosInstance.delete(`/employes/${id}`);
      setEmployes(prev => prev.filter(e => e.id !== id));
      console.log('✓ Employé supprimé:', id);
    } catch (err) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? (err as { message: string }).message
          : 'Erreur lors de la suppression';
      setError(msg);
      console.error('❌ Erreur:', msg);
    } finally {
      setIsSaving(false);
    }
  };

  // ─────────────────────────────────────────────
  // HANDLERS
  // ─────────────────────────────────────────────

  const closeModal = () => {
    setIsModalOpen(false);
    setIsEditing(false);
    setEditingId(null);
    setCreateForm(EMPTY_CREATE);
    setUpdateForm(EMPTY_UPDATE);
  };

  const handleAddClick = () => {
    setCreateForm(EMPTY_CREATE);
    setIsEditing(false);
    setIsModalOpen(true);
  };

  const handleEditClick = (employe: EmployeResponseDTO) => {
    setUpdateForm({
      matricule:  employe.matricule  ?? '',
      nom:        employe.nom        ?? '',
      prenom:     employe.prenom     ?? '',
      email:      employe.email      ?? '',
      telephone:  employe.telephone  ?? '',
      profilId:   employe.profilId   ?? 4,   // 4 = Employé Standard par défaut
    });
    setEditingId(employe.id);
    setIsEditing(true);
    setIsModalOpen(true);
  };

  const handleCreateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCreateForm(prev => ({ ...prev, [name]: name === 'profilId' ? Number(value) : value }));
  };

  const handleUpdateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setUpdateForm(prev => ({ ...prev, [name]: name === 'profilId' ? Number(value) : value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing && editingId !== null) {
      await updateEmploye(editingId, updateForm);
    } else {
      await createEmploye(createForm);
    }
  };

  // Chargement initial
  useEffect(() => {
    fetchEmployes();
  }, []);

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────

  return (
    <div className="p-4 sm:p-6 lg:p-8">

      {/* HEADER */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Employés</h1>
          <p className="text-gray-600 mt-2">Gérez les comptes et informations de vos employés</p>
        </div>
        <button
          onClick={handleAddClick}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Ajouter un employé</span>
        </button>
      </div>

      {/* MESSAGE D'ERREUR */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm font-medium text-red-800">{error}</p>
        </div>
      )}

      {/* TABLEAU */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="px-6 py-12 text-center">
            <Loader className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Chargement des employés...</p>
          </div>
        ) : employes.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <User className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">Aucun employé trouvé</p>
            <button
              onClick={handleAddClick}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Créer le premier employé</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Matricule
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Nom complet
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Téléphone
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {employes.map(employe => (
                  <tr key={employe.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {employe.matricule}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                          <span className="text-xs font-bold text-blue-600">
                            {employe.prenom.charAt(0).toUpperCase()}{employe.nom.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-gray-900">
                          {employe.prenom} {employe.nom}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {employe.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {employe.telephone}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <button
                        onClick={() => handleEditClick(employe)}
                        disabled={isSaving}
                        className="inline-flex items-center p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteEmploye(employe.id)}
                        disabled={isSaving}
                        className="inline-flex items-center p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODALE */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">

            {/* En-tête */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                {isEditing ? 'Modifier un employé' : 'Ajouter un employé'}
              </h2>
              <button
                onClick={closeModal}
                disabled={isSaving}
                className="text-gray-500 hover:text-gray-700 disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            {/* Formulaire */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">

              {/* Ligne 1 : Matricule + Profil */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Matricule *
                  </label>
                  <input
                    type="text"
                    name="matricule"
                    value={isEditing ? updateForm.matricule : createForm.matricule}
                    onChange={isEditing ? handleUpdateChange : handleCreateChange}
                    required
                    placeholder="Ex: EMP001"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Profil *
                  </label>
                  <select
                    name="profilId"
                    value={isEditing ? updateForm.profilId : createForm.profilId}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (isEditing) {
                        setUpdateForm(prev => ({ ...prev, profilId: val }));
                      } else {
                        setCreateForm(prev => ({ ...prev, profilId: val }));
                      }
                    }}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value={1}>Administrateur Système</option>
                    <option value={2}>Secrétaire de Direction</option>
                    <option value={3}>Directeur Général</option>
                    <option value={4}>Chef de Projet Senior</option>
                    <option value={5}>Comptable et Financier</option>
                    <option value={6}>Employé</option>
                  </select>
                </div>
              </div>

              {/* Ligne 2 : Prénom + Nom */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    name="prenom"
                    value={isEditing ? updateForm.prenom : createForm.prenom}
                    onChange={isEditing ? handleUpdateChange : handleCreateChange}
                    required
                    placeholder="Ex: Jean"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Nom *
                  </label>
                  <input
                    type="text"
                    name="nom"
                    value={isEditing ? updateForm.nom : createForm.nom}
                    onChange={isEditing ? handleUpdateChange : handleCreateChange}
                    required
                    placeholder="Ex: Dupont"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Ligne 3 : Email + Téléphone */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={isEditing ? updateForm.email : createForm.email}
                    onChange={isEditing ? handleUpdateChange : handleCreateChange}
                    required
                    placeholder="jean.dupont@example.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    name="telephone"
                    value={isEditing ? updateForm.telephone : createForm.telephone}
                    onChange={isEditing ? handleUpdateChange : handleCreateChange}
                    placeholder="06 12 34 56 78"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Champs création uniquement : Login + Mot de passe */}
              {!isEditing && (
                <>
                  <hr className="border-gray-200" />
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Informations de connexion
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        Login *
                      </label>
                      <input
                        type="text"
                        name="login"
                        value={createForm.login}
                        onChange={handleCreateChange}
                        required
                        placeholder="Ex: jean.dupont"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        Mot de passe *
                      </label>
                      <input
                        type="password"
                        name="password"
                        value={createForm.password}
                        onChange={handleCreateChange}
                        required
                        placeholder="••••••••"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Boutons */}
              <div className="flex space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 font-medium"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
                >
                  {isSaving ? 'Sauvegarde...' : isEditing ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </div>
  );
};

export default Employees;
