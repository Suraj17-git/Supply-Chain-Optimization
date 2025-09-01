import os
import pickle
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, LeaveOneOut
from statsmodels.tsa.arima.model import ARIMA
from backend.rl_models import train_and_save_rl_model

# Create models directory if it doesn't exist
models_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'models')
os.makedirs(models_dir, exist_ok=True)

def train_supplier_model():
    """Train and save the supplier reliability prediction model"""
    # Path to your CSV file
    csv_path = os.path.join(os.path.dirname(__file__), 'data', 'supplier_data.csv')
    
    if not os.path.exists(csv_path):
        print(f"Error: '{csv_path}' not found. Please add the data file.")
        return False

    df = pd.read_csv(csv_path)

    # Expected columns
    expected_cols = ['lead_time', 'cost', 'past_orders', 'reliability']
    if not all(col in df.columns for col in expected_cols):
        print(f"CSV missing required columns: {expected_cols}")
        return False

    X = df[['lead_time', 'cost', 'past_orders']]
    y = df['reliability']

    model = RandomForestRegressor(random_state=42)

    # For very small datasets, we need special handling
    if len(df) < 10:
        # Fit the model on all data
        model.fit(X, y)
        
        # For datasets with at least 2 samples, use Leave-One-Out cross-validation
        if len(df) >= 2:
            loo = LeaveOneOut()
            scores = []
            
            # Manually implement LOO CV to avoid sklearn's R^2 warning
            for train_idx, test_idx in loo.split(X):
                X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
                y_train, y_test = y.iloc[train_idx], y.iloc[test_idx]
                
                # Train on n-1 samples
                model_cv = RandomForestRegressor(random_state=42)
                model_cv.fit(X_train, y_train)
                
                # Predict the left-out sample
                pred = model_cv.predict(X_test)[0]
                actual = y_test.iloc[0]
                
                # Store prediction error
                scores.append((pred - actual) ** 2)
            
            # Calculate mean squared error
            mse = np.mean(scores)
            print(f"Supplier model training complete. Leave-One-Out CV Mean Squared Error: {mse:.4f}")
        else:
            print("Supplier model training complete. Dataset too small for validation, no score computed.")
    else:
        # For larger datasets, use regular train-test split
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        model.fit(X_train, y_train)
        score = model.score(X_test, y_test)
        print(f"Supplier model training complete. Model score: {score:.4f}")
    
    # Save the model
    model_path = os.path.join(models_dir, 'supplier_model.pkl')
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
    print(f"Supplier model saved to {model_path}")
    return True

def train_inventory_model():
    """Train and save the inventory demand forecasting model"""
    # Since we don't have actual inventory data, we'll create a simple ARIMA model
    # with synthetic data that mimics inventory levels over time
    
    # Generate synthetic time series data for inventory levels
    np.random.seed(42)
    dates = pd.date_range(start='2023-01-01', periods=100, freq='D')
    
    # Create a trend with some seasonality and noise
    trend = np.linspace(100, 200, 100)  # Upward trend from 100 to 200
    seasonality = 20 * np.sin(np.linspace(0, 6*np.pi, 100))  # Seasonal pattern
    noise = np.random.normal(0, 10, 100)  # Random noise
    
    inventory_levels = trend + seasonality + noise
    
    # Create a time series
    ts_data = pd.Series(inventory_levels, index=dates)
    
    # Fit ARIMA model
    # p=1 (autoregressive), d=1 (differencing), q=1 (moving average)
    model = ARIMA(ts_data, order=(1, 1, 1))
    fitted_model = model.fit()
    
    print("Inventory model training complete.")
    
    # Save the model
    model_path = os.path.join(models_dir, 'inventory_model.pkl')
    with open(model_path, 'wb') as f:
        pickle.dump(fitted_model, f)
    print(f"Inventory model saved to {model_path}")
    return True

def train_shipment_model():
    """Train and save the shipment delay prediction model"""
    # Since we don't have actual shipment data, we'll create a simple logistic regression model
    # with synthetic data that predicts if a shipment will be delayed
    
    np.random.seed(42)
    
    # Generate synthetic data
    # Feature: delay_time (in hours)
    n_samples = 100
    delay_times = np.random.uniform(0, 48, n_samples)  # Delay times between 0 and 48 hours
    
    # Target: delayed (1) or not delayed (0)
    # Probability of delay increases with delay_time
    probabilities = 1 / (1 + np.exp(-(delay_times - 24) / 5))  # Logistic function centered at 24 hours
    delayed = np.random.binomial(1, probabilities)
    
    # Create a dataframe
    X = delay_times.reshape(-1, 1)  # Feature matrix
    y = delayed  # Target vector
    
    # Train a logistic regression model
    model = LogisticRegression(random_state=42)
    model.fit(X, y)
    
    # Evaluate the model
    score = model.score(X, y)
    print(f"Shipment model training complete. Model score: {score:.4f}")
    
    # Save the model
    model_path = os.path.join(models_dir, 'shipment_model.pkl')
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
    print(f"Shipment model saved to {model_path}")
    return True

def train_all_models():
    """Train and save all models required for the application"""
    print("Starting model training process...")
    
    supplier_success = train_supplier_model()
    inventory_success = train_inventory_model()
    shipment_success = train_shipment_model()
    rl_success = train_and_save_rl_model()
    
    if supplier_success and inventory_success and shipment_success and rl_success:
        print("All models trained and saved successfully!")
        return True
    else:
        print("Some models failed to train. Check the logs above for details.")
        return False

if __name__ == "__main__":
    train_all_models()