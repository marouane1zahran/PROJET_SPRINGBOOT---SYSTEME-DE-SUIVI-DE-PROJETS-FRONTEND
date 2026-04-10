import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Download, AlertCircle, Loader, X, FileText, Banknote } from 'lucide-react';
import axiosInstance from '../api/axios';

// ─────────────────────────────────────────────
// INTERFACES
// ─────────────────────────────────────────────

interface FactureResponseDTO {
  id: number;
  code: string;
  dateEmission: string;
  montant?: number;
  phaseId?: number;
  libellePhase?: string;
  etatPaiement?: boolean;
  // Dépendant de ce que renvoie la DB. Le backend gère auto la date et le code.
}

interface PhaseFacturableDTO {
  id: number;
  code: string;
  libelle: string;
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
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────

const Factures: React.FC = () => {
  // UI States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data
  const [factures, setFactures] = useState<FactureResponseDTO[]>([]);
  const [phasesFacturables, setPhasesFacturables] = useState<PhaseFacturableDTO[]>([]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPhaseId, setSelectedPhaseId] = useState<number>(0);

  // ─────────────────────────────────────────────
  // APPELS API
  // ─────────────────────────────────────────────

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [facturesRes, phasesRes] = await Promise.all([
        axiosInstance.get<FactureResponseDTO[]>('/factures'),
        axiosInstance.get<PhaseFacturableDTO[]>('/factures/facturables')
      ]);
      setFactures(facturesRes.data);
      setPhasesFacturables(phasesRes.data);
    } catch (err) {
      setError(extractError(err, 'Erreur lors du chargement des données.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Handle Create Facture
  const handleCreateFacture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPhaseId === 0) {
      setError('Veuillez sélectionner une phase à facturer.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await axiosInstance.post('/factures', { phaseId: selectedPhaseId });

      // Succès : on ferme la modale et on rafraîchit
      setIsModalOpen(false);
      setSelectedPhaseId(0);
      await fetchAll(); // Met à jour le tableau ET la liste déroulante
    } catch (err) {
      setError(extractError(err, 'Erreur lors de la création de la facture.'));
    } finally {
      setSaving(false);
    }
  };

  // Handle Delete
  const handleDelete = async (id: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) return;
    try {
      setSaving(true);
      await axiosInstance.delete(`/factures/${id}`);
      await fetchAll();
    } catch (err) {
      setError(extractError(err, 'Erreur lors de la suppression de la facture.'));
    } finally {
      setSaving(false);
    }
  };

  // Handle Paiement
  const handlePayer = async (id: number) => {
    if (!window.confirm('Voulez-vous valider le paiement de cette facture ?')) return;
    try {
      setSaving(true);
      await axiosInstance.put(`/factures/${id}/payer`);
      await fetchAll();
    } catch (err) {
      setError(extractError(err, 'Erreur lors de la validation du paiement.'));
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────

  return (
    <div className="p-4 sm:p-6 lg:p-8">

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Factures</h1>
          <p className="text-gray-600 mt-2">Gérez et éditez toutes vos factures</p>
        </div>
        <button
          onClick={() => {
            setError(null);
            setIsModalOpen(true);
          }}
          disabled={loading}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50"
        >
          <FileText className="w-5 h-5" />
          <span>Créer une facture</span>
        </button>
      </div>

      {/* ── ERREUR GLOBALE ── */}
      {error && !isModalOpen && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="flex-1 text-sm font-medium text-red-800">{error}</p>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── TABLEAU PRINCIPAL ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64">
            <Loader className="w-8 h-8 text-blue-600 animate-spin mb-4" />
            <span className="text-gray-500 font-medium">Chargement des factures...</span>
          </div>
        ) : factures.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 bg-gray-50">
            <FileText className="w-12 h-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">Aucune facture</h3>
            <p className="text-gray-500 max-w-sm text-center mt-1">
              Commencez par créer une facture à partir des phases terminées ou en cours.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Code Facture
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Date d'émission
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Phase associée
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Montant
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {factures.map(facture => (
                  <tr key={facture.id} className="hover:bg-blue-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-sm font-bold bg-blue-100 text-blue-800">
                        {facture.code}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-medium">
                      {formatDate(facture.dateEmission)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {facture.libellePhase ? facture.libellePhase : (facture.phaseId ? `Phase #${facture.phaseId}` : '—')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      {facture.montant ? `${facture.montant.toLocaleString('fr-FR')} MAD` : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <div className="flex justify-end items-center space-x-2">
                        {/* Bouton Payer (si non payé) */}
                        {facture.etatPaiement !== true && (
                          <button
                            onClick={() => handlePayer(facture.id)}
                            disabled={saving}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50"
                            title="Indiquer comme payée"
                          >
                            <Banknote className="w-5 h-5" />
                          </button>
                        )}
                        <button
                          disabled={true}
                          className="p-1.5 text-gray-400 rounded-lg cursor-not-allowed"
                          title="Téléchargement bientôt disponible"
                        >
                          <Download className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(facture.id)}
                          disabled={saving}
                          className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                          title="Supprimer la facture"
                        >
                          <Trash2 className="w-5 h-5" />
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
          MODALE CRÉATION
      ══════════════════════════════════════════════ */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h2 className="text-xl font-bold text-gray-900">Générer une facture</h2>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setSelectedPhaseId(0);
                  setError(null);
                }}
                disabled={saving}
                className="text-gray-400 hover:text-gray-700 bg-white hover:bg-gray-100 rounded-full p-2 transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateFacture} className="p-6">

              {/* ERREUR MODALE */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-800 mb-2">Phase à facturer *</label>
                <select
                  value={selectedPhaseId}
                  onChange={(e) => setSelectedPhaseId(Number(e.target.value))}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value={0} disabled>-- Sélectionner une phase --</option>
                  {phasesFacturables.map(p => (
                    <option key={p.id} value={p.id}>
                      [{p.code}] {p.libelle}
                    </option>
                  ))}
                </select>
                {phasesFacturables.length === 0 && !loading && (
                  <p className="mt-2 text-xs text-orange-600 font-medium flex items-center">
                    <AlertCircle className="w-3.5 h-3.5 mr-1" />
                    Aucune phase n'est actuellement disponible ou facturable.
                  </p>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving || selectedPhaseId === 0 || phasesFacturables.length === 0}
                  className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center"
                >
                  {saving ? (
                    <>
                      <Loader className="w-4 h-4 mr-2 animate-spin" />
                      Génération...
                    </>
                  ) : 'Générer la facture'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Factures;
