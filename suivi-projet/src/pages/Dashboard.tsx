import React, { useState, useEffect, useCallback } from 'react';
import { DollarSign, Briefcase, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import axiosInstance from '../api/axios';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';

// ─────────────────────────────────────────────
// INTERFACES & TYPES
// ─────────────────────────────────────────────

interface ReportingParProjetDTO {
  projetCode?: string;
  projetNom?: string;
  nom?: string; // Fallback frequent name
  montant?: number;
  ca?: number; // Fallback frequent name
}

interface ChartDataPoint {
  name: string;
  valeur: number;
}

// ─────────────────────────────────────────────
// FORMATTERS
// ─────────────────────────────────────────────

const formatMontant = (n: number) =>
  new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n ?? 0) + ' MAD';

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────

const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);

  // States KPIs
  const [caTotal, setCaTotal] = useState<number>(0);
  const [phasesTerminees, setPhasesTerminees] = useState<number>(0);
  const [projetsActifs, setProjetsActifs] = useState<number>(0);
  const [aFacturer, setAFacturer] = useState<number>(0);

  // State Graphique
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);

  // ─────────────────────────────────────────────
  // CHARGEMENT API (Avec Fallbacks robustes)
  // ─────────────────────────────────────────────

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);

      // Pour éviter que l'écran crashe si un endpoint reporting manque, on catch() individuellement.
      const fetchSafe = async (url: string, defaultValue: any) => {
        try {
          const res = await axiosInstance.get(url);
          return res.data;
        } catch (e) {
          console.warn(`Endpoint ${url} non disponible ou erreur.`, e);
          return defaultValue;
        }
      };

      const [
        caRes,
        phasesRes,
        projetsRes,
        facturerRes,
        graphRes
      ] = await Promise.all([
        fetchSafe('/reporting/chiffre-affaire', 0),
        fetchSafe('/reporting/phases-terminees', 0),
        fetchSafe('/reporting/projets-en-cours', 0),
        fetchSafe('/reporting/a-facturer', 0),
        fetchSafe('/reporting/par-projet', [])
      ]);

      // Assignation (on extrait la value si le backend renvoie un objet brut { valeur: 15 } ou le nombre direct)
      setCaTotal(typeof caRes === 'object' ? (caRes.valeur ?? caRes.montant ?? 0) : caRes);
      setPhasesTerminees(typeof phasesRes === 'object' ? (phasesRes.valeur ?? phasesRes.count ?? phasesRes.total ?? 0) : phasesRes);
      setProjetsActifs(typeof projetsRes === 'object' ? (projetsRes.valeur ?? projetsRes.count ?? projetsRes.total ?? 0) : projetsRes);
      setAFacturer(typeof facturerRes === 'object' ? (facturerRes.valeur ?? facturerRes.count ?? facturerRes.total ?? 0) : facturerRes);

      // Traitement des données pour Recharts
      if (Array.isArray(graphRes)) {
        const formattedData: ChartDataPoint[] = graphRes.map((item: any) => ({
          name: item.projetCode || item.projetNom || item.nom || item.projet || 'Projet Inconnu',
          valeur: Number(item.montant || item.ca || item.chiffreAffaire || item.valeur || 0)
        }));
        setChartData(formattedData);
      } else if (typeof graphRes === 'object' && graphRes !== null) {
        // Si l'API renvoie une Map/Dictionnaire ex: { "Projet A": 1500, "Projet B": 2000 }
        const formattedData: ChartDataPoint[] = Object.keys(graphRes).map(key => ({
          name: key,
          valeur: Number(graphRes[key])
        }));
        setChartData(formattedData);
      }

    } catch (error) {
      console.error("Erreur générale lors du chargement du dashboard :", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 flex items-center justify-center min-h-[70vh]">
        <div className="flex flex-col items-center">
          <Loader className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
          <p className="text-gray-500 font-medium">Chargement de votre tableau de bord...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      
      {/* ── HEADER ── */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Tableau de Bord</h1>
        <p className="text-gray-600 mt-2">Vue d'ensemble et suivi des performances financières</p>
      </div>

      {/* ── KPI SECTION ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        
        {/* KPI 1: Chiffre d'Affaires */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start">
          <div className="p-3 bg-blue-100/50 rounded-lg text-blue-600 mr-4">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Chiffre d'Affaires</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{formatMontant(caTotal)}</h3>
          </div>
        </div>

        {/* KPI 2: Projets en cours */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start">
          <div className="p-3 bg-indigo-100/50 rounded-lg text-indigo-600 mr-4">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Projets Actifs</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{projetsActifs}</h3>
          </div>
        </div>

        {/* KPI 3: Phases Terminées */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start">
          <div className="p-3 bg-green-100/50 rounded-lg text-green-600 mr-4">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Phases Terminées</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{phasesTerminees}</h3>
          </div>
        </div>

        {/* KPI 4: À Facturer */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start">
          <div className="p-3 bg-orange-100/50 rounded-lg text-orange-600 mr-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">À Facturer</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{aFacturer} phases</h3>
          </div>
        </div>

      </div>

      {/* ── GRAPH SECTION ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-gray-900">Répartition du CA par Projet</h2>
          <p className="text-sm text-gray-500">Chiffre d'affaires généré par projet actif (en MAD).</p>
        </div>
        
        {chartData && chartData.length === 0 ? (
          <div className="flex flex-col flex-1 items-center justify-center min-h-[300px] bg-gray-50/50 rounded-lg border border-dashed border-gray-200">
             <Briefcase className="w-10 h-10 text-gray-300 mb-3" />
             <p className="text-sm text-gray-500">Pas assez de données pour afficher le graphique.</p>
          </div>
        ) : (
          <div className="h-[400px] w-full">
            {chartData && chartData.length > 0 && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fill: '#6b7280', fontSize: 12 }} 
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={false}
                    angle={-45}
                    textAnchor="end"
                  />
                  <YAxis 
                    tickFormatter={(val) => new Intl.NumberFormat('fr-FR', { notation: "compact", compactDisplay: "short" }).format(val)}
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={false}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f9fafb' }}
                    formatter={(value: number) => [`${formatMontant(value)}`, 'Chiffre d\'Affaires']}
                    labelStyle={{ fontWeight: 'bold', color: '#111827' }}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar 
                    dataKey="valeur" 
                    name="Chiffre d'Affaires (MAD)" 
                    fill="#4f46e5" 
                    radius={[4, 4, 0, 0]}
                    barSize={40}
                    animationDuration={1500}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        )}
      </div>

    </div>
  );
};

export default Dashboard;
