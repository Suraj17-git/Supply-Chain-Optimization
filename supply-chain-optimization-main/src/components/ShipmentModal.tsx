import React from 'react';
import { ShipmentStatus } from '../types';
import { X, Truck, CheckCircle, AlertCircle, Clock, MapPin } from 'lucide-react';

interface ShipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  shipment: ShipmentStatus;
}

export const ShipmentModal: React.FC<ShipmentModalProps> = ({ isOpen, onClose, shipment }) => {
  if (!isOpen) return null;

  const getStatusIcon = (status: ShipmentStatus['status']) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle className="text-green-500" />;
      case 'delayed':
        return <AlertCircle className="text-red-500" />;
      default:
        return <Truck className="text-blue-500" />;
    }
  };

  const getStatusColor = (status: ShipmentStatus['status']) => {
    switch (status) {
      case 'delivered':
        return 'text-green-500';
      case 'delayed':
        return 'text-red-500';
      default:
        return 'text-blue-500';
    }
  };

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center">
            <Truck className="mr-2" /> Shipment Details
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
              {getStatusIcon(shipment.status)}
              <span className={`ml-2 font-semibold ${getStatusColor(shipment.status)}`}>
                {shipment.status.charAt(0).toUpperCase() + shipment.status.slice(1)}
              </span>
            </div>
            <div className="text-sm text-gray-500">
              Shipment ID: {shipment.id}
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg mb-6">
            <div className="flex flex-col md:flex-row justify-between">
              <div className="mb-4 md:mb-0">
                <h3 className="text-sm font-medium text-gray-500 mb-1">Origin</h3>
                <div className="flex items-center">
                  <MapPin size={16} className="text-gray-400 mr-1" />
                  <p className="text-lg font-medium">{shipment.origin}</p>
                </div>
              </div>
              
              <div className="flex items-center justify-center">
                <div className="w-16 h-0.5 bg-gray-300 hidden md:block"></div>
                <Truck size={20} className="mx-2 text-blue-500" />
                <div className="w-16 h-0.5 bg-gray-300 hidden md:block"></div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-1">Destination</h3>
                <div className="flex items-center">
                  <MapPin size={16} className="text-gray-400 mr-1" />
                  <p className="text-lg font-medium">{shipment.destination}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-gray-500 mb-1">Estimated Arrival</h3>
              <div className="flex items-center">
                <Clock size={16} className="text-gray-400 mr-2" />
                <p className="text-lg font-medium">{formatDate(shipment.estimatedArrival)}</p>
              </div>
            </div>

            {shipment.actualArrival && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-500 mb-1">Actual Arrival</h3>
                <div className="flex items-center">
                  <CheckCircle size={16} className="text-green-500 mr-2" />
                  <p className="text-lg font-medium">{formatDate(shipment.actualArrival)}</p>
                </div>
              </div>
            )}
          </div>

          {shipment.delay ? (
            <div className="bg-red-50 p-4 rounded-lg mb-6">
              <h3 className="text-md font-semibold mb-2 text-red-700">Delay Information</h3>
              <p className="text-sm text-red-700">
                This shipment is delayed by {shipment.delay} {shipment.delay === 1 ? 'day' : 'days'}.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                Delays can impact inventory levels and production schedules. Consider adjusting plans accordingly.
              </p>
            </div>
          ) : null}

          <div>
            <h3 className="text-md font-semibold mb-2">Shipment Status Timeline</h3>
            <div className="relative">
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
              
              <div className="relative pl-10 pb-5">
                <div className="absolute left-0 rounded-full bg-green-500 p-2">
                  <CheckCircle size={16} className="text-white" />
                </div>
                <p className="font-medium">Order Processed</p>
                <p className="text-sm text-gray-500">Shipment prepared for transit</p>
              </div>
              
              <div className="relative pl-10 pb-5">
                <div className="absolute left-0 rounded-full bg-blue-500 p-2">
                  <Truck size={16} className="text-white" />
                </div>
                <p className="font-medium">In Transit</p>
                <p className="text-sm text-gray-500">Shipment en route from {shipment.origin} to {shipment.destination}</p>
              </div>
              
              {shipment.status === 'delayed' && (
                <div className="relative pl-10 pb-5">
                  <div className="absolute left-0 rounded-full bg-red-500 p-2">
                    <AlertCircle size={16} className="text-white" />
                  </div>
                  <p className="font-medium">Delay Reported</p>
                  <p className="text-sm text-gray-500">Shipment delayed by {shipment.delay} {shipment.delay === 1 ? 'day' : 'days'}</p>
                </div>
              )}
              
              {shipment.status === 'delivered' && (
                <div className="relative pl-10">
                  <div className="absolute left-0 rounded-full bg-green-500 p-2">
                    <CheckCircle size={16} className="text-white" />
                  </div>
                  <p className="font-medium">Delivered</p>
                  <p className="text-sm text-gray-500">Shipment arrived at {shipment.destination}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};