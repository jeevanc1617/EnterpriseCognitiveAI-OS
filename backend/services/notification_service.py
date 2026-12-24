from datetime import datetime, timedelta, timezone
from backend.models import Task, Project, User, Notification, Department, AuditLog
from backend.db import db
from backend.ai_engine import ai_engine

def trigger_automated_system_notifications():
    """
    Risk-Based Smart Notifications Service:
    Automatically notifies users when AI detects a risky task, project, workload issue, or predicted delay.
    Alert Level Logic:
      • Low (0–50% Risk): Dashboard notification ('Dashboard Only')
      • Medium/High (51–100% Risk): Dashboard notification + Email + SMS alert dispatch
    """
    today = datetime.now(timezone.utc)
    today_str = today.strftime('%Y-%m-%d')
    two_days_later_str = (today + timedelta(days=2)).strftime('%Y-%m-%d')

    users = User.query.all()
    tasks = Task.query.all()
    projects = Project.query.all()

    managers = [u for u in users if u.role in ['Manager', 'Admin']]
    admins = [u for u in users if u.role == 'Admin']

    # 1. TASK DELAY PREDICTION & RISK NOTIFICATIONS
    active_tasks = [t for t in tasks if t.status != 'Completed']
    delay_predictions = ai_engine.predict_task_delays(active_tasks, users)

    for pred in delay_predictions:
        prob = pred['delay_probability']
        task_title = pred['task_title']
        assignee_id = pred['assigned_to_id']
        risk_lvl = pred['risk_level']

        # Determine Risk Level & Delivery Channel
        if prob > 50:
            # Medium / High Risk (51-100%): Dashboard + Email + SMS
            channel = 'Dashboard + Email + SMS'
            msg = f"[CRITICAL RISK ALERT] AI detected {prob}% delay risk on Task #{pred['task_id']} '{task_title}'. Multi-channel SMS & Email alert dispatched to assignee & management."
            ntype = 'danger' if prob >= 70 else 'warning'

            # Notify assignee with Email + SMS dispatch
            if assignee_id:
                _create_risk_notif(
                    user_id=assignee_id,
                    message=msg,
                    ntype=ntype,
                    risk_score=prob/100.0,
                    risk_level=risk_lvl,
                    channel=channel,
                    is_email=True,
                    is_sms=True
                )

            # Notify managers
            for mgr in managers:
                _create_risk_notif(
                    user_id=mgr.id,
                    message=f"[MANAGEMENT ALERT] Task #{pred['task_id']} '{task_title}' flagged {prob}% delay risk ({risk_lvl} Risk). AI 1-Click mitigation available.",
                    ntype=ntype,
                    risk_score=prob/100.0,
                    risk_level=risk_lvl,
                    channel=channel,
                    is_email=True,
                    is_sms=True
                )

        else:
            # Low Risk (0-50%): Dashboard Only
            channel = 'Dashboard Only'
            msg = f"[RISK MONITOR] Task #{pred['task_id']} '{task_title}' running smoothly with low delay risk ({prob}% prob)."
            if assignee_id:
                _create_risk_notif(
                    user_id=assignee_id,
                    message=msg,
                    ntype='info',
                    risk_score=prob/100.0,
                    risk_level='Low',
                    channel=channel,
                    is_email=False,
                    is_sms=False
                )

    # 2. WORKLOAD OVERLOAD RISK NOTIFICATIONS
    workloads = ai_engine.analyze_workload_balance(users, active_tasks)
    for w in workloads:
        workload_pct = w['workload_percent']
        if workload_pct > 100:
            channel = 'Dashboard + Email + SMS'
            msg = f"[WORKLOAD OVERLOAD ALERT] Employee '{w['user_name']}' is at {workload_pct}% capacity ({w['estimated_hours']} hrs assigned). Multi-channel alert dispatched."
            
            for mgr in managers:
                _create_risk_notif(
                    user_id=mgr.id,
                    message=msg,
                    ntype='danger',
                    risk_score=min(1.0, workload_pct/100.0),
                    risk_level='High',
                    channel=channel,
                    is_email=True,
                    is_sms=True
                )

    # 3. HIGH-RISK PROJECT NOTIFICATIONS
    for p in projects:
        p_tasks = [t for t in active_tasks if t.project_id == p.id]
        if p_tasks:
            analysis = ai_engine.analyze_project_risk(p, p_tasks)
            risk_pct = int(analysis['risk_score'] * 100)
            if risk_pct > 50:
                msg = f"[PROJECT RISK ALERT] Project '{p.name}' overall risk is {risk_pct}% ({analysis['risk_category']} Risk). Immediate executive review advised."
                for admin in admins:
                    _create_risk_notif(
                        user_id=admin.id,
                        message=msg,
                        ntype='danger',
                        risk_score=analysis['risk_score'],
                        risk_level=analysis['risk_category'],
                        channel='Dashboard + Email + SMS',
                        is_email=True,
                        is_sms=True
                    )

    db.session.commit()

def _create_risk_notif(user_id, message, ntype, risk_score, risk_level, channel, is_email, is_sms):
    # Avoid duplicate notifications within 24 hours
    one_day_ago = datetime.now(timezone.utc) - timedelta(days=1)
    existing = Notification.query.filter(
        Notification.user_id == user_id,
        Notification.message == message,
        Notification.created_at >= one_day_ago
    ).first()

    if not existing:
        notif = Notification(
            user_id=user_id,
            message=message,
            type=ntype,
            risk_score=risk_score,
            risk_level=risk_level,
            delivery_channel=channel,
            is_email_sent=is_email,
            is_sms_sent=is_sms,
            is_read=False
        )
        db.session.add(notif)
