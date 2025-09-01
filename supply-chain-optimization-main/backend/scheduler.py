import os
import time
import logging
import threading
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List, Callable
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger
from apscheduler.jobstores.memory import MemoryJobStore
from pydantic import BaseModel

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger('supply_chain_scheduler')

# Define scheduler configuration models
class ScheduleConfig(BaseModel):
    enabled: bool = True
    interval_minutes: int = 1440  # Default to daily (24 hours)
    start_time: Optional[str] = None  # Format: "HH:MM" in 24-hour format
    days_of_week: Optional[List[str]] = None  # e.g., ["mon", "wed", "fri"]

class SchedulerSettings(BaseModel):
    report_generation: ScheduleConfig = ScheduleConfig()
    data_refresh: ScheduleConfig = ScheduleConfig(interval_minutes=60)  # Default hourly
    model_update: ScheduleConfig = ScheduleConfig(interval_minutes=10080)  # Default weekly

# Singleton scheduler class
class SupplyChainScheduler:
    _instance = None
    _lock = threading.Lock()
    
    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(SupplyChainScheduler, cls).__new__(cls)
                cls._instance._initialized = False
            return cls._instance
    
    def __init__(self):
        if self._initialized:
            return
            
        self.scheduler = BackgroundScheduler(
            jobstores={'default': MemoryJobStore()},
            daemon=True
        )
        self.settings = SchedulerSettings()
        self.jobs = {}
        self._initialized = True
        self._running = False
        self._last_run = {}
        
    def start(self):
        """Start the scheduler if it's not already running"""
        if not self._running:
            self.scheduler.start()
            self._running = True
            logger.info("Supply Chain Scheduler started")
    
    def shutdown(self):
        """Shutdown the scheduler"""
        if self._running:
            self.scheduler.shutdown()
            self._running = False
            logger.info("Supply Chain Scheduler shutdown")
    
    def _create_trigger(self, config: ScheduleConfig) -> Any:
        """Create a trigger based on the provided configuration"""
        if config.days_of_week and config.start_time:
            # Create a cron trigger for specific days and time
            hour, minute = map(int, config.start_time.split(':'))
            return CronTrigger(
                day_of_week=','.join(config.days_of_week),
                hour=hour,
                minute=minute
            )
        elif config.start_time:
            # Create a cron trigger for daily at specific time
            hour, minute = map(int, config.start_time.split(':'))
            return CronTrigger(hour=hour, minute=minute)
        else:
            # Create an interval trigger
            return IntervalTrigger(minutes=config.interval_minutes)
    
    def schedule_job(self, job_id: str, func: Callable, config: ScheduleConfig, **kwargs):
        """Schedule a job with the given configuration"""
        if not config.enabled:
            logger.info(f"Job {job_id} is disabled, skipping scheduling")
            return
        
        # Remove existing job if it exists
        if job_id in self.jobs:
            self.scheduler.remove_job(job_id)
            logger.info(f"Removed existing job {job_id}")
        
        # Create trigger based on config
        trigger = self._create_trigger(config)
        
        # Add the job to the scheduler
        self.scheduler.add_job(
            func=func,
            trigger=trigger,
            id=job_id,
            kwargs=kwargs,
            replace_existing=True
        )
        
        job = self.scheduler.get_job(job_id)
        self.jobs[job_id] = {
            'config': config,
            'last_run': None,
            'next_run': job.next_run_time if hasattr(job, 'next_run_time') else None
        }
        
        logger.info(f"Scheduled job {job_id} with next run at {self.jobs[job_id]['next_run']}")
    
    def update_settings(self, new_settings: SchedulerSettings):
        """Update scheduler settings and reschedule jobs"""
        self.settings = new_settings
        logger.info("Scheduler settings updated")
        
        # Reschedule jobs with new settings
        self._reschedule_jobs()
    
    def _reschedule_jobs(self):
        """Reschedule all jobs based on current settings"""
        # This method would be called when settings are updated
        # Implementation depends on what jobs are registered
        pass
    
    def get_job_status(self, job_id: str) -> Dict[str, Any]:
        """Get the status of a specific job"""
        if job_id not in self.jobs:
            return {'status': 'not_found'}
        
        job = self.scheduler.get_job(job_id)
        if not job:
            return {'status': 'not_scheduled'}
        
        return {
            'status': 'scheduled',
            'last_run': self.jobs[job_id]['last_run'],
            'next_run': job.next_run_time,
            'config': self.jobs[job_id]['config'].dict()
        }
    
    def get_all_job_status(self) -> Dict[str, Dict[str, Any]]:
        """Get status of all scheduled jobs"""
        result = {}
        for job_id in self.jobs:
            result[job_id] = self.get_job_status(job_id)
        return result
    
    def run_job_now(self, job_id: str) -> bool:
        """Run a specific job immediately"""
        if job_id not in self.jobs:
            logger.error(f"Job {job_id} not found")
            return False
        
        job = self.scheduler.get_job(job_id)
        if not job:
            logger.error(f"Job {job_id} exists in jobs dict but not in scheduler")
            return False
        
        logger.info(f"Running job {job_id} immediately")
        job.func(*job.args, **job.kwargs)
        self.jobs[job_id]['last_run'] = datetime.now()
        return True
    
    def record_job_run(self, job_id: str):
        """Record that a job has been run"""
        if job_id in self.jobs:
            self.jobs[job_id]['last_run'] = datetime.now()
            logger.info(f"Recorded run of job {job_id} at {self.jobs[job_id]['last_run']}")

# Create a singleton instance
scheduler_instance = SupplyChainScheduler()