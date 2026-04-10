import React, { useState, useEffect, useCallback } from 'react';
import { X, Users, AlertCircle, Plus, Trash2, Loader } from 'lucide-react';
import axiosInstance from '../api/axios';

// ─────────────────────────────────────────────
// INTERFACES
// ─────────────────────────────────────────────

interface Phase {
  id: number;
  code: string;
  libelle: string;
  dateDebut: string;
  dateFin: string;
}

interface EmployeResponseDTO {
  id: number;
  nom: string;
  prenom: string;
}

interface LigneEmployePhaseResponseDTO {
  id: number; // ID de l'affectation elle-même
  employeId: number;
  nomEmploye: string;
  matriculeEmploye?: string;
  dateDebut: string;
  dateFin: string;
}

interface LigneEmployePhaseRequestDTO {
  employeId: number;
  dateDebut: string;
  dateFin: string;
}

interface AffectationModalProps {
  phase: Phase;
  onClose: () => void;
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

const formatDate = (d: string) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR');
};

const extractError = (err: any, fallback: string) => {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.message) {
    return err.message;
  }
  return fallback;
};

// ─────────────────────────────────────────────
// COMPOSANT
// ─────────────────────────────────────────────

const AffectationModal: React.FC<AffectationModalProps> = ({ phase, onClose }) => {
  // UI
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Données
  const [employes, setEmployes] = useState<EmployeResponseDTO[]>([]);
  const [affectations, setAffectations] = useState<LigneEmployePhaseResponseDTO[]>([]);

  // Formulaire d'ajout
  const [formData, setFormData] = useState<LigneEmployePhaseRequestDTO>({
    employeId: 0,
    dateDebut: phase.dateDebut ?? '',
    dateFin: phase.dateFin ?? '',
  });

  // ─────────────────────────────────────────────
  // APPELS API
  // ─────────────────────────────────────────────

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [employesRes, affectationsRes] = await Promise.all([
        axiosInstance.get<EmployeResponseDTO[]>('/employes'),
        axiosInstance.get<LigneEmployePhaseResponseDTO[]>(`/phases/${phase.id}/affectations`),
      ]);
      setEmployes(employesRes.data);
      setAffectations(affectationsRes.data);
    } catch (err) {
      setError(extractError(err, 'Erreur lors du chargement des données.'));
    } finally {
      setLoading(false);
    }
  }, [phase.id]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const refreshAffectations = async () => {
    try {
      const res = await axiosInstance.get<LigneEmployePhaseResponseDTO[]>(`/phases/${phase.id}/affectations`);
      setAffectations(res.data);
    } catch (err) {
      setError(extractError(err, 'Erreur lors du rafraîchissement des affectations.'));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.employeId === 0) {
      setError('Veuillez sélectionner un employé.');
      return;
    }

    // Validation des dates
    if (formData.dateDebut && formData.dateFin && formData.dateDebut > formData.dateFin) {
      setError('La date de début ne peut pas être postérieure à la date de fin.');
      return;
    }
    if (phase.dateDebut && formData.dateDebut && formData.dateDebut < phase.dateDebut) {
      setError(`La date de début ne peut pas être antérieure au ${formatDate(phase.dateDebut)}.`);
      return;
    }
    if (phase.dateFin && formData.dateFin && formData.dateFin > phase.dateFin) {
      setError(`La date de fin ne peut pas dépasser le ${formatDate(phase.dateFin)}.`);
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const payload: LigneEmployePhaseRequestDTO = {
        employeId: Number(formData.employeId),
        dateDebut: formData.dateDebut,
        dateFin: formData.dateFin,
      };
      await axiosInstance.post(`/phases/${phase.id}/affectations`, payload);
      await refreshAffectations();
      // Réinitialiser le form
      setFormData({
        employeId: 0,
        dateDebut: phase.dateDebut ?? '',
        dateFin: phase.dateFin ?? '',
      });
    } catch (err) {
      setError(extractError(err, 'Erreur lors de l\'affectation.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (employeId: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir retirer cet employé de la phase ?')) return;
    try {
      setSaving(true);
      await axiosInstance.delete(`/phases/${phase.id}/affectations/${employeId}`);
      await refreshAffectations();
    } catch (err) {
      setError(extractError(err, 'Erreur lors de la suppression de l\'affectation.'));
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-3xl w-full max-h-[90vh] flex flex-col">

        {/* EN-TÊTE */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Affecter des employés</h2>
              <p className="text-sm text-gray-500">
                Phase : <span className="font-medium text-purple-700">{phase.code}</span> — {phase.libelle}
                <span className="ml-2 text-xs text-gray-400">
                  (Du {formatDate(phase.dateDebut)} au {formatDate(phase.dateFin)})
                </span>
              </p>
            </div>
          </div>
          <button onClick={onClose} disabled={saving} className="text-gray-500 hover:text-gray-700 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CONTENU */}
        <div className="overflow-y-auto flex-1 p-6 space-y-6">

          {/* MESSAGE D'ERREUR */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="flex-1 text-sm font-medium text-red-800">{error}</p>
              <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* SECTION HAUT : FORMULAIRE D'AJOUT */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-5">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-4">
              Nouvelle affectation
            </h3>
            <form onSubmit={handleCreate} className="flex flex-col sm:flex-row items-end gap-4">
              <div className="flex-1 w-full">
                <label className="block text-xs font-medium text-gray-700 mb-1">Employé *</label>
                <select
                  name="employeId"
                  value={formData.employeId}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                >
                  <option value={0} disabled>-- Sélectionner --</option>
                  {employes.map(e => (
                    <option key={e.id} value={e.id}>{e.nom} {e.prenom}</option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:w-auto">
                <label className="block text-xs font-medium text-gray-700 mb-1">Date début *</label>
                <input
                  type="date"
                  name="dateDebut"
                  value={formData.dateDebut}
                  onChange={handleChange}
                  required
                  min={phase.dateDebut}
                  max={phase.dateFin}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="w-full sm:w-auto">
                <label className="block text-xs font-medium text-gray-700 mb-1">Date fin *</label>
                <input
                  type="date"
                  name="dateFin"
                  value={formData.dateFin}
                  onChange={handleChange}
                  required
                  min={phase.dateDebut}
                  max={phase.dateFin}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <button
                type="submit"
                disabled={saving || formData.employeId === 0}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50 h-[38px]"
              >
                <Plus className="w-4 h-4" />
                <span>Affecter</span>
              </button>
            </form>
          </div>

          {/* SECTION BAS : ÉQUIPE ACTUELLE */}
          <div>
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-4">
              Équipe actuelle
            </h3>

            {loading ? (
              <div className="py-8 text-center">
                <Loader className="w-6 h-6 text-purple-600 animate-spin mx-auto mb-2" />
                <p className="text-sm text-gray-500">Chargement des affectations...</p>
              </div>
            ) : affectations.length === 0 ? (
              <div className="bg-white border text-center border-dashed border-gray-300 rounded-lg py-8">
                <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Aucun employé n'est affecté à cette phase.</p>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Employé
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Période
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {affectations.map(a => (
                      <tr key={a.employeId} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{a.nomEmploye}</div>
                          {a.matriculeEmploye && (
                            <div className="text-xs text-gray-500">{a.matriculeEmploye}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          Du {formatDate(a.dateDebut)} au {formatDate(a.dateFin)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleDelete(a.employeId)}
                            disabled={saving}
                            className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                            title="Retirer l'employé"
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

        </div>
      </div>
    </div>
  );
};

export default AffectationModal;
