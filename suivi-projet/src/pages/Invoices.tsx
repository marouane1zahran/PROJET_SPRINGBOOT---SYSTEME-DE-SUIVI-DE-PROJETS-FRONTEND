import React from 'react';
import { Plus } from 'lucide-react';

const Invoices: React.FC = () => {
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Factures</h1>
          <p className="text-gray-600 mt-2">Gérez toutes vos factures</p>
        </div>
        <button className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          <Plus className="w-5 h-5" />
          <span>Créer une facture</span>
        </button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-12 text-center">
          <p className="text-gray-600">La page des factures sera bientôt disponible</p>
        </div>
      </div>
    </div>
  );
};

export default Invoices;
