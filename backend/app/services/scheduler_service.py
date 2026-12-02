"""
SchedulerService: Daily, Weekly, and Monthly automated report generation
and email distribution powered by APScheduler.
"""
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger

from app.core.database import get_db, utc_now_iso
from app.dao.daos import AuditDAO, ScheduleDAO
from app.services.email_service import EmailService
from app.services.report_service import ReportService


def compute_next_run_iso(frequency: str, run_time: str = "08:00", day_of_week: str = "monday", day_of_month: int = 1) -> str:
    now = datetime.now(timezone.utc)
    hour, minute = [int(x) for x in run_time.split(":")]
    candidate = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    if frequency == "daily":
        if candidate <= now:
            candidate += timedelta(days=1)
    elif frequency == "weekly":
        days = {"monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3, "friday": 4, "saturday": 5, "sunday": 6}
        target_wd = days.get((day_of_week or "monday").lower(), 0)
        delta_days = (target_wd - now.weekday()) % 7
        candidate += timedelta(days=delta_days)
        if candidate <= now:
            candidate += timedelta(days=7)
    else:
        dom = min(max(1, int(day_of_month or 1)), 28)
        candidate = candidate.replace(day=dom)
        if candidate <= now:
            month = candidate.month + 1
            year = candidate.year + (1 if month > 12 else 0)
            month = 1 if month > 12 else month
            candidate = candidate.replace(year=year, month=month, day=dom)
    return candidate.isoformat()


class SchedulerService:
    def __init__(self):
        self.scheduler = BackgroundScheduler(timezone="UTC")
        self.schedule_dao = ScheduleDAO()
        self.audit_dao = AuditDAO()
        self.report_service = ReportService()
        self.email_service = EmailService()
        self._started = False

    def start(self) -> None:
        if not self._started:
            self.scheduler.start()
            self._started = True
            self.sync_all_jobs()

    def shutdown(self) -> None:
        if self._started:
            self.scheduler.shutdown(wait=False)
            self._started = False

    def sync_all_jobs(self) -> None:
        db = get_db()
        active_schedules = db.select("schedules", {"is_active": True})
        for sched in active_schedules:
            self.register_job(sched)

    def register_job(self, sched: Dict[str, Any]) -> None:
        job_id = f"sched_{sched['id']}"
        if self.scheduler.get_job(job_id):
            self.scheduler.remove_job(job_id)
        if not sched.get("is_active", True):
            return

        hour, minute = [int(x) for x in (sched.get("run_time") or "08:00").split(":")]
        freq = sched.get("frequency", "weekly")
        if freq == "daily":
            trigger = CronTrigger(hour=hour, minute=minute)
        elif freq == "weekly":
            dow_map = {"monday": "mon", "tuesday": "tue", "wednesday": "wed", "thursday": "thu", "friday": "fri", "saturday": "sat", "sunday": "sun"}
            dow = dow_map.get((sched.get("day_of_week") or "monday").lower(), "mon")
            trigger = CronTrigger(day_of_week=dow, hour=hour, minute=minute)
        else:
            dom = min(max(1, int(sched.get("day_of_month") or 1)), 28)
            trigger = CronTrigger(day=dom, hour=hour, minute=minute)

        self.scheduler.add_job(
            self.execute_schedule,
            trigger=trigger,
            id=job_id,
            args=[sched["id"], sched["organization_id"]],
            replace_existing=True,
        )

    def remove_job(self, schedule_id: str) -> None:
        job_id = f"sched_{schedule_id}"
        if self.scheduler.get_job(job_id):
            self.scheduler.remove_job(job_id)

    def execute_schedule(self, schedule_id: str, organization_id: str, triggered_by: Optional[str] = None) -> Dict[str, Any]:
        sched = self.schedule_dao.get_by_id(schedule_id, organization_id)
        if not sched:
            raise ValueError("Schedule not found.")

        try:
            report = self.report_service.generate_report(
                organization_id=organization_id,
                dataset_id=sched["dataset_id"],
                title=sched["report_title"],
                report_type=sched.get("report_type", "performance"),
                fmt=sched.get("format", "pdf"),
                template_id=sched.get("template_id"),
                created_by=triggered_by or sched.get("created_by"),
                include_ai_summary=bool(sched.get("include_ai_summary", True)),
            )

            recipients = sched.get("recipients") or []
            email_logs = []
            if recipients:
                email_logs = self.email_service.send_report_email(
                    organization_id=organization_id,
                    report_id=report["id"],
                    recipients=recipients,
                    schedule_id=schedule_id,
                    user_id=triggered_by,
                )

            next_run = compute_next_run_iso(
                sched["frequency"],
                sched.get("run_time", "08:00"),
                sched.get("day_of_week", "monday"),
                sched.get("day_of_month", 1),
            )
            self.schedule_dao.update_by_id(
                schedule_id,
                organization_id,
                {
                    "last_run_at": utc_now_iso(),
                    "next_run_at": next_run,
                    "last_status": "completed",
                },
            )
            self.audit_dao.log(
                organization_id=organization_id,
                action="schedule_executed",
                resource_type="schedule",
                resource_id=schedule_id,
                user_id=triggered_by,
                level="success",
                details={"report_id": report["id"], "emails_sent": len(email_logs)},
            )
            return {"schedule_id": schedule_id, "report": report, "email_logs": email_logs}
        except Exception as exc:
            self.schedule_dao.update_by_id(
                schedule_id,
                organization_id,
                {"last_run_at": utc_now_iso(), "last_status": "failed"},
            )
            self.audit_dao.log(
                organization_id=organization_id,
                action="schedule_failed",
                resource_type="schedule",
                resource_id=schedule_id,
                user_id=triggered_by,
                level="error",
                details={"error": str(exc)},
            )
            raise


_scheduler_instance: Optional[SchedulerService] = None


def get_scheduler_service() -> SchedulerService:
    global _scheduler_instance
    if _scheduler_instance is None:
        _scheduler_instance = SchedulerService()
    return _scheduler_instance
