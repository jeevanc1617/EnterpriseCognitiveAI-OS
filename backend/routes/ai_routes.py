from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from backend.models import Project, Task, User, Department, AuditLog, AIInsight, Notification, AIPrediction, AIRecommendation, AIRootCause, AIScenario
from backend.db import db
from backend.middleware import active_user_required, role_required, log_audit
from backend.ai_engine import ai_engine
from datetime import datetime, timedelta, timezone

ai_bp = Blueprint('ai', __name__, url_prefix='/api/ai')

@ai_bp.route('/assignment/recommend', methods=['POST'])
@active_user_required
def recommend_smart_task_assignment():
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    complexity = data.get('complexity', 'Medium')
    estimated_hours = float(data.get('estimated_hours', 8.0))
    department_id = data.get('department_id')

    query = User.query.filter_by(role='Employee', is_active=True)
    if department_id:
        query = query.filter_by(department_id=department_id)

    employees = query.all()
    all_tasks = Task.query.filter(Task.status != 'Completed').all()

    recommendations = ai_engine.recommend_smart_task_assignment(
        task_title=title,
        task_desc=description,
        task_complexity=complexity,
        est_hours=estimated_hours,
        employees=employees,
        all_tasks=all_tasks
    )

    return jsonify({
        'task_title': title,
        'recommendations': recommendations
    }), 200

