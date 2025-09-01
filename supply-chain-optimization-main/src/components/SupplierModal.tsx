import React from 'react';
import { Supplier } from '../types';
import { X, Package, TrendingUp, Clock, DollarSign, MapPin } from 'lucide-react';

interface SupplierModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: Supplier;
}

export const SupplierModal: React.FC<SupplierModalProps> = ({ isOpen, onClose, supplier }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center">
            <Package className="mr-2" /> {supplier.name} Details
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
              <MapPin className="text-gray-500" />
              <span className="ml-2 text-gray-700">{supplier.location}</span>
            </div>
            <div className="text-sm text-gray-500">
              Supplier ID: {supplier.id}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-gray-500 mb-1">Reliability</h3>
              <div className="flex items-center">
                <p className="text-2xl font-bold">{(supplier.reliability * 100).toFixed(1)}%</p>
                <TrendingUp className="ml-2 text-blue-500" />
              </div>
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className={`h-2.5 rounded-full ${supplier.reliability < 0.8 ? 'bg-red-500' : supplier.reliability > 0.95 ? 'bg-green-500' : 'bg-yellow-500'}`} 
                  style={{ width: `${supplier.reliability * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-gray-500 mb-1">Lead Time</h3>
              <div className="flex items-center">
                <p className="text-2xl font-bold">{supplier.leadTime}</p>
                <Clock className="ml-2 text-blue-500" />
              </div>
              <p className="text-xs text-gray-500 mt-1">Days from order to delivery</p>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-gray-500 mb-1">Cost Per Unit</h3>
              <div className="flex items-center">
                <p className="text-2xl font-bold">${supplier.costPerUnit}</p>
                <DollarSign className="ml-2 text-blue-500" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6">
            <div>
              <h3 className="text-md font-semibold mb-2">Performance Analysis</h3>
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Strengths</h4>
                <ul className="list-disc pl-5 text-sm text-gray-700 mb-4">
                  {supplier.reliability > 0.9 && (
                    <li>High reliability rating, consistent delivery performance</li>
                  )}
                  {supplier.leadTime < 6 && (
                    <li>Fast lead times, enabling quicker inventory replenishment</li>
                  )}
                  {supplier.costPerUnit < 100 && (
                    <li>Competitive pricing, helping maintain cost efficiency</li>
                  )}
                </ul>

                <h4 className="font-medium mb-2">Areas for Improvement</h4>
                <ul className="list-disc pl-5 text-sm text-gray-700">
                  {supplier.reliability < 0.9 && (
                    <li>Reliability could be improved to reduce supply chain disruptions</li>
                  )}
                  {supplier.leadTime > 7 && (
                    <li>Long lead times may require higher safety stock levels</li>
                  )}
                  {supplier.costPerUnit > 110 && (
                    <li>Higher unit costs impact overall product margins</li>
                  )}
                </ul>
              </div>
            </div>

            <div>
              <h3 className="text-md font-semibold mb-2">Recommendations</h3>
              <div className="text-sm text-gray-700 bg-gray-50 p-4 rounded-lg">
                {supplier.reliability < 0.85 ? (
                  <p>Consider diversifying suppliers to mitigate reliability risks.</p>
                ) : supplier.leadTime > 7 ? (
                  <p>Negotiate improved lead times or increase safety stock for this supplier's items.</p>
                ) : supplier.costPerUnit > 115 ? (
                  <p>Evaluate alternative suppliers or negotiate volume discounts to improve cost efficiency.</p>
                ) : (
                  <p>This supplier performs well across key metrics. Consider strengthening the partnership.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};