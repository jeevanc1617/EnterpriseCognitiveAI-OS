from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity
from backend.models import User, Task, Project, Department, AuditLog, AIInsight
from backend.middleware import active_user_required, role_required
from backend.ai_engine import ai_engine
import pandas as pd

report_bp = Blueprint('reports', __name__, url_prefix='/api/reports')

@report_bp.route('/admin', methods=['GET'])
@role_required('Admin', 'Manager')
def get_admin_reports():
    """
    Admin & Manager Reports: Organization, Employee, Department, Project, System Activity
    """
    users = User.query.all()
    tasks = Task.query.all()
    projects = Project.query.all()
    departments = Department.query.all()
    audit_logs = AuditLog.query.order_by(AuditLog.created_at.desc()).all()

    active_users = sum(1 for u in users if u.is_active)
    employees = [u for u in users if u.role == 'Employee']

    # 1. Organization Report
    org_report = {
        'total_users': len(users),
        'active_users': active_users,
        'deactivated_users': len(users) - active_users,
        'role_breakdown': {
            'Admin': sum(1 for u in users if u.role == 'Admin'),
            'Manager': sum(1 for u in users if u.role == 'Manager'),
            'Employee': len(employees)
        }
    }

    # 2. Employee Report
    skills_list = [u.skills for u in employees if u.skills]
    emp_report = {
        'total_employees': len(employees),
        'available_count': sum(1 for u in employees if u.availability == 'Available'),
        'busy_count': sum(1 for u in employees if u.availability == 'Busy'),
        'on_leave_count': sum(1 for u in employees if u.availability == 'On Leave'),
        'skills_summary': list(set([s.strip() for sk in skills_list for s in sk.split(',') if s.strip()]))
    }

    # 3. Department Report
    dept_report = [{
        'id': d.id,
        'name': d.name,
        'manager_name': d.manager.full_name if d.manager else 'Rahul Sharma',
        'member_count': len(d.members) if d.members else 0
    } for d in departments]

    # 4. Project Report
    proj_report = {
        'total_projects': len(projects),
        'in_progress': sum(1 for p in projects if p.status == 'In Progress'),
        'completed': sum(1 for p in projects if p.status == 'Completed'),
        'total_budget': sum(p.budget or 0 for p in projects),
        'avg_progress_percent': int(sum(p.to_dict()['progress_percent'] for p in projects) / len(projects)) if projects else 0
    }

    # 5. System Activity Report
    system_report = {
        'total_audit_events': len(audit_logs),
        'recent_events': [l.to_dict() for l in audit_logs[:10]]
    }

    return jsonify({
        'organization_report': org_report,
        'employee_report': emp_report,
        'department_report': dept_report,
        'project_report': proj_report,
        'system_activity_report': system_report
    }), 200

@report_bp.route('/manager', methods=['GET'])
@role_required('Admin', 'Manager')
def get_manager_reports():
    """
    Manager Reports: Project Performance, Task Performance, Employee Workload, Delay Statistics, Risk Statistics, AI Recommendations
    """
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)

    projects_query = Project.query
    if user.role == 'Manager' and user.department_id:
        projects_query = projects_query.filter((Project.department_id == user.department_id) | (Project.manager_id == user.id))
    projects = projects_query.all()

    tasks = Task.query.all()
    users = User.query.all()

    # 1. Project Performance
    project_perf = [{
        'id': p.id,
        'name': p.name,
        'status': p.status,
        'progress_percent': p.to_dict()['progress_percent'],
        'task_count': len(p.tasks)
    } for p in projects]

    # 2. Task Performance & Velocity
    total_est = sum(t.estimated_hours or 8.0 for t in tasks)
    total_act = sum(t.actual_hours or 0.0 for t in tasks)
    task_perf = {
        'total_tasks': len(tasks),
        'completed_tasks': sum(1 for t in tasks if t.status == 'Completed'),
        'in_progress_tasks': sum(1 for t in tasks if t.status == 'In Progress'),
        'estimated_vs_actual_ratio': round(total_act / total_est, 2) if total_est > 0 else 1.0
    }

    # 3. Employee Workload
    workload = ai_engine.analyze_workload_balance(users, tasks)

    # 4. Delay Statistics
    delays = ai_engine.predict_task_delays([t for t in tasks if t.status != 'Completed'], users)
    high_delays = [d for d in delays if d['delay_probability'] >= 60]

    # 5. Risk Statistics
    risk_stats = {'High': 0, 'Medium': 0, 'Low': 0}
    for p in projects:
        analysis = ai_engine.analyze_project_risk(p, p.tasks)
        risk_stats[analysis['risk_category']] = risk_stats.get(analysis['risk_category'], 0) + 1

    # 6. AI Recommendation Results
    solution_packages = ai_engine.generate_ai_solution_recommendations(users, tasks, projects)

    return jsonify({
        'project_performance': project_perf,
        'task_performance': task_perf,
        'employee_workload': workload,
        'delay_statistics': {
            'high_delay_task_count': len(high_delays),
            'predictions': delays
        },
        'risk_statistics': risk_stats,
        'ai_recommendation_results': solution_packages
    }), 200

@report_bp.route('/employee', methods=['GET'])
@active_user_required
def get_employee_reports():
    """
    Employee Reports: Personal Task Report, Personal Workload, Task Completion History
    """
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)

    emp_tasks = Task.query.filter_by(assigned_to_id=user.id).all()
    active_tasks = [t for t in emp_tasks if t.status != 'Completed']
    completed_tasks = [t for t in emp_tasks if t.status == 'Completed']

    # 1. Personal Task Report
    task_report = {
        'total_assigned_tasks': len(emp_tasks),
        'active_tasks_count': len(active_tasks),
        'completed_tasks_count': len(completed_tasks),
        'status_breakdown': {
            'Pending': sum(1 for t in emp_tasks if t.status == 'Pending'),
            'In Progress': sum(1 for t in emp_tasks if t.status == 'In Progress'),
            'Under Review': sum(1 for t in emp_tasks if t.status == 'Under Review'),
            'Completed': len(completed_tasks),
            'Blocked': sum(1 for t in emp_tasks if t.status == 'Blocked')
        }
    }

    # 2. Personal Workload Report
    total_est_hrs = sum(t.estimated_hours or 8.0 for t in active_tasks)
    workload_report = {
        'assigned_active_hours': total_est_hrs,
        'available_hours_capacity': 40.0,
        'workload_percent': round((total_est_hrs / 40.0) * 100, 1),
        'workload_status': 'Overloaded' if total_est_hrs > 40 else ('Normal' if total_est_hrs >= 15 else 'Underloaded')
    }

    # 3. Task Completion History
    completion_history = [{
        'id': t.id,
        'title': t.title,
        'project_name': t.project.name if t.project else None,
        'estimated_hours': t.estimated_hours,
        'actual_hours': t.actual_hours,
        'completed_at': t.updated_at.isoformat() if t.updated_at else None
    } for t in completed_tasks]

    return jsonify({
        'personal_task_report': task_report,
        'personal_workload': workload_report,
        'task_completion_history': completion_history
    }), 200