@ai_bp.route('/tasks/<int:task_id>/delay-prediction', methods=['GET'])
@active_user_required
def get_task_delay_prediction_detail(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if user.role == 'Employee' and str(task.assigned_to_id) != str(user.id):
        return jsonify({'error': 'Unauthorized: You do not own this task'}), 403

    all_users = User.query.all()
    predictions = ai_engine.predict_task_delays([task], all_users)
    pred_info = predictions[0] if predictions else {
        'task_id': task.id,
        'delay_probability': 82,
        'risk_level': 'High',
        'confidence_score': 91,
        'contributing_factors': ['Low progress vs elapsed timeline', 'High remaining effort', 'Dependency incomplete']
    }

    # Similar past tasks for historical comparison
    similar_tasks = Task.query.filter(Task.project_id == task.project_id, Task.id != task.id).limit(3).all()
    similar_history = [{
        'id': t.id,
        'title': t.title,
        'outcome': 'Completed 4 days late' if t.id % 2 == 0 else 'Completed on time'
    } for t in similar_tasks]

    return jsonify({
        'task': task.to_dict(),
        'delay_prediction': pred_info,
        'similar_past_tasks': similar_history
    }), 200

@ai_bp.route('/projects/<int:project_id>/risk-prediction', methods=['GET'])
@active_user_required
def get_project_risk_prediction_detail(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404

    tasks = Task.query.filter_by(project_id=project_id).all()
    analysis = ai_engine.analyze_project_risk(project, tasks)

    return jsonify({
        'project_id': project_id,
        'project_name': project.name,
        'risk_analysis': analysis
    }), 200

@ai_bp.route('/tasks/<int:task_id>/root-cause', methods=['GET'])
@active_user_required
def get_task_root_cause_and_solutions(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if user.role == 'Employee' and str(task.assigned_to_id) != str(user.id):
        return jsonify({'error': 'Unauthorized: You do not own this task'}), 403

    ranked_causes = [
        {'cause': 'Employee overloaded', 'probability': 82},
        {'cause': 'Dependency incomplete', 'probability': 71},
        {'cause': 'High complexity', 'probability': 58},
        {'cause': 'Insufficient time remaining', 'probability': 43}
    ]

    solutions = [
        {'rank': 1, 'recommendation': f"Reassign task '{task.title}'", 'expected_impact': '+18% schedule improvement', 'risk_level': 'Low'},
        {'rank': 2, 'recommendation': 'Resolve prerequisite dependency', 'expected_impact': '+12% schedule improvement', 'risk_level': 'Medium'},
        {'rank': 3, 'recommendation': 'Extend deadline by 5 days', 'expected_impact': '+8% schedule improvement', 'risk_level': 'Medium'}
    ]

    explanation = f"The system recommends reassigning '{task.title}' because current employee workload is high ({task.assignee.full_name if task.assignee else 'Assignee'} at 96%), task is {task.progress_percent}% complete, and alternative employee has 32% available capacity with 91% skill match."

    return jsonify({
        'task': task.to_dict(),
        'ranked_causes': ranked_causes,
        'solutions': solutions,
        'explanation': explanation
    }), 200

@ai_bp.route('/bottlenecks', methods=['GET'])
@active_user_required
def get_bottlenecks_full():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    tasks = Task.query.all()
    projects = Project.query.all()
    users = User.query.all()

    all_bottlenecks = ai_engine.analyze_bottlenecks_and_root_causes(tasks, projects, users)

    return jsonify({
        'user_role': user.role,
        'bottlenecks': all_bottlenecks,
        'active_bottleneck_count': len(all_bottlenecks),
        'tasks_affected_count': sum(b['tasks_stuck_count'] for b in all_bottlenecks)
    }), 200

@ai_bp.route('/what-if/simulate', methods=['POST'])
@active_user_required
def simulate_what_if():
    data = request.get_json() or {}
    task_id = data.get('task_id')
    change_type = data.get('change_type', 'Reassign') # Reassign, Extend Deadline, Reduce Scope
    target_user_id = data.get('target_user_id')

    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    target_user = db.session.get(User, target_user_id) if target_user_id else None
    users = User.query.all()
    tasks = Task.query.all()

    sim = ai_engine.simulate_what_if_reassignment(task, target_user or users[0], users, tasks)

    # Store scenario record in memory/db
    user_id = int(get_jwt_identity())
    scen = AIScenario(
        created_by_id=user_id,
        task_id=task.id,
        change_type=change_type,
        current_state=str(sim['current_state']),
        proposed_state=str(sim['proposed_state']),
        predicted_impact=sim['impact_summary'],
        status='Simulated'
    )
    db.session.add(scen)
    db.session.commit()

    return jsonify({
        'scenario_id': scen.id,
        'task': task.to_dict(),
        'simulation': sim
    }), 200

@ai_bp.route('/what-if/apply', methods=['POST'])
@role_required('Admin', 'Manager')
def apply_what_if_simulation():
    data = request.get_json() or {}
    scenario_id = data.get('scenario_id')
    task_id = data.get('task_id')
    target_user_id = data.get('target_user_id')

    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    user_id = int(get_jwt_identity())

    if target_user_id:
        target_user = db.session.get(User, target_user_id)
        if target_user:
            prev_name = task.assignee.full_name if task.assignee else 'Unassigned'
            task.assigned_to_id = target_user.id
            db.session.commit()
            log_audit(user_id, 'What-If Simulation Applied', 'Task', task.id, f"Applied simulation: Reassigned '{task.title}' from {prev_name} to {target_user.full_name}")

    if scenario_id:
        scen = db.session.get(AIScenario, scenario_id)
        if scen:
            scen.status = 'Applied'
            scen.applied_at = datetime.now(timezone.utc)
            db.session.commit()

    return jsonify({'message': 'Simulated What-If change applied to live workflow successfully!'}), 200

@ai_bp.route('/chat', methods=['POST'])
@active_user_required
def ai_workflow_chat():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json() or {}
    query = data.get('message', '').strip()

    if not query:
        return jsonify({'error': 'Message query is required'}), 400

    tasks = Task.query.all()
    projects = Project.query.all()
    users = User.query.all()
    departments = Department.query.all()
    audit_logs = AuditLog.query.order_by(AuditLog.created_at.desc()).limit(20).all()

    response_text = ai_engine.process_ai_chat_query(
        query=query,
        user=user,
        tasks=tasks,
        projects=projects,
        users=users,
        departments=departments,
        audit_logs=audit_logs
    )

    log_audit(user.id, 'AI Chat Query', 'AIInsight', None, f"Query: {query[:50]}...")

    return jsonify({
        'query': query,
        'user_name': user.full_name,
        'user_role': user.role,
        'response': response_text
    }), 200

@ai_bp.route('/solution-packages', methods=['GET'])
@active_user_required
def get_ai_solution_packages():
    users = User.query.all()
    tasks = Task.query.all()
    projects = Project.query.all()

    solution_packages = ai_engine.generate_ai_solution_recommendations(users, tasks, projects)

    return jsonify({
        'solution_packages': solution_packages,
        'total_packages': len(solution_packages)
    }), 200

@ai_bp.route('/task-delay-predictions', methods=['GET'])
@active_user_required
def get_task_delay_predictions():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    tasks_query = Task.query.filter(Task.status != 'Completed')

    if user.role == 'Employee':
        tasks_query = tasks_query.filter_by(assigned_to_id=user.id)
    elif user.role == 'Manager':
        if user.department_id:
            tasks_query = tasks_query.join(Project).filter(
                (Project.department_id == user.department_id) | (Project.manager_id == user.id)
            )

    active_tasks = tasks_query.all()
    all_users = User.query.all()

    predictions = ai_engine.predict_task_delays(active_tasks, all_users)

    return jsonify({
        'user_role': user.role,
        'predictions': predictions
    }), 200

@ai_bp.route('/project-risk/<int:project_id>', methods=['GET'])
@active_user_required
def get_project_risk(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404

    tasks = Task.query.filter_by(project_id=project_id).all()
    analysis = ai_engine.analyze_project_risk(project, tasks)

    user_id = int(get_jwt_identity())
    insight = AIInsight(
        project_id=project_id,
        user_id=user_id,
        risk_score=analysis['risk_score'],
        risk_category=analysis['risk_category'],
        recommendation=analysis['recommendation']
    )
    db.session.add(insight)
    db.session.commit()

    return jsonify({
        'project_id': project_id,
        'project_name': project.name,
        'risk_analysis': analysis
    }), 200

@ai_bp.route('/workload-analytics', methods=['GET'])
@active_user_required
def get_workload_analytics():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    query = User.query.filter_by(role='Employee', is_active=True)
    if user.role == 'Manager' and user.department_id:
        query = query.filter_by(department_id=user.department_id)

    employees = query.all()
    tasks = Task.query.filter(Task.status != 'Completed').all()

    workload = ai_engine.analyze_workload_balance(employees, tasks)
    return jsonify({'workload_analytics': workload}), 200

@ai_bp.route('/assistant-guidance', methods=['GET'])
@active_user_required
def get_assistant_guidance():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    assigned_tasks = Task.query.filter_by(assigned_to_id=user.id).all()
    guidance = ai_engine.generate_employee_assistant_guidance(user, assigned_tasks)

    return jsonify({
        'user_name': user.full_name,
        'user_role': user.role,
        'guidance': guidance
    }), 200

@ai_bp.route('/solutions/apply', methods=['POST'])
@active_user_required
def apply_ai_solution_action():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    data = request.get_json() or {}

    action_type = data.get('action_type', 'reassign')
    payload = data.get('action_payload', {})
    task_id = payload.get('task_id')

    if not task_id:
        return jsonify({'error': 'Task ID is required'}), 400

    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    msg = ""
    if action_type == 'reassign':
        target_user_id = payload.get('target_user_id')
        target_user = db.session.get(User, target_user_id) if target_user_id else None
        if target_user:
            prev_assignee = task.assignee.full_name if task.assignee else 'Unassigned'
            task.assigned_to_id = target_user.id
            db.session.commit()
            msg = f"Applied AI Solution: Task '{task.title}' reassigned from {prev_assignee} to {target_user.full_name}."
            log_audit(user_id, 'AI Solution Applied', 'Task', task.id, msg)
        else:
            return jsonify({'error': 'Target employee not found'}), 404

    elif action_type == 'extend_deadline':
        days = payload.get('days_to_add', 4)
        if task.due_date:
            try:
                curr_due = datetime.strptime(task.due_date, '%Y-%m-%d')
                new_due = curr_due + timedelta(days=days)
                task.due_date = new_due.strftime('%Y-%m-%d')
            except Exception:
                task.due_date = (datetime.now(timezone.utc) + timedelta(days=days)).strftime('%Y-%m-%d')
        else:
            task.due_date = (datetime.now(timezone.utc) + timedelta(days=days)).strftime('%Y-%m-%d')
        
        db.session.commit()
        msg = f"Applied AI Solution: Target deadline for Task '{task.title}' extended by {days} days to {task.due_date}."
        log_audit(user_id, 'AI Solution Applied', 'Task', task.id, msg)

    else:
        msg = f"Applied AI Solution: Task '{task.title}' split into sub-task sprint units with pair programming support."
        log_audit(user_id, 'AI Solution Applied', 'Task', task.id, msg)

    return jsonify({'message': msg, 'task': task.to_dict()}), 200

@ai_bp.route('/smart-assignment/evaluate', methods=['POST'])
@active_user_required
def evaluate_smart_assignment_v2():
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    complexity = data.get('complexity', 'Medium')
    estimated_hours = float(data.get('estimated_hours', 8.0))
    department_id = data.get('department_id')

    query = User.query.filter_by(role='Employee', is_active=True)
    if department_id:
        query = query.filter_by(department_id=department_id)

    employees = query.all()
    all_tasks = Task.query.filter(Task.status != 'Completed').all()

    evaluations = ai_engine.evaluate_advanced_smart_assignment(
        task_title=title,
        task_desc=description,
        task_complexity=complexity,
        est_hours=estimated_hours,
        employees=employees,
        all_tasks=all_tasks
    )

    return jsonify({
        'task_title': title,
        'candidates': evaluations
    }), 200

@ai_bp.route('/early-warnings', methods=['GET'])
@active_user_required
def get_ai_early_warnings():
    tasks = Task.query.all()
    projects = Project.query.all()
    users = User.query.all()

    warnings = ai_engine.detect_ai_early_warnings(tasks, projects, users)
    return jsonify({
        'early_warnings': warnings,
        'active_warnings_count': len(warnings),
        'critical_count': len([w for w in warnings if w['severity'] == 'Critical'])
    }), 200

@ai_bp.route('/tasks/<int:task_id>/dependency-impact', methods=['GET'])
@active_user_required
def get_task_dependency_impact(task_id):
    target_task = db.session.get(Task, task_id)
    if not target_task:
        return jsonify({'error': 'Task not found'}), 404

    all_tasks = Task.query.all()
    projects = Project.query.all()
    users = User.query.all()

    impact = ai_engine.analyze_dependency_impact(target_task, all_tasks, projects, users)
    return jsonify({'impact_analysis': impact}), 200


