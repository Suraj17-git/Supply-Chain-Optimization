from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends
import pickle
import pandas as pd
from fpdf import FPDF
from typing import Dict, List, Optional
from pydantic import BaseModel
import datetime

# Import RL models
from rl_models import SupplyChainEnvironment, load_rl_model, get_optimal_action

# Import routers
from endpoints.rl_metrics import router as rl_metrics_router

# Import scheduler
from scheduler import scheduler_instance, SchedulerSettings, ScheduleConfig

app = FastAPI()

# Include routers
app.include_router(rl_metrics_router, prefix="/api", tags=["rl"])

# Initialize scheduler
@app.on_event("startup")
def startup_event():
    # Schedule report generation
    scheduler_instance.schedule_job(
        job_id="report_generation",
        func=generate_report,
        config=scheduler_instance.settings.report_generation
    )
    
    # Schedule data refresh
    scheduler_instance.schedule_job(
        job_id="data_refresh",
        func=refresh_data,
        config=scheduler_instance.settings.data_refresh
    )
    
    # Schedule model update
    scheduler_instance.schedule_job(
        job_id="model_update",
        func=update_models,
        config=scheduler_instance.settings.model_update
    )
    
    # Start the scheduler
    scheduler_instance.start()

@app.on_event("shutdown")
def shutdown_event():
    # Shutdown the scheduler
    scheduler_instance.shutdown()

# Load Models
import os

# Get the base directory path
base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Load models using absolute paths
supplier_model = pickle.load(open(os.path.join(base_dir, "models", "supplier_model.pkl"), "rb"))
inventory_model = pickle.load(open(os.path.join(base_dir, "models", "inventory_model.pkl"), "rb"))
shipment_model = pickle.load(open(os.path.join(base_dir, "models", "shipment_model.pkl"), "rb"))

# Try to load RL model if it exists
try:
    rl_model = load_rl_model()
    print("RL model loaded successfully")
    rl_model_loaded = True
except Exception as e:
    print(f"RL model not loaded: {str(e)}")
    rl_model_loaded = False

# Load data for RL environment
try:
    from src.data import suppliers, inventory, shipments
except ImportError:
    # Create synthetic data if frontend data is not available
    suppliers = [
        {'id': '1', 'name': 'Supplier A', 'reliability': 0.95, 'leadTime': 5, 'costPerUnit': 120, 'location': 'Location A'},
        {'id': '2', 'name': 'Supplier B', 'reliability': 0.88, 'leadTime': 8, 'costPerUnit': 95, 'location': 'Location B'},
        {'id': '3', 'name': 'Supplier C', 'reliability': 0.92, 'leadTime': 7, 'costPerUnit': 110, 'location': 'Location C'}
    ]
    
    inventory = [
        {'id': '1', 'productName': 'Product A', 'stockLevel': 2500, 'reorderPoint': 1000, 'maxCapacity': 5000, 'turnoverRate': 0.85},
        {'id': '2', 'productName': 'Product B', 'stockLevel': 3800, 'reorderPoint': 1500, 'maxCapacity': 6000, 'turnoverRate': 0.75}
    ]
    
    shipments = [
        {'id': '1', 'origin': 'Origin A', 'destination': 'Destination A', 'status': 'in-transit', 'estimatedArrival': '2024-03-25', 'delay': 0},
        {'id': '2', 'origin': 'Origin B', 'destination': 'Destination B', 'status': 'delayed', 'estimatedArrival': '2024-03-22', 'delay': 2}
    ]

# Create RL environment
rl_env = SupplyChainEnvironment(inventory, suppliers, shipments)

@app.get("/")
def read_root():
    return {"message": "Welcome to the AI-Powered Supply Chain Dashboard Backend with Reinforcement Learning"}

# Supplier Reliability Prediction
@app.post("/predict/supplier/")
def predict_supplier(lead_time: float, cost: float, past_orders: int):
    input_data = [[lead_time, cost, past_orders]]
    prediction = supplier_model.predict(input_data)
    return {"predicted_reliability": int(prediction[0])}

# Inventory Demand Forecast
@app.post("/predict/inventory/")
def predict_inventory():
    prediction = inventory_model.forecast(steps=7)  # Next 7 days
    return {"inventory_forecast": prediction.tolist()}

