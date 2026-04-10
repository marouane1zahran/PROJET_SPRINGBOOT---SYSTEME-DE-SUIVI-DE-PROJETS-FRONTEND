import React, { useState, useEffect, useCallback } from 'react';
import { X, UploadCloud, Download, Trash2, AlertCircle, Loader, FileText } from 'lucide-react';
import axiosInstance from '../api/axios';

// ─────────────────────────────────────────────
// INTERFACES
// ─────────────────────────────────────────────

interface Phase {
  id: number;
  code: string;
  libelle: string;
}

interface LivrableResponseDTO {
  id: number;
  code: string;
  libelle: string;
  description?: string;
  cheminFichier: string; // ou fileName, on l'appelle cheminFichier génériquement
}

interface LivrableModalProps {
  phase: Phase;
  onClose: () => void;
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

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

const LivrableModal: React.FC<LivrableModalProps> = ({ phase, onClose }) => {
  // UI States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data
  const [livrables, setLivrables] = useState<LivrableResponseDTO[]>([]);

  // Form State
  const [code, setCode] = useState('');
  const [libelle, setLibelle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);

  // ─────────────────────────────────────────────
  // APPELS API
  // ─────────────────────────────────────────────

  const fetchLivrables = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axiosInstance.get<LivrableResponseDTO[]>(`/phases/${phase.id}/livrables`);
      setLivrables(res.data);
    } catch (err) {
      setError(extractError(err, 'Erreur lors du chargement des livrables.'));
    } finally {
      setLoading(false);
    }
  }, [phase.id]);

  useEffect(() => {
    fetchLivrables();
  }, [fetchLivrables]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Veuillez sélectionner un fichier.');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      // Création du FormData pour multipart/form-data
      const formData = new FormData();
      formData.append('code', code);
      formData.append('libelle', libelle);
      formData.append('description', description);
      formData.append('fichier', file);

      await axiosInstance.post(`/phases/${phase.id}/livrables`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Rafraîchir la liste et réinitialiser le formulaire
      await fetchLivrables();
      setCode('');
      setLibelle('');
      setDescription('');
      setFile(null);
      // Réinitialiser le champ file input visuellement
      const fileInput = document.getElementById('file-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

    } catch (err) {
      setError(extractError(err, 'Erreur lors de l\'upload du livrable.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (livrableId: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) return;
    try {
      setSaving(true);
      await axiosInstance.delete(`/livrables/${livrableId}`);
      await fetchLivrables();
    } catch (err) {
      setError(extractError(err, 'Erreur lors de la suppression du livrable.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (livrable: LivrableResponseDTO) => {
    try {
      setSaving(true);
      const response = await axiosInstance.get(`/livrables/${livrable.id}/download`, {
        responseType: 'blob', // Important pour recevoir un fichier
      });

      // 1. On sécurise l'extraction de l'extension (ex: 'xxxx.pdf' -> '.pdf')
      const cheminBase = livrable.cheminFichier || '';
      const extension = cheminBase.includes('.') ? cheminBase.substring(cheminBase.lastIndexOf('.')) : '.pdf'; // Fallback de sécurité

      // 2. On crée un nom de fichier propre sans espaces
      const cleanLibelle = livrable.libelle.replace(/\s+/g, '_');
      const finalFileName = `${livrable.code}_${cleanLibelle}${extension}`;

      // 3. Création et exécution du faux lien
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', finalFileName);
      document.body.appendChild(link);
      link.click();

      // 4. Nettoyage de la mémoire
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractError(err, 'Erreur lors du téléchargement du fichier.'));
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70] p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-4xl w-full max-h-[90vh] flex flex-col">

        {/* EN-TÊTE */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Gérer les Livrables</h2>
              <p className="text-sm text-gray-500">
                Phase : <span className="font-medium text-blue-700">{phase.code}</span> — {phase.libelle}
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

          {/* SECTION HAUT : UPLOAD */}
          <div className="bg-blue-50/50 border border-blue-200 rounded-lg p-5">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-4">
              Ajouter un document
            </h3>
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Code *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                    placeholder="Ex: DOC-001"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Libellé *</label>
                  <input
                    type="text"
                    value={libelle}
                    onChange={(e) => setLibelle(e.target.value)}
                    required
                    placeholder="Cahier des charges"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Notes sur le document..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="flex-1 w-full">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Fichier *</label>
                  <input
                    id="file-upload"
                    type="file"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        setFile(e.target.files[0]);
                      } else {
                        setFile(null);
                      }
                    }}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving || !file}
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50 h-[38px]"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Uploader le livrable</span>
                </button>
              </div>
            </form>
          </div>

          {/* SECTION BAS : LISTE DES LIVRABLES */}
          <div>
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-4">
              Documents rattachés
            </h3>

            {loading ? (
              <div className="py-8 text-center">
                <Loader className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
                <p className="text-sm text-gray-500">Chargement des livrables...</p>
              </div>
            ) : livrables.length === 0 ? (
              <div className="bg-white border text-center border-dashed border-gray-300 rounded-lg py-8">
                <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Aucun document n'est rattaché à cette phase.</p>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Code
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Document
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Fichier
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {livrables.map(doc => (
                      <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {doc.code}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{doc.libelle}</div>
                          {doc.description && (
                            <div className="text-xs text-gray-500 mt-1">{doc.description}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600 max-w-xs truncate" title={doc.cheminFichier}>
                          {doc.cheminFichier || "—"}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => handleDownload(doc)}
                              disabled={saving}
                              className="p-1.5 text-green-600 hover:bg-green-100 rounded-lg transition-colors disabled:opacity-50"
                              title="Télécharger"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(doc.id)}
                              disabled={saving}
                              className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                              title="Supprimer"
                            >
                              <Trash2 className="w-4 h-4" />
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
    </div>
  );
};

export default LivrableModal;
