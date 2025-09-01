import os
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split, cross_val_score, LeaveOneOut

def train_supplier_model():
    # Path to your CSV file
    csv_path = os.path.join(os.path.dirname(__file__), 'data', 'supplier_data.csv')
    
    if not os.path.exists(csv_path):
        print(f"Error: '{csv_path}' not found. Please add the data file.")
        return

    df = pd.read_csv(csv_path)

    # Expected columns
    expected_cols = ['lead_time', 'cost', 'past_orders', 'reliability']
    if not all(col in df.columns for col in expected_cols):
        print(f"CSV missing required columns: {expected_cols}")
        return

    X = df[['lead_time', 'cost', 'past_orders']]
    y = df['reliability']

    model = RandomForestRegressor()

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
            print(f"Training complete. Leave-One-Out CV Mean Squared Error: {mse:.4f}")
        else:
            print("Training complete. Dataset too small for validation, no score computed.")
    else:
        # For larger datasets, use regular train-test split
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        model.fit(X_train, y_train)
        score = model.score(X_test, y_test)
        print(f"Training complete. Model score: {score:.4f}")


if __name__ == "__main__":
    train_supplier_model()