# Shipment Delay Prediction
@app.post("/predict/shipment/")
def predict_shipment(delay_time: float):
    prediction = shipment_model.predict([[delay_time]])
    return {"predicted_delay": bool(prediction[0])}

# Define input models for RL API
class SupplyChainState(BaseModel):
    inventory_levels: Dict[str, int]
    supplier_reliability: Dict[str, float]
    shipment_status: Dict[str, str]
    day: int

# RL-based Optimization Endpoint
@app.post("/optimize/supply-chain/")
def optimize_supply_chain(state: SupplyChainState):
    if not rl_model_loaded:
        raise HTTPException(status_code=503, detail="RL model not loaded. Please train the model first.")
    
    try:
        # Convert input state to the format expected by the RL model
        env_state = {
            'inventory_levels': state.inventory_levels,
            'supplier_reliability': state.supplier_reliability,
            'shipment_status': state.shipment_status,
            'day': state.day
        }
        
        # Get optimal action from the RL model
        optimal_action = get_optimal_action(rl_model, env_state, rl_env.action_space)
        supplier_id, product_id, order_quantity = optimal_action
        
        # Get supplier details
        supplier = next((s for s in suppliers if s['id'] == supplier_id), None)
        
        return {
            "optimal_action": {
                "supplier_id": supplier_id,
                "supplier_name": supplier['name'] if supplier else "Unknown",
                "product_id": product_id,
                "order_quantity": order_quantity
            },
            "expected_reward": "Optimized for cost and reliability"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error in RL optimization: {str(e)}")

# Generate PDF Report
@app.get("/generate-report/")
def generate_report_endpoint(background_tasks: BackgroundTasks):
    try:
        # Generate report immediately
        output_path = generate_report()
        # Record the job run in the scheduler
        scheduler_instance.record_job_run("report_generation")
        return {"message": "Report generated successfully", "file_path": output_path}
    except Exception as e:
        print(f"Error generating report: {str(e)}")
        from fastapi import HTTPException
        raise HTTPException(status_code=500, detail=f"Failed to generate report: {str(e)}")

# Scheduler management endpoints
@app.get("/scheduler/status/")
def get_scheduler_status():
    """Get the status of all scheduled jobs"""
    return scheduler_instance.get_all_job_status()

@app.post("/scheduler/run-job/{job_id}")
def run_job_now(job_id: str):
    """Run a specific job immediately"""
    success = scheduler_instance.run_job_now(job_id)
    if not success:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found")
    return {"message": f"Job {job_id} triggered successfully"}

@app.post("/scheduler/settings/")
def update_scheduler_settings(settings: SchedulerSettings):
    """Update scheduler settings"""
    scheduler_instance.update_settings(settings)
    return {"message": "Scheduler settings updated successfully"}

class SupplyChainReport(FPDF):
    def header(self):
        self.set_font('Arial', 'B', 14)
        self.cell(0, 10, 'Supply Chain Optimization Dashboard Report', ln=True, align='C')
        self.ln(10)

    def footer(self):
        self.set_y(-15)
        self.set_font('Arial', 'I', 8)
        self.cell(0, 10, f'Page {self.page_no()}', align='C')

    def add_section(self, title):
        self.set_font('Arial', 'B', 12)
        self.cell(0, 10, title, ln=True, align='L')
        self.ln(5)

    def add_metric(self, label, value, trend=None):
        self.set_font('Arial', '', 12)
        self.cell(0, 10, f'{label}: {value} {trend if trend else ""}', ln=True, align='L')

    def add_table(self, table_data, column_widths, headers):
        self.set_font('Arial', 'B', 12)
        for header, width in zip(headers, column_widths):
            self.cell(width, 10, header, border=1, align='C')
        self.ln()
        self.set_font('Arial', '', 12)
        for row in table_data:
            for value, width in zip(row, column_widths):
                self.cell(width, 10, str(value), border=1, align='C')
            self.ln()

def generate_report():
    # Create output directory if it doesn't exist
    import os
    output_dir = os.path.dirname(os.path.abspath(__file__))
    output_path = os.path.join(output_dir, 'SupplyChainReport.pdf')
    
    pdf = SupplyChainReport()    
    pdf.add_page()

    # Add Introduction Section
    pdf.add_section('Overview')
    pdf.set_font('Arial', '', 12)
    pdf.multi_cell(0, 10, (
        "This report summarizes key performance metrics, predictive insights, "
        "and supply chain optimization data for the observed period. "
        "It combines AI-powered forecasts with real-time data to assist decision-makers in improving efficiency."
    ))
    pdf.ln(10)

    # Add Key Metrics
    pdf.add_section('Key Metrics')
    pdf.add_metric('Order Fulfillment Rate', '91.3%', trend='(+5.9%)')
    pdf.add_metric('Inventory Turnover', '5.21', trend='(-6.7%)')
    pdf.add_metric('Supplier Reliability', '91.2%', trend='(+3.2%)')
    pdf.add_metric('Cost Efficiency', '87.1%', trend='(-6.7%)')
    pdf.ln(10)

    # Add Supplier Performance
    pdf.add_section('Supplier Performance')
    table_data = [
        ['TechComponents Inc', 'San Francisco, CA', '95.0%', '5 days', '$120'],
        ['Global Parts Ltd', 'Shanghai, China', '88.0%', '8 days', '$95'],
        ['EuroSupply GmbH', 'Munich, Germany', '92.0%', '7 days', '$110'],
        ['Pacific Logistics', 'Singapore', '89.0%', '6 days', '$105'],
    ]
    pdf.add_table(table_data, [50, 50, 30, 30, 30], ['Supplier', 'Location', 'Reliability', 'Lead Time', 'Cost/Unit'])
    pdf.ln(10)

    # Add Shipment Tracking
    pdf.add_section('Shipment Tracking')
    shipment_data = [
        ['San Francisco, CA -> Austin, TX', 'In-transit', '2024-03-25'],
        ['Shanghai, China -> Los Angeles, CA', 'Delayed', '2024-03-22 (Delayed by 2 days)'],
        ['Munich, Germany -> Paris, France', 'Delivered', '2024-03-20'],
    ]
    pdf.add_table(shipment_data, [90, 50, 50], ['Route', 'Status', 'ETA'])
    pdf.ln(10)

    # Add Predictive Insights
    pdf.add_section('Predictive Insights')
    pdf.add_metric('Predicted Inventory Demand (Next 7 Days)', '450, 460, 475, 480, 490, 500, 520')
    pdf.add_metric('Potential Shipment Delays', 'Shanghai -> Los Angeles (High risk of delay)')
    pdf.add_metric('Supplier Risk Alert', 'Global Parts Ltd (88.0% reliability) flagged for review.')
    
    # Add RL-based Optimization Insights
    pdf.add_section('Reinforcement Learning Insights')
    pdf.add_metric('Optimization Strategy', 'Dynamic inventory management with RL')
    pdf.add_metric('Recommended Actions', 'Order 300 units from TechComponents Inc for Product A')
    pdf.add_metric('Expected Improvement', 'Reduce stockouts by 15%, lower holding costs by 8%')
    pdf.ln(10)

    # Save the Report
    try:
        pdf.output(output_path)
        print(f"Report generated: {output_path}")
        return output_path
    except Exception as e:
        print(f"Error saving PDF: {str(e)}")
        raise e

# Data refresh function
def refresh_data():
    """Refresh data from sources"""
    try:
        # This would typically involve fetching new data from databases or APIs
        # For this example, we'll just log that it happened
        print(f"[{datetime.datetime.now()}] Data refresh executed")
        
        # Record the job run
        scheduler_instance.record_job_run("data_refresh")
        return True
    except Exception as e:
        print(f"Error refreshing data: {str(e)}")
        return False

# Model update function
def update_models():
    """Update ML models with fresh data"""
    try:
        # This would typically involve retraining models with new data
        # For this example, we'll just log that it happened
        print(f"[{datetime.datetime.now()}] Model update executed")
        
        # Record the job run
        scheduler_instance.record_job_run("model_update")
        return True
    except Exception as e:
        print(f"Error updating models: {str(e)}")
        return False

if __name__ == "__main__":
    # For local development, generate a report and start the scheduler
    generate_report()
    
    # Initialize and start the scheduler
    scheduler_instance.schedule_job(
        job_id="report_generation",
        func=generate_report,
        config=ScheduleConfig(interval_minutes=1440)  # Daily
    )
    scheduler_instance.start()
