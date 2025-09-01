import React from 'react';
import { Inventory } from '../types';
import { X, Archive, AlertCircle, CheckCircle, TrendingUp } from 'lucide-react';

interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: Inventory;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({ isOpen, onClose, inventory }) => {
  if (!isOpen) return null;

  const stockPercentage = (inventory.stockLevel / inventory.maxCapacity) * 100;
  let statusColor = 'text-green-500';
  let statusText = 'Optimal';
  let statusIcon = <CheckCircle className="text-green-500" />;
  
  if (inventory.stockLevel <= inventory.reorderPoint) {
    statusColor = 'text-red-500';
    statusText = 'Reorder';
    statusIcon = <AlertCircle className="text-red-500" />;
  } else if (stockPercentage > 90) {
    statusColor = 'text-yellow-500';
    statusText = 'Overstocked';
    statusIcon = <AlertCircle className="text-yellow-500" />;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center">
            <Archive className="mr-2" /> {inventory.productName} Details
          </h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Close"
          >
            <X size={24} />
          </button>
        </div>
        
        <div className="p-6">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center">
              {statusIcon}
              <span className={`ml-2 font-semibold ${statusColor}`}>{statusText}</span>
            </div>
            <div className="text-sm text-gray-500">
              Product ID: {inventory.id}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-gray-500 mb-1">Current Stock Level</h3>
              <p className="text-2xl font-bold">{inventory.stockLevel}</p>
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className={`h-2.5 rounded-full ${stockPercentage <= 30 ? 'bg-red-500' : stockPercentage > 90 ? 'bg-yellow-500' : 'bg-green-500'}`} 
                  style={{ width: `${stockPercentage}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{stockPercentage.toFixed(1)}% of capacity</p>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-gray-500 mb-1">Turnover Rate</h3>
              <div className="flex items-center">
                <p className="text-2xl font-bold">{(inventory.turnoverRate * 100).toFixed(1)}%</p>
                <TrendingUp className="ml-2 text-blue-500" />
              </div>
              <p className="text-xs text-gray-500 mt-3">Higher is better</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-md font-semibold mb-2">Inventory Thresholds</h3>
              <table className="min-w-full">
                <tbody>
                  <tr>
                    <td className="py-2 text-sm text-gray-500">Reorder Point</td>
                    <td className="py-2 text-sm font-medium text-right">{inventory.reorderPoint}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-sm text-gray-500">Maximum Capacity</td>
                    <td className="py-2 text-sm font-medium text-right">{inventory.maxCapacity}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="text-md font-semibold mb-2">Recommendations</h3>
              <div className="text-sm text-gray-700">
                {inventory.stockLevel <= inventory.reorderPoint ? (
                  <p>Stock levels are below the reorder point. Place an order soon to avoid stockouts.</p>
                ) : stockPercentage > 90 ? (
                  <p>Inventory is approaching maximum capacity. Consider reducing future order quantities.</p>
                ) : (
                  <p>Inventory levels are optimal. Continue with current ordering strategy.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};