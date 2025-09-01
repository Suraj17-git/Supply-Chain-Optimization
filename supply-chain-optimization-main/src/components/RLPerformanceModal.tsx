import React from 'react';
import { RLPerformanceDashboard } from './RLPerformanceDashboard';
import { X } from 'lucide-react';

interface RLPerformanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RLPerformanceModal: React.FC<RLPerformanceModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold">RL Agent Performance Details</h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Close"
          >
            <X size={24} />
          </button>
        </div>
        
        <div className="p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-2">About Reinforcement Learning in Supply Chain</h3>
            <p className="text-gray-700">
              Our supply chain optimization system uses reinforcement learning (RL) to make intelligent decisions 
              about inventory management, supplier selection, and order quantities. The RL agent learns from 
              experience by interacting with a simulated supply chain environment and optimizes for cost 
              efficiency, reliability, and timely delivery.
            </p>
          </div>
          
          <RLPerformanceDashboard fullView={true} />
          
          <div className="mt-8 bg-blue-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">How We Use This Data</h3>
            <p className="text-gray-700">
              The performance metrics shown here help us evaluate and improve our RL agent. By monitoring reward 
              trends, policy stability, and learning progress, we can identify when the agent has converged on an 
              optimal strategy or if it needs further training. These insights directly translate to better 
              supply chain decisions and improved operational efficiency.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};