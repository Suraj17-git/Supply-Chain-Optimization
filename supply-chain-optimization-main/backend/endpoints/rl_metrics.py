from fastapi import APIRouter, HTTPException
import os
import json
import pickle

router = APIRouter()

@router.get("/rl-metrics/")
def get_rl_metrics():
    """
    Retrieve the RL training metrics for visualization
    """
    try:
        # First try to load from JSON file (preferred for frontend consumption)
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        json_path = os.path.join(base_dir, "models", "rl_training_metrics.json")
        
        if os.path.exists(json_path):
            with open(json_path, 'r') as f:
                metrics = json.load(f)
            return metrics
        
        # If JSON doesn't exist, try to load from pickle and convert
        pickle_path = os.path.join(base_dir, "models", "rl_training_metrics.pkl")
        if os.path.exists(pickle_path):
            with open(pickle_path, 'rb') as f:
                metrics = pickle.load(f)
            
            # Convert to the format expected by frontend
            return {
                'episode_rewards': metrics['episode_rewards'],
                'epsilon_values': metrics['epsilon_values'],
                'avg_q_values': metrics['avg_q_values'],
                'loss_values': metrics['loss_values'],
                'policy_changes': metrics['policy_changes'],
                'episodes': list(range(1, len(metrics['episode_rewards']) + 1))
            }
        
        # If neither exists, return placeholder data
        return {
            'episodes': list(range(1, 51)),
            'episode_rewards': [float(i * 10) for i in range(50)],
            'epsilon_values': [max(0.01, 1.0 * (0.995 ** i)) for i in range(50)],
            'avg_q_values': [float(i) for i in range(50)],
            'loss_values': [max(0.1, 5.0 * (0.95 ** i)) for i in range(50)],
            'policy_changes': [max(0.01, 0.5 * (0.9 ** i)) for i in range(50)]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error loading RL metrics: {str(e)}")