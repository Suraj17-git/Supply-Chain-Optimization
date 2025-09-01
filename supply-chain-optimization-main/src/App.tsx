import { MetricCard } from './components/MetricCard';
import { SupplierTable } from './components/SupplierTable';
import { ShipmentTracker } from './components/ShipmentTracker';
import { RLPerformanceDashboard } from './components/RLPerformanceDashboard';
import { RLPerformanceModal } from './components/RLPerformanceModal';
import { InventoryModal } from './components/InventoryModal';
import { SupplierModal } from './components/SupplierModal';
import { ShipmentModal } from './components/ShipmentModal';
import { suppliers, inventory, shipments, performanceMetrics } from './data';
import { BarChart, TrendingUp, Package, DollarSign, Archive, Brain, Clock } from 'lucide-react';
import { useState } from 'react';
import { Inventory, Supplier, ShipmentStatus } from './types';

function App() {
  const latestMetrics = performanceMetrics[performanceMetrics.length - 1];
  const previousMetrics = performanceMetrics[performanceMetrics.length - 2];
  const [isRLModalOpen, setIsRLModalOpen] = useState(false);
  
  // State for inventory, supplier, and shipment modals
  const [selectedInventory, setSelectedInventory] = useState<Inventory | null>(null);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<ShipmentStatus | null>(null);

  const calculateTrend = (current: number, previous: number) => {
    return Number(((current - previous) / previous * 100).toFixed(1));
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Supply Chain Dashboard</h1>
          <div className="flex items-center space-x-4">
            <button 
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              onClick={() => {
                fetch('http://localhost:8000/generate-report/')
                  .then(response => {
                    if (response.ok) {
                      alert('Report generated successfully! Check the backend directory for SupplyChainReport.pdf');
                    } else {
                      alert('Failed to generate report. Please check the console for errors.');
                    }
                  })
                  .catch(error => {
                    console.error('Error generating report:', error);
                    alert('Error generating report. Please check the console for details.');
                  });
              }}
            >
              Generate Report
            </button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Order Fulfillment Rate"
            value={`${(latestMetrics.orderFulfillmentRate * 100).toFixed(1)}%`}
            trend={calculateTrend(latestMetrics.orderFulfillmentRate, previousMetrics.orderFulfillmentRate)}
            icon={<BarChart />}
          />
          <MetricCard
            title="Inventory Turnover"
            value={latestMetrics.inventoryTurnover.toFixed(2)}
            trend={calculateTrend(latestMetrics.inventoryTurnover, previousMetrics.inventoryTurnover)}
            icon={<TrendingUp />}
          />
          <MetricCard
            title="Supplier Reliability"
            value={`${(latestMetrics.supplierReliability * 100).toFixed(1)}%`}
            trend={calculateTrend(latestMetrics.supplierReliability, previousMetrics.supplierReliability)}
            icon={<Package />}
          />
          <MetricCard
            title="Cost Efficiency"
            value={`${(latestMetrics.costEfficiency * 100).toFixed(1)}%`}
            trend={calculateTrend(latestMetrics.costEfficiency, previousMetrics.costEfficiency)}
            icon={<DollarSign />}
          />
          <MetricCard
            title="On-Time Delivery Rate"
            value={`${(latestMetrics.onTimeDeliveryRate * 100).toFixed(1)}%`}
            trend={calculateTrend(latestMetrics.onTimeDeliveryRate, previousMetrics.onTimeDeliveryRate)}
            icon={<Clock />}
          />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Supplier Performance */}
          <div className="lg:col-span-2">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Supplier Performance</h2>
            </div>
            <div className="cursor-pointer">
              <SupplierTable 
                suppliers={suppliers} 
                onSelectSupplier={setSelectedSupplier} 
              />
            </div>
            <div className="mt-3 flex justify-end">
              <button 
                onClick={() => setSelectedSupplier(suppliers[0])}
                className="bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                View Supplier Details
              </button>
            </div>
          </div>

          {/* Shipment Tracking */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Shipment Tracking</h2>
            </div>
            <div className="cursor-pointer">
              <ShipmentTracker 
                shipments={shipments} 
                onSelectShipment={setSelectedShipment} 
              />
            </div>
            <div className="mt-3 flex justify-end">
              <button 
                onClick={() => setSelectedShipment(shipments[0])}
                className="bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                View Shipment Details
              </button>
            </div>
          </div>
        </div>
        
        {/* RL Performance Dashboard */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">RL Agent Performance</h2>
            <button 
              onClick={() => setIsRLModalOpen(true)}
              className="bg-indigo-600 text-white px-3 py-1 rounded-lg hover:bg-indigo-700 transition-colors text-sm"
            >
              View Detailed Analysis
            </button>
          </div>
          <RLPerformanceDashboard />
        </div>
        
        {/* RL Performance Modal */}
        <RLPerformanceModal 
          isOpen={isRLModalOpen} 
          onClose={() => setIsRLModalOpen(false)} 
        />
        
        {/* Inventory Modal */}
        {selectedInventory && (
          <InventoryModal
            isOpen={!!selectedInventory}
            onClose={() => setSelectedInventory(null)}
            inventory={selectedInventory}
          />
        )}
        
        {/* Supplier Modal */}
        {selectedSupplier && (
          <SupplierModal
            isOpen={!!selectedSupplier}
            onClose={() => setSelectedSupplier(null)}
            supplier={selectedSupplier}
          />
        )}
        
        {/* Shipment Modal */}
        {selectedShipment && (
          <ShipmentModal
            isOpen={!!selectedShipment}
            onClose={() => setSelectedShipment(null)}
            shipment={selectedShipment}
          />
        )}
        
        {/* Inventory Overview */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Inventory Overview</h2>
          </div>
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Level</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reorder Point</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Max Capacity</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Turnover Rate</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {inventory.map((item) => {
                    const stockPercentage = (item.stockLevel / item.maxCapacity) * 100;
                    let statusColor = 'text-green-500';
                    let statusText = 'Optimal';
                    
                    if (item.stockLevel <= item.reorderPoint) {
                      statusColor = 'text-red-500';
                      statusText = 'Reorder';
                    } else if (stockPercentage > 90) {
                      statusColor = 'text-yellow-500';
                      statusText = 'Overstocked';
                    }
                    
                    return (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          <div className="flex items-center">
                            <Archive className="mr-2 text-gray-400" size={16} />
                            {item.productName}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.stockLevel}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.reorderPoint}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.maxCapacity}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{(item.turnoverRate * 100).toFixed(1)}%</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${statusColor}`}>{statusText}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <button 
                            onClick={() => setSelectedInventory(item)}
                            className="text-blue-600 hover:text-blue-800 transition-colors"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;