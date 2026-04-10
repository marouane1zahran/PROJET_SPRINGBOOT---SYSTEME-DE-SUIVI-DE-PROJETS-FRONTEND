import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Pencil, Trash2, AlertCircle, Loader,
  FolderOpen, Layers, X, CheckCircle, XCircle, Users, FileText,
} from 'lucide-react';
import axiosInstance from '../api/axios';
import AffectationModal from '../components/AffectationModal';
import LivrableModal from '../components/LivrableModal';
import DocumentModal from '../components/DocumentModal';

// ─────────────────────────────────────────────
// INTERFACES
// ─────────────────────────────────────────────

interface OrganismeResponseDTO {
  id: number;
  nom: string;
}

interface EmployeResponseDTO {
  id: number;
  nom: string;
  prenom: string;
}

interface ProjetResponseDTO {
  id: number;
  code: string;
  nom: string;
  description: string;
  dateDebut: string;
  dateFin: string;
  montant: number;
  nomOrganisme: string;
  nomChefProjet: string;
  organismeId?: number;
  chefProjetId?: number;
}

interface ProjetRequestDTO {
  code: string;
  nom: string;
  description: string;
  dateDebut: string;
  dateFin: string;
  montant: number;
  organismeId: number;
  chefProjetId: number;
}

interface Phase {
  id: number;
  code: string;
  libelle: string;
  description?: string;
  dateDebut: string;
  dateFin: string;
  montant: number;
  etatRealisation: boolean;
  etatFacturation: boolean;
  etatPaiement: boolean;
}

interface PhaseRequestDTO {
  code: string;
  libelle: string;
  description: string;
  dateDebut: string;
  dateFin: string;
  montant: number;
}

// ─────────────────────────────────────────────
// VALEURS PAR DÉFAUT
// ─────────────────────────────────────────────

const EMPTY_PROJET: ProjetRequestDTO = {
  code: '', nom: '', description: '', dateDebut: '', dateFin: '',
  montant: 0, organismeId: 0, chefProjetId: 0,
};

const EMPTY_PHASE: PhaseRequestDTO = {
  code: '', libelle: '', description: '', dateDebut: '', dateFin: '', montant: 0,
};

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

const formatMontant = (n: number) =>
  new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(n ?? 0);

const formatDate = (d: string) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR');
};

const extractError = (err: unknown, fallback: string) =>
  err && typeof err === 'object' && 'message' in err
    ? (err as { message: string }).message
    : fallback;

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────

