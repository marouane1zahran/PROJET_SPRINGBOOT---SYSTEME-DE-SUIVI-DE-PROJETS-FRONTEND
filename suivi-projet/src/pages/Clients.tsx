import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, AlertCircle, Loader } from 'lucide-react';
import axiosInstance from '../api/axios';

/**
 * INTERFACES - Basées sur le Swagger du backend
 */
interface OrganismeResponseDTO {
  id: number;
  code: string;
  nom: string;
  adresse: string;
  telephone: string;
  nomContact: string;
  emailContact: string;
  siteWeb: string;
}

interface OrganismeRequestDTO {
  code: string;
  nom: string;
  adresse: string;
  telephone: string;
  nomContact: string;
  emailContact: string;
  siteWeb: string;
}

const Clients: React.FC = () => {
  // États
  const [organismes, setOrganismes] = useState<OrganismeResponseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // État du formulaire
  const [formData, setFormData] = useState<OrganismeRequestDTO>({
    code: '',
    nom: '',
    adresse: '',
    telephone: '',
    nomContact: '',
    emailContact: '',
    siteWeb: '',
  });

  /**
   * APPEL API - Récupérer la liste des organismes
   */
  const fetchOrganismes = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axiosInstance.get<OrganismeResponseDTO[]>('/organismes');
      setOrganismes(response.data);
      console.log('✓ Organismes chargés:', response.data);
    } catch (err) {
      const errorMessage = err && typeof err === 'object' && 'message' in err
        ? (err as { message: string }).message
        : 'Erreur lors du chargement des organismes';
      setError(errorMessage);
      console.error('❌ Erreur:', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  /**
   * APPEL API - Créer un organisme
   */
  const createOrganism = async (data: OrganismeRequestDTO) => {
    try {
      setIsSaving(true);
      const response = await axiosInstance.post<OrganismeResponseDTO>('/organismes', data);
      setOrganismes([...organismes, response.data]);
      console.log('✓ Organisme créé:', response.data);
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      const errorMessage = err && typeof err === 'object' && 'message' in err
        ? (err as { message: string }).message
        : 'Erreur lors de la création';
      setError(errorMessage);
      console.error('❌ Erreur:', errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * APPEL API - Modifier un organisme
   */
  const updateOrganism = async (id: number, data: OrganismeRequestDTO) => {
    try {
      setIsSaving(true);
      const response = await axiosInstance.put<OrganismeResponseDTO>(`/organismes/${id}`, data);
      setOrganismes(organismes.map(org => org.id === id ? response.data : org));
      console.log('✓ Organisme modifié:', response.data);
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      const errorMessage = err && typeof err === 'object' && 'message' in err
        ? (err as { message: string }).message
        : 'Erreur lors de la modification';
      setError(errorMessage);
      console.error('❌ Erreur:', errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * APPEL API - Supprimer un organisme
   */
  const deleteOrganism = async (id: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet organisme ?')) {
      return;
    }

    try {
      setIsSaving(true);
      await axiosInstance.delete(`/organismes/${id}`);
      setOrganismes(organismes.filter(org => org.id !== id));
      console.log('✓ Organisme supprimé:', id);
    } catch (err) {
      const errorMessage = err && typeof err === 'object' && 'message' in err
        ? (err as { message: string }).message
        : 'Erreur lors de la suppression';
      setError(errorMessage);
      console.error('❌ Erreur:', errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Réinitialiser le formulaire
   */
  const resetForm = () => {
    setFormData({
      code: '',
      nom: '',
      adresse: '',
      telephone: '',
      nomContact: '',
      emailContact: '',
      siteWeb: '',
    });
    setEditingId(null);
    setIsEditing(false);
  };

  /**
   * Ouvrir la modale pour créer
   */
  const handleAddClick = () => {
    resetForm();
    setIsEditing(false);
    setIsModalOpen(true);
  };

  /**
   * Ouvrir la modale pour modifier
   */
  const handleEditClick = (organisme: OrganismeResponseDTO) => {
    setFormData({
      code: organisme.code,
      nom: organisme.nom,
      adresse: organisme.adresse,
      telephone: organisme.telephone,
      nomContact: organisme.nomContact,
      emailContact: organisme.emailContact,
      siteWeb: organisme.siteWeb,
    });
    setEditingId(organisme.id);
    setIsEditing(true);
    setIsModalOpen(true);
  };

  /**
   * Soumettre le formulaire
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing && editingId !== null) {
      await updateOrganism(editingId, formData);
    } else {
      await createOrganism(formData);
    }
  };

  /**
   * Gérer le changement des inputs du formulaire
   */
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  /**
   * Fermer la modale
   */
  const handleCloseModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  // Charger les organismes au montage
  useEffect(() => {
    fetchOrganismes();
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Organismes</h1>
          <p className="text-gray-600 mt-2">Gérez tous vos clients et organismes partenaires</p>
        </div>
        <button
          onClick={handleAddClick}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Ajouter un client</span>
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
            <p className="text-gray-600">Chargement des organismes...</p>
          </div>
        ) : organismes.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-gray-600 mb-4">Aucun organisme trouvé</p>
            <button
              onClick={handleAddClick}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Créer le premier organisme</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Code
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Nom
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Contact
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
                {organismes.map(organisme => (
                  <tr key={organisme.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {organisme.code}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {organisme.nom}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {organisme.nomContact}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {organisme.telephone}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <button
                        onClick={() => handleEditClick(organisme)}
                        disabled={isSaving}
                        className="inline-flex items-center p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteOrganism(organisme.id)}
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

      {/* MODALE DE FORMULAIRE */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
            {/* En-tête de la modale */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                {isEditing ? 'Modifier un organisme' : 'Ajouter un organisme'}
              </h2>
              <button
                onClick={handleCloseModal}
                disabled={isSaving}
                className="text-gray-500 hover:text-gray-700 disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            {/* Formulaire */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Code */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Code *
                </label>
                <input
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={handleFormChange}
                  required
                  placeholder="Ex: ORG001"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Nom */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Nom *
                </label>
                <input
                  type="text"
                  name="nom"
                  value={formData.nom}
                  onChange={handleFormChange}
                  required
                  placeholder="Ex: Entreprise ABC"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Adresse */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Adresse
                </label>
                <input
                  type="text"
                  name="adresse"
                  value={formData.adresse}
                  onChange={handleFormChange}
                  placeholder="123 rue de la Paix"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Téléphone */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Téléphone
                </label>
                <input
                  type="tel"
                  name="telephone"
                  value={formData.telephone}
                  onChange={handleFormChange}
                  placeholder="01 23 45 67 89"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Nom Contact */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Nom du Contact
                </label>
                <input
                  type="text"
                  name="nomContact"
                  value={formData.nomContact}
                  onChange={handleFormChange}
                  placeholder="Jean Dupont"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Email Contact */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Email du Contact
                </label>
                <input
                  type="email"
                  name="emailContact"
                  value={formData.emailContact}
                  onChange={handleFormChange}
                  placeholder="jean@example.com"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Site Web */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Site Web
                </label>
                <input
                  type="url"
                  name="siteWeb"
                  value={formData.siteWeb}
                  onChange={handleFormChange}
                  placeholder="https://example.com"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Boutons */}
              <div className="flex space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleCloseModal}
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

export default Clients;
