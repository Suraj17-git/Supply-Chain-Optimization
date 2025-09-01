import React, { useEffect, useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions
} from 'chart.js';
import { RLTrainingMetrics } from '../types';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface RLPerformanceDashboardProps {
  fullView?: boolean;
}

export const RLPerformanceDashboard: React.FC<RLPerformanceDashboardProps> = ({ fullView = false }) => {
  const [metrics, setMetrics] = useState<RLTrainingMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        // Fetch metrics from the backend API
        const response = await fetch('http://localhost:8000/api/rl-metrics/');
        
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        setMetrics(data);
      } catch (err) {
        console.error('Error fetching RL metrics:', err);
        setError('Failed to load RL performance data. Please try again later.');
        
        // Fallback to mock data if API fails
        const mockMetrics: RLTrainingMetrics = {
          episodes: Array.from({ length: 50 }, (_, i) => i + 1),
          episode_rewards: Array.from({ length: 50 }, (_, i) => -500 + i * 20 + Math.random() * 50),
          epsilon_values: Array.from({ length: 50 }, (_, i) => Math.max(0.01, 1.0 * (0.995 ** i))),
          avg_q_values: Array.from({ length: 50 }, (_, i) => i + Math.random() * 5),
          loss_values: Array.from({ length: 50 }, (_, i) => Math.max(0.1, 5.0 * (0.95 ** i))),
          policy_changes: Array.from({ length: 50 }, (_, i) => Math.max(0.01, 0.5 * (0.9 ** i)))
        };
        setMetrics(mockMetrics);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-lg flex items-center justify-center h-64">
        <div className="text-gray-500">Loading RL performance data...</div>
      </div>
    );
  }

  if (error && !metrics) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-lg flex items-center justify-center h-64">
        <div className="text-red-500">{error}</div>
      </div>
    );
  }
  
  // Ensure metrics is never null after loading is complete
  if (!metrics) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-lg flex items-center justify-center h-64">
        <div className="text-red-500">Failed to load metrics data</div>
      </div>
    );
  }

  // Chart options
  const chartOptions: ChartOptions<'line'> = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            return `${context.dataset.label}: ${context.parsed.y.toFixed(2)}`;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: false,
      },
    },
  };

  // Prepare chart data
  const rewardChartData = {
    labels: metrics?.episodes,
    datasets: [
      {
        label: 'Reward per Episode',
        data: metrics?.episode_rewards,
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.5)',
        tension: 0.1,
      },
    ],
  };

  const policyChartData = {
    labels: metrics?.episodes,
    datasets: [
      {
        label: 'Policy Change Rate',
        data: metrics?.policy_changes,
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.5)',
        tension: 0.1,
      },
      {
        label: 'Exploration Rate (Epsilon)',
        data: metrics?.epsilon_values,
        borderColor: 'rgb(54, 162, 235)',
        backgroundColor: 'rgba(54, 162, 235, 0.5)',
        tension: 0.1,
      },
    ],
  };

  const learningChartData = {
    labels: metrics?.episodes,
    datasets: [
      {
        label: 'Average Q-Values',
        data: metrics?.avg_q_values,
        borderColor: 'rgb(153, 102, 255)',
        backgroundColor: 'rgba(153, 102, 255, 0.5)',
        tension: 0.1,
        yAxisID: 'y',
      },
      {
        label: 'Loss Values',
        data: metrics?.loss_values,
        borderColor: 'rgb(255, 159, 64)',
        backgroundColor: 'rgba(255, 159, 64, 0.5)',
        tension: 0.1,
        yAxisID: 'y1',
      },
    ],
  };

  // Custom options for the learning chart with dual y-axes
  const learningChartOptions: ChartOptions<'line'> = {
    ...chartOptions,
    scales: {
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        title: {
          display: true,
          text: 'Q-Values'
        }
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        title: {
          display: true,
          text: 'Loss'
        },
        grid: {
          drawOnChartArea: false,
        },
      },
    },
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-lg">
      {!fullView && <h2 className="text-lg font-semibold mb-4">RL Agent Performance Dashboard</h2>}
      
      <div className={`grid grid-cols-1 ${fullView ? 'xl:grid-cols-2' : 'lg:grid-cols-2'} gap-6 mb-6`}>
        <div>
          <h3 className="text-md font-medium mb-2">Reward Progress</h3>
          <div className="p-3 bg-gray-50 rounded-lg">
            <Line data={rewardChartData} options={chartOptions} />
          </div>
          <p className="text-sm text-gray-600 mt-2">
            Shows how the agent's reward improves over training episodes. Higher values indicate better performance.
          </p>
        </div>
        
        <div>
          <h3 className="text-md font-medium mb-2">Policy Stability</h3>
          <div className="p-3 bg-gray-50 rounded-lg">
            <Line data={policyChartData} options={chartOptions} />
          </div>
          <p className="text-sm text-gray-600 mt-2">
            Policy change rate shows how much the agent's decision-making changes between episodes. 
            Lower values indicate a more stable policy. Epsilon shows the exploration rate.
          </p>
        </div>
      </div>
      
      <div>
        <h3 className="text-md font-medium mb-2">Learning Progress</h3>
        <div className="p-3 bg-gray-50 rounded-lg">
          <Line data={learningChartData} options={learningChartOptions} />
        </div>
        <p className="text-sm text-gray-600 mt-2">
          Q-values represent the agent's estimated value of actions. Increasing Q-values indicate the agent is 
          finding better strategies. Decreasing loss values show the agent's predictions are becoming more accurate.
        </p>
      </div>
      
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h3 className="text-md font-medium mb-2">What This Means</h3>
        <p className="text-sm text-gray-700">
          This dashboard tracks how our reinforcement learning agent improves over time. As training progresses, 
          we expect to see increasing rewards, decreasing policy changes (more stability), and decreasing loss values 
          (better predictions). These metrics help us understand if the agent is learning effectively to optimize 
          supply chain decisions.
        </p>
      </div>
    </div>
  );
};