const Projects: React.FC = () => {

  // ── Données ──────────────────────────────────
  const [projets, setProjets] = useState<ProjetResponseDTO[]>([]);
  const [organismes, setOrganismes] = useState<OrganismeResponseDTO[]>([]);
  const [employes, setEmployes] = useState<EmployeResponseDTO[]>([]);

  // ── UI global ────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // ── Modale Projet ─────────────────────────────
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<ProjetRequestDTO>(EMPTY_PROJET);

  // ── Modale Phases ─────────────────────────────
  const [isPhasesModalOpen, setIsPhasesModalOpen] = useState(false);
  const [selectedProjet, setSelectedProjet] = useState<ProjetResponseDTO | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [phasesLoading, setPhasesLoading] = useState(false);
  const [phasesError, setPhasesError] = useState<string | null>(null);
  const [phasesSaving, setPhasesSaving] = useState(false);

  // ── Formulaire Phase (intégré dans la modale phases) ──
  const [isPhaseFormOpen, setIsPhaseFormOpen] = useState(false);
  const [isEditingPhase, setIsEditingPhase] = useState(false);
  const [editingPhaseId, setEditingPhaseId] = useState<number | null>(null);
  const [phaseForm, setPhaseForm] = useState<PhaseRequestDTO>(EMPTY_PHASE);
  const [phaseFormError, setPhaseFormError] = useState<string | null>(null);

  // ── Modale Affectation ────────────────────────
  const [affectationPhase, setAffectationPhase] = useState<Phase | null>(null);

  // ── Modale Livrables ────────────────────────
  const [isLivrableModalOpen, setIsLivrableModalOpen] = useState(false);
  const [selectedPhaseForLivrables, setSelectedPhaseForLivrables] = useState<Phase | null>(null);

  // ── Modale Documents (Projet) ─────────────────
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false);
  const [selectedProjetForDocuments, setSelectedProjetForDocuments] = useState<ProjetResponseDTO | null>(null);

  // ─────────────────────────────────────────────
  // API — PROJETS
  // ─────────────────────────────────────────────

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [projetsRes, organismesRes, employesRes] = await Promise.all([
        axiosInstance.get<ProjetResponseDTO[]>('/projets'),
        axiosInstance.get<OrganismeResponseDTO[]>('/organismes'),
        axiosInstance.get<EmployeResponseDTO[]>('/employes'),
      ]);
      setProjets(projetsRes.data);
      setOrganismes(organismesRes.data);
      setEmployes(employesRes.data);
    } catch (err) {
      setError(extractError(err, 'Erreur lors du chargement des données'));
    } finally {
      setLoading(false);
    }
  }, []);

  const buildProjetPayload = (data: ProjetRequestDTO): ProjetRequestDTO => ({
    code: data.code,
    nom: data.nom,
    description: data.description || '',
    dateDebut: data.dateDebut,
    dateFin: data.dateFin,
    montant: parseFloat(data.montant.toString()) || 0,
    organismeId: Number(data.organismeId),
    chefProjetId: Number(data.chefProjetId),
  });

  const createProjet = async (data: ProjetRequestDTO) => {
    try {
      setIsSaving(true);
      const res = await axiosInstance.post<ProjetResponseDTO>('/projets', buildProjetPayload(data));
      setProjets(prev => [...prev, res.data]);
      closeProjetModal();
    } catch (err) {
      setError(extractError(err, 'Erreur lors de la création du projet'));
    } finally {
      setIsSaving(false);
    }
  };

  const updateProjet = async (id: number, data: ProjetRequestDTO) => {
    try {
      setIsSaving(true);
      const res = await axiosInstance.put<ProjetResponseDTO>(`/projets/${id}`, buildProjetPayload(data));
      setProjets(prev => prev.map(p => (p.id === id ? res.data : p)));
      closeProjetModal();
    } catch (err) {
      setError(extractError(err, 'Erreur lors de la modification du projet'));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteProjet = async (id: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce projet ?')) return;
    try {
      setIsSaving(true);
      await axiosInstance.delete(`/projets/${id}`);
      setProjets(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      setError(extractError(err, 'Erreur lors de la suppression'));
    } finally {
      setIsSaving(false);
    }
  };

  // ─────────────────────────────────────────────
  // API — PHASES
  // ─────────────────────────────────────────────

  const fetchPhases = async (projet: ProjetResponseDTO) => {
    setSelectedProjet(projet);
    setPhases([]);
    setPhasesError(null);
    setPhasesLoading(true);
    setIsPhaseFormOpen(false);
    setIsPhasesModalOpen(true);
    try {
      const res = await axiosInstance.get<Phase[]>(`/projets/${projet.id}/phases`);
      setPhases(res.data);
    } catch (err) {
      setPhasesError(extractError(err, 'Erreur lors du chargement des phases'));
    } finally {
      setPhasesLoading(false);
    }
  };

  const refreshPhases = async (projetId: number) => {
    try {
      const res = await axiosInstance.get<Phase[]>(`/projets/${projetId}/phases`);
      setPhases(res.data);
    } catch (err) {
      setPhasesError(extractError(err, 'Erreur lors du rafraîchissement des phases'));
    }
  };

  const buildPhasePayload = (data: PhaseRequestDTO): PhaseRequestDTO => ({
    code: data.code,
    libelle: data.libelle,
    description: data.description || '',
    dateDebut: data.dateDebut,
    dateFin: data.dateFin,
    montant: parseFloat(data.montant.toString()) || 0,
  });

  /** Validation des dates de phase par rapport au projet parent */
  const validatePhaseDates = (data: PhaseRequestDTO): string | null => {
    if (!selectedProjet) return null;
    const pStart = selectedProjet.dateDebut;
    const pEnd = selectedProjet.dateFin;

    if (data.dateDebut && data.dateFin && data.dateDebut > data.dateFin) {
      return 'La date de début de la phase ne peut pas être postérieure à sa date de fin.';
    }
    if (pStart && data.dateDebut && data.dateDebut < pStart) {
      return `La date de début doit être au plus tôt le ${formatDate(pStart)} (début du projet).`;
    }
    if (pEnd && data.dateFin && data.dateFin > pEnd) {
      return `La date de fin doit être au plus tard le ${formatDate(pEnd)} (fin du projet).`;
    }
    return null;
  };

  const createPhase = async (data: PhaseRequestDTO) => {
    if (!selectedProjet) return;
    const err = validatePhaseDates(data);
    if (err) { setPhaseFormError(err); return; }
    try {
      setPhasesSaving(true);
      setPhaseFormError(null);
      await axiosInstance.post(`/projets/${selectedProjet.id}/phases`, buildPhasePayload(data));
      await refreshPhases(selectedProjet.id);
      closePhaseForm();
    } catch (err) {
      setPhaseFormError(extractError(err, 'Erreur lors de la création de la phase'));
    } finally {
      setPhasesSaving(false);
    }
  };

  const updatePhase = async (id: number, data: PhaseRequestDTO) => {
    if (!selectedProjet) return;
    const err = validatePhaseDates(data);
    if (err) { setPhaseFormError(err); return; }
    try {
      setPhasesSaving(true);
      setPhaseFormError(null);
      await axiosInstance.put(`/phases/${id}`, buildPhasePayload(data));
      await refreshPhases(selectedProjet.id);
      closePhaseForm();
    } catch (err) {
      setPhaseFormError(extractError(err, 'Erreur lors de la modification de la phase'));
    } finally {
      setPhasesSaving(false);
    }
  };

  const deletePhase = async (phaseId: number) => {
    if (!selectedProjet) return;
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette phase ?')) return;
    try {
      setPhasesSaving(true);
      await axiosInstance.delete(`/phases/${phaseId}`);
      await refreshPhases(selectedProjet.id);
    } catch (err) {
      setPhasesError(extractError(err, 'Erreur lors de la suppression de la phase'));
    } finally {
      setPhasesSaving(false);
    }
  };

  const handleMarquerTerminee = async (phase: Phase) => {
    if (!selectedProjet) return;
    if (!window.confirm(`Voulez-vous vraiment marquer la phase "${phase.libelle || phase.code}" comme terminée ? Elle deviendra facturable.`)) return;
    try {
      setPhasesSaving(true);
      // Nouvel endpoint dédié sans modifier tout le payload
      await axiosInstance.put(`/phases/${phase.id}/terminer`);
      await refreshPhases(selectedProjet.id);
    } catch (err) {
      setPhasesError(extractError(err, 'Erreur lors de la mise à jour de la phase'));
      console.error("Erreur lors de la validation :", err);
    } finally {
      setPhasesSaving(false);
    }
  };

  // ─────────────────────────────────────────────
  // HANDLERS — PROJET
  // ─────────────────────────────────────────────

  const closeProjetModal = () => {
    setIsModalOpen(false);
    setIsEditing(false);
    setEditingId(null);
    setFormData(EMPTY_PROJET);
  };

  const handleAddProjetClick = () => {
    setFormData(EMPTY_PROJET);
    setIsEditing(false);
    setIsModalOpen(true);
  };

  const handleEditProjetClick = (projet: ProjetResponseDTO) => {
    setFormData({
      code:         projet.code        ?? '',
      nom:          projet.nom         ?? '',
      description:  projet.description ?? '',
      dateDebut:    projet.dateDebut   ?? '',
      dateFin:      projet.dateFin     ?? '',
      montant:      projet.montant     ?? 0,
      organismeId:  projet.organismeId  ?? (organismes[0]?.id ?? 0),
      chefProjetId: projet.chefProjetId ?? (employes[0]?.id  ?? 0),
    });
    setEditingId(projet.id);
    setIsEditing(true);
    setIsModalOpen(true);
  };

  const handleProjetChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    const numFields = ['montant', 'organismeId', 'chefProjetId'];
    setFormData(prev => ({
      ...prev,
      [name]: numFields.includes(name) ? Number(value) : value,
    }));
  };

  const handleProjetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.dateDebut && formData.dateFin && formData.dateDebut > formData.dateFin) {
      setError('La date de début du projet ne peut pas être postérieure à la date de fin.');
      return;
    }
    if (isEditing && editingId !== null) {
      await updateProjet(editingId, formData);
    } else {
      await createProjet(formData);
    }
  };

  // ─────────────────────────────────────────────
  // HANDLERS — PHASE
  // ─────────────────────────────────────────────

  const closePhasesModal = () => {
    setIsPhasesModalOpen(false);
    setSelectedProjet(null);
    setPhases([]);
    setPhasesError(null);
    closePhaseForm();
  };

  const closePhaseForm = () => {
    setIsPhaseFormOpen(false);
    setIsEditingPhase(false);
    setEditingPhaseId(null);
    setPhaseForm(EMPTY_PHASE);
    setPhaseFormError(null);
  };

  const handleAddPhaseClick = () => {
    setPhaseForm(EMPTY_PHASE);
    setIsEditingPhase(false);
    setIsPhaseFormOpen(true);
  };

  const handleEditPhaseClick = (phase: Phase) => {
    setPhaseForm({
      code:        phase.code        ?? '',
      libelle:     phase.libelle     ?? '',
      description: phase.description ?? '',
      dateDebut:   phase.dateDebut   ?? '',
      dateFin:     phase.dateFin     ?? '',
      montant:     phase.montant     ?? 0,
    });
    setEditingPhaseId(phase.id);
    setIsEditingPhase(true);
    setIsPhaseFormOpen(true);
  };

  const handlePhaseChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setPhaseForm(prev => ({
      ...prev,
      [name]: name === 'montant' ? Number(value) : value,
    }));
  };

  const handlePhaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditingPhase && editingPhaseId !== null) {
      await updatePhase(editingPhaseId, phaseForm);
    } else {
      await createPhase(phaseForm);
    }
  };

  // ─────────────────────────────────────────────
  // MONTAGE
  // ─────────────────────────────────────────────

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────

  return (
    <div className="p-4 sm:p-6 lg:p-8">

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Projets</h1>
          <p className="text-gray-600 mt-2">Créez, suivez et pilotez vos projets</p>
        </div>
        <button
          onClick={handleAddProjetClick}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Nouveau projet</span>
        </button>
      </div>

      {/* ── ERREUR GLOBALE ── */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="flex-1 text-sm font-medium text-red-800">{error}</p>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── TABLEAU PROJETS ── */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="px-6 py-12 text-center">
            <Loader className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Chargement des projets...</p>
          </div>
        ) : projets.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FolderOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">Aucun projet trouvé</p>
            <button
              onClick={handleAddProjetClick}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" /><span>Créer le premier projet</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Code', 'Nom', 'Organisme', 'Chef de Projet', 'Période', 'Montant', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {projets.map(projet => (
                  <tr key={projet.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {projet.code}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{projet.nom}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{projet.nomOrganisme ?? '—'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{projet.nomChefProjet ?? '—'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      <span>Du {formatDate(projet.dateDebut)}</span><br />
                      <span>au {formatDate(projet.dateFin)}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-800">
                      {formatMontant(projet.montant)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center space-x-1">
                        <button onClick={() => handleEditProjetClick(projet)} disabled={isSaving}
                          className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50" title="Modifier">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteProjet(projet.id)} disabled={isSaving}
                          className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50" title="Supprimer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedProjetForDocuments(projet);
                            setIsDocumentModalOpen(true);
                          }}
                          disabled={isSaving}
                          className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50"
                          title="Gérer les documents du projet"
                        >
                          <FolderOpen className="w-4 h-4" />
                        </button>
                        <button onClick={() => fetchPhases(projet)} disabled={isSaving}
                          className="p-2 text-green-600 hover:bg-green-100 rounded-lg transition-colors disabled:opacity-50" title="Gérer les phases">
                          <Layers className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════
          MODALE PROJET (Création / Modification)
      ══════════════════════════════════════════════ */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                {isEditing ? 'Modifier le projet' : 'Nouveau projet'}
              </h2>
              <button onClick={closeProjetModal} disabled={isSaving} className="text-gray-500 hover:text-gray-700 disabled:opacity-50">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleProjetSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Code *</label>
                  <input type="text" name="code" value={formData.code} onChange={handleProjetChange} required
                    placeholder="Ex: PRJ-2024-001"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Nom *</label>
                  <input type="text" name="nom" value={formData.nom} onChange={handleProjetChange} required
                    placeholder="Nom du projet"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Description</label>
                <textarea name="description" value={formData.description} onChange={handleProjetChange} rows={3}
                  placeholder="Description du projet..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Date début *</label>
                  <input type="date" name="dateDebut" value={formData.dateDebut} onChange={handleProjetChange} required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Date fin *</label>
                  <input type="date" name="dateFin" value={formData.dateFin} onChange={handleProjetChange} required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Montant (MAD) *</label>
                  <input type="number" name="montant" value={formData.montant} onChange={handleProjetChange} required min={0} step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Organisme (Client) *</label>
                  <select name="organismeId" value={formData.organismeId} onChange={handleProjetChange} required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                    <option value={0} disabled>-- Sélectionner un client --</option>
                    {organismes.map(o => <option key={o.id} value={o.id}>{o.nom}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Chef de Projet *</label>
                <select name="chefProjetId" value={formData.chefProjetId} onChange={handleProjetChange} required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value={0} disabled>-- Sélectionner un chef de projet --</option>
                  {employes.map(e => <option key={e.id} value={e.id}>{e.prenom ?? ''} {e.nom ?? ''}</option>)}
                </select>
              </div>

              <div className="flex space-x-3 pt-4 border-t border-gray-200">
                <button type="button" onClick={closeProjetModal} disabled={isSaving}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 font-medium">
                  Annuler
                </button>
                <button type="submit" disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium">
                  {isSaving ? 'Sauvegarde...' : isEditing ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          MODALE PHASES — CRUD complet
      ══════════════════════════════════════════════ */}
      {isPhasesModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-5xl w-full max-h-[90vh] flex flex-col">

            {/* En-tête modale phases */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center space-x-3">
                <Layers className="w-5 h-5 text-green-600" />
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Phases du projet</h2>
                  {selectedProjet && (
                    <p className="text-sm text-gray-500">
                      <span className="font-medium text-blue-700">{selectedProjet.code}</span> — {selectedProjet.nom}
                      <span className="ml-2 text-xs text-gray-400">
                        (Du {formatDate(selectedProjet.dateDebut)} au {formatDate(selectedProjet.dateFin)})
                      </span>
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {!isPhaseFormOpen && (
                  <button
                    onClick={handleAddPhaseClick}
                    disabled={phasesSaving}
                    className="inline-flex items-center space-x-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" /><span>Ajouter une phase</span>
                  </button>
                )}
                <button onClick={closePhasesModal} className="text-gray-500 hover:text-gray-700 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto flex-1 p-6 space-y-6">

              {/* ── FORMULAIRE PHASE (inline) ── */}
              {isPhaseFormOpen && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wide">
                      {isEditingPhase ? 'Modifier la phase' : 'Nouvelle phase'}
                    </h3>
                    <button onClick={closePhaseForm} className="text-blue-400 hover:text-blue-600">
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Erreur formulaire phase */}
                  {phaseFormError && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2">
                      <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-red-800">{phaseFormError}</p>
                    </div>
                  )}

                  <form onSubmit={handlePhaseSubmit} className="space-y-3">
                    {/* Ligne 1 : Code + Libellé */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Code *</label>
                        <input type="text" name="code" value={phaseForm.code} onChange={handlePhaseChange} required
                          placeholder="Ex: PH-001"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Libellé *</label>
                        <input type="text" name="libelle" value={phaseForm.libelle} onChange={handlePhaseChange} required
                          placeholder="Nom de la phase"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                    </div>

                    {/* Description */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                      <textarea name="description" value={phaseForm.description} onChange={handlePhaseChange} rows={2}
                        placeholder="Description de la phase..."
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                    </div>

                    {/* Ligne 2 : Dates + Montant */}
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Date début * {selectedProjet && <span className="text-gray-400">(min: {formatDate(selectedProjet.dateDebut)})</span>}
                        </label>
                        <input type="date" name="dateDebut" value={phaseForm.dateDebut} onChange={handlePhaseChange} required
                          min={selectedProjet?.dateDebut ?? ''}
                          max={selectedProjet?.dateFin ?? ''}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Date fin * {selectedProjet && <span className="text-gray-400">(max: {formatDate(selectedProjet.dateFin)})</span>}
                        </label>
                        <input type="date" name="dateFin" value={phaseForm.dateFin} onChange={handlePhaseChange} required
                          min={selectedProjet?.dateDebut ?? ''}
                          max={selectedProjet?.dateFin ?? ''}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Montant (MAD) *</label>
                        <input type="number" name="montant" value={phaseForm.montant} onChange={handlePhaseChange} required min={0} step="0.01"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                    </div>

                    {/* Boutons */}
                    <div className="flex space-x-3 pt-2">
                      <button type="button" onClick={closePhaseForm} disabled={phasesSaving}
                        className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm disabled:opacity-50">
                        Annuler
                      </button>
                      <button type="submit" disabled={phasesSaving}
                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm disabled:opacity-50 font-medium">
                        {phasesSaving ? 'Sauvegarde...' : isEditingPhase ? 'Modifier' : 'Créer la phase'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ── TABLEAU DES PHASES ── */}
              {phasesLoading ? (
                <div className="py-10 text-center">
                  <Loader className="w-8 h-8 text-green-600 animate-spin mx-auto mb-3" />
                  <p className="text-gray-600">Chargement des phases...</p>
                </div>
              ) : phasesError ? (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-800">{phasesError}</p>
                </div>
              ) : phases.length === 0 ? (
                <div className="py-10 text-center">
                  <Layers className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 mb-3">Aucune phase enregistrée pour ce projet.</p>
                  {!isPhaseFormOpen && (
                    <button onClick={handleAddPhaseClick}
                      className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm">
                      <Plus className="w-4 h-4" /><span>Ajouter la première phase</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        {['Code', 'Libellé', 'Début', 'Fin', 'Montant', 'Réal.', 'Fact.', 'Paie.', 'Actions'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {phases.map(phase => (
                        <tr key={phase.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              {phase.code}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium text-gray-900">{phase.libelle}</td>
                          <td className="px-4 py-3 text-gray-600">{formatDate(phase.dateDebut)}</td>
                          <td className="px-4 py-3 text-gray-600">{formatDate(phase.dateFin)}</td>
                          <td className="px-4 py-3 font-semibold text-gray-800">{formatMontant(phase.montant)}</td>
                          <td className="px-4 py-3">
                            {phase.etatRealisation
                              ? <CheckCircle className="w-5 h-5 text-green-500" />
                              : <XCircle className="w-5 h-5 text-gray-300" />}
                          </td>
                          <td className="px-4 py-3">
                            {phase.etatFacturation
                              ? <CheckCircle className="w-5 h-5 text-green-500" />
                              : <XCircle className="w-5 h-5 text-gray-300" />}
                          </td>
                          <td className="px-4 py-3">
                            {phase.etatPaiement
                              ? <CheckCircle className="w-5 h-5 text-green-500" />
                              : <XCircle className="w-5 h-5 text-gray-300" />}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center space-x-1">
                              {/* Terminer Phase */}
                              {!phase.etatRealisation && (
                                <button
                                  onClick={() => handleMarquerTerminee(phase)}
                                  disabled={phasesSaving}
                                  className="p-1.5 text-green-600 hover:bg-green-100 rounded-lg transition-colors disabled:opacity-50"
                                  title="Marquer comme terminée"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {/* Modifier Phase */}
                              <button
                                onClick={() => handleEditPhaseClick(phase)}
                                disabled={phasesSaving}
                                className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
                                title="Modifier la phase"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {/* Supprimer Phase */}
                              <button
                                onClick={() => deletePhase(phase.id)}
                                disabled={phasesSaving}
                                className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                                title="Supprimer la phase"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              {/* Affecter employés */}
                              <button
                                onClick={() => setAffectationPhase(phase)}
                                disabled={phasesSaving}
                                className="p-1.5 text-purple-600 hover:bg-purple-100 rounded-lg transition-colors disabled:opacity-50"
                                title="Affecter des employés"
                              >
                                <Users className="w-3.5 h-3.5" />
                              </button>
                              {/* Gérer livrables */}
                              <button
                                onClick={() => {
                                  setSelectedPhaseForLivrables(phase);
                                  setIsLivrableModalOpen(true);
                                }}
                                disabled={phasesSaving}
                                className="p-1.5 text-teal-600 hover:bg-teal-100 rounded-lg transition-colors disabled:opacity-50"
                                title="Gérer les livrables"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          MODALE AFFECTATION
      ══════════════════════════════════════════════ */}
      {affectationPhase && (
        <AffectationModal
          phase={affectationPhase}
          onClose={() => setAffectationPhase(null)}
        />
      )}

      {/* ══════════════════════════════════════════════
          MODALE LIVRABLES
      ══════════════════════════════════════════════ */}
      {isLivrableModalOpen && selectedPhaseForLivrables && (
        <LivrableModal
          phase={selectedPhaseForLivrables}
          onClose={() => {
            setIsLivrableModalOpen(false);
            setSelectedPhaseForLivrables(null);
          }}
        />
      )}

      {/* ══════════════════════════════════════════════
          MODALE DOCUMENTS PROJET
      ══════════════════════════════════════════════ */}
      {isDocumentModalOpen && selectedProjetForDocuments && (
        <DocumentModal
          projet={selectedProjetForDocuments}
          onClose={() => {
            setIsDocumentModalOpen(false);
            setSelectedProjetForDocuments(null);
          }}
        />
      )}

    </div>
  );
};

export default Projects;
