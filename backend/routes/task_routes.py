from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from backend.models import (
    Task, Project, User, Notification, TaskProgress,
    TaskComment, TaskAttachment, TaskDependency,
    TaskReassignment, EmployeePerformanceRecord
)
from backend.db import db
from backend.middleware import active_user_required, role_required, log_audit
from backend.ai_engine import ai_engine
from datetime import datetime, timedelta, timezone

task_bp = Blueprint('tasks', __name__, url_prefix='/api/tasks')

def check_circular_dependency(task_id, new_parent_id):
    """
    Graph Cycle Detection (DFS):
    Ensures that setting task_id -> new_parent_id does not introduce a circular loop.
    Returns True if cycle detected, False otherwise.
    """
    if not new_parent_id or not task_id:
        return False
    if int(task_id) == int(new_parent_id):
        return True # Self dependency

    curr = db.session.get(Task, new_parent_id)
    visited = set()
    while curr:
        if curr.id == int(task_id):
            return True # Cycle detected!
        if curr.id in visited:
            break
        visited.add(curr.id)
        curr = curr.prerequisite_task if curr.parent_task_id else None

    return False

from sqlalchemy.orm import joinedload

@task_bp.route('', methods=['GET'])
@active_user_required
def get_tasks():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    project_id = request.args.get('project_id')
    assigned_to_id = request.args.get('assigned_to_id')
    status_filter = request.args.get('status')
    limit = request.args.get('limit', default=200, type=int)
    offset = request.args.get('offset', default=0, type=int)

    query = Task.query.options(joinedload(Task.project), joinedload(Task.assignee))

    if project_id:
        query = query.filter_by(project_id=project_id)
    if assigned_to_id:
        query = query.filter_by(assigned_to_id=assigned_to_id)
    if status_filter:
        query = query.filter_by(status=status_filter)

    if user.role == 'Employee' and not project_id:
        query = query.filter_by(assigned_to_id=user.id)

    if limit:
        query = query.limit(min(limit, 500)).offset(offset)

    tasks = query.order_by(Task.due_date.asc(), Task.created_at.desc()).all()
    return jsonify({'tasks': [t.to_dict() for t in tasks]}), 200

@task_bp.route('/<int:task_id>', methods=['GET'])
@active_user_required
def get_task_detail(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    return jsonify({'task': task.to_dict()}), 200

@task_bp.route('/<int:task_id>/dependency-chain', methods=['GET'])
@active_user_required
def get_task_dependency_chain(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    prerequisite = task.prerequisite_task.to_dict() if task.prerequisite_task else None
    dependent_children = [t.to_dict() for t in task.dependent_tasks]

    return jsonify({
        'task': task.to_dict(),
        'prerequisite_task': prerequisite,
        'dependent_child_tasks': dependent_children,
        'is_blocked': task.to_dict()['is_blocked_by_dependency']
    }), 200

@task_bp.route('', methods=['POST'])
@role_required('Admin', 'Manager')
def create_task():
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    project_id = data.get('project_id')
    assigned_to_id = data.get('assigned_to_id')
    priority = data.get('priority', 'Medium')
    complexity = data.get('complexity', 'Medium')
    estimated_hours = float(data.get('estimated_hours', 8.0))
    start_date = data.get('start_date')
    due_date = data.get('due_date') or data.get('deadline')
    parent_task_id = data.get('parent_task_id')

    if not title or not project_id:
        return jsonify({'error': 'Task title and project ID are required'}), 400

    if start_date and due_date and start_date >= due_date:
        return jsonify({'error': 'Validation Error: Start Date must be earlier than Deadline!'}), 400

    creator_id = int(get_jwt_identity())

    if parent_task_id:
        parent = db.session.get(Task, parent_task_id)
        if not parent or str(parent.project_id) != str(project_id):
            return jsonify({'error': 'Prerequisite task must exist in the same project'}), 400

    task = Task(
        title=title,
        description=description,
        project_id=project_id,
        assigned_to_id=assigned_to_id if assigned_to_id else None,
        created_by_id=creator_id,
        parent_task_id=parent_task_id if parent_task_id else None,
        status='Pending',
        priority=priority,
        complexity=complexity,
        progress_percent=0,
        estimated_hours=estimated_hours,
        start_date=start_date,
        due_date=due_date
    )
    db.session.add(task)
    db.session.commit()

    if assigned_to_id:
        notif = Notification(
            user_id=assigned_to_id,
            message=f"You have been assigned a new task: '{title}' (Priority: {priority}, Complexity: {complexity})",
            type='info'
        )
        db.session.add(notif)
        db.session.commit()

    log_audit(creator_id, 'Task Created', 'Task', task.id, f"Created task '{title}' with complexity {complexity}")

    return jsonify({'message': 'Task created successfully', 'task': task.to_dict()}), 201

@task_bp.route('/<int:task_id>', methods=['PUT'])
@active_user_required
def update_task(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    data = request.get_json() or {}

    if user.role == 'Employee' and str(task.assigned_to_id) != str(user_id):
        return jsonify({'error': 'You can only update tasks assigned to yourself'}), 403

    old_status = task.status

    if user.role in ['Admin', 'Manager']:
        if 'title' in data:
            task.title = data['title'].strip()
        if 'description' in data:
            task.description = data['description'].strip()
        if 'project_id' in data:
            task.project_id = data['project_id']
        if 'assigned_to_id' in data:
            prev_assignee = task.assigned_to_id
            task.assigned_to_id = data['assigned_to_id'] if data['assigned_to_id'] else None
            if task.assigned_to_id and str(task.assigned_to_id) != str(prev_assignee):
                notif = Notification(
                    user_id=task.assigned_to_id,
                    message=f"Task '{task.title}' has been assigned to you.",
                    type='info'
                )
                db.session.add(notif)
        if 'priority' in data:
            task.priority = data['priority']
        if 'complexity' in data:
            task.complexity = data['complexity']
        if 'parent_task_id' in data:
            parent_id = data['parent_task_id']
            if parent_id and check_circular_dependency(task.id, parent_id):
                return jsonify({'error': 'Validation Error: Circular dependency detected between tasks!'}), 400
            task.parent_task_id = parent_id if parent_id else None
        if 'estimated_hours' in data:
            task.estimated_hours = float(data['estimated_hours'])
        if 'due_date' in data:
            task.due_date = data['due_date']

    if 'status' in data:
        task.status = data['status']
        if task.status == 'Completed':
            task.progress_percent = 100
            task.completed_at = datetime.now(timezone.utc)
    if 'progress_percent' in data:
        task.progress_percent = min(100, max(0, int(data['progress_percent'])))
        if task.progress_percent == 100 and task.status != 'Completed':
            task.status = 'Completed'
            task.completed_at = datetime.now(timezone.utc)
    if 'actual_hours' in data:
        task.actual_hours = float(data['actual_hours'])

    db.session.commit()

    if old_status != task.status and user.role == 'Employee' and task.created_by_id:
        notif = Notification(
            user_id=task.created_by_id,
            message=f"Employee {user.full_name} updated task '{task.title}' status to {task.status} ({task.progress_percent}%)",
            type='success' if task.status == 'Completed' else 'info'
        )
        db.session.add(notif)
        db.session.commit()

    log_audit(user_id, 'Task Updated', 'Task', task.id, f"Updated task '{task.title}' status to {task.status}")

    return jsonify({'message': 'Task updated successfully', 'task': task.to_dict()}), 200

# ----------------------------------------------------
# TASK COMPLETION FLOW (POST /api/tasks/{id}/complete)
# ----------------------------------------------------
@task_bp.route('/<int:task_id>/complete', methods=['POST'])
@active_user_required
def complete_task_flow(task_id):
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    task = db.session.get(Task, task_id)

    if not task:
        return jsonify({'error': 'Task not found'}), 404

    if user.role == 'Employee' and str(task.assigned_to_id) != str(user_id):
        return jsonify({'error': 'Unauthorized: You do not own this task'}), 403

    data = request.get_json() or {}
    logged_hours = float(data.get('actual_hours', task.actual_hours or 0.0))

    prev_status = task.status
    prev_pct = task.progress_percent

    task.progress_percent = 100
    task.status = 'Completed'
    task.actual_hours = logged_hours
    task.completed_at = datetime.now(timezone.utc)

    prog_entry = TaskProgress(
        task_id=task.id,
        progress_percentage=100,
        actual_hours=logged_hours,
        comment='Task marked complete via Task Completion Flow',
        updated_by_id=user_id
    )
    db.session.add(prog_entry)
    db.session.commit()

    # Notify Manager / Creator
    if task.created_by_id and str(task.created_by_id) != str(user_id):
        notif = Notification(
            user_id=task.created_by_id,
            message=f"Task Completed: '{task.title}' completed by {user.full_name} ({logged_hours} hrs logged)",
            type='success'
        )
        db.session.add(notif)

    if task.project and task.project.manager_id and str(task.project.manager_id) != str(user_id):
        notif = Notification(
            user_id=task.project.manager_id,
            message=f"Project Task Delivered: '{task.title}' marked 100% complete by {user.full_name}",
            type='success'
        )
        db.session.add(notif)

    db.session.commit()

    log_audit(user_id, 'Task Completed Flow', 'Task', task.id, f"Completed task '{task.title}' (100% progress, {logged_hours} hrs)", previous_value=f"{prev_pct}% ({prev_status})", new_value="100% (Completed)")

    return jsonify({'message': 'Task completion flow processed successfully', 'task': task.to_dict()}), 200

# ----------------------------------------------------
# TASK PROGRESS UPDATE FLOW (PATCH /api/tasks/{id}/progress)
# ----------------------------------------------------
@task_bp.route('/<int:task_id>/progress', methods=['PATCH', 'POST'])
@active_user_required
def record_task_progress(task_id):
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    if user.role == 'Employee' and str(task.assigned_to_id) != str(user_id):
        return jsonify({'error': 'Unauthorized: You do not own this task'}), 403

    data = request.get_json() or {}
    pct = int(data.get('progress_percent', task.progress_percent))
    actual = float(data.get('actual_hours', task.actual_hours or 0.0))
    comment = data.get('comment', 'Progress update')

    if pct < 0 or pct > 100:
        return jsonify({'error': 'Validation Error: Progress must be between 0 and 100'}), 400

    prev_pct = task.progress_percent
    task.progress_percent = pct
    task.actual_hours = actual
    if task.progress_percent == 100:
        task.status = 'Completed'
        task.completed_at = datetime.now(timezone.utc)

    prog_entry = TaskProgress(
        task_id=task.id,
        progress_percentage=task.progress_percent,
        actual_hours=task.actual_hours,
        comment=comment,
        updated_by_id=user_id
    )
    db.session.add(prog_entry)
    db.session.commit()

    log_audit(user_id, 'Task Progress Logged', 'Task', task.id, f"Progress updated to {task.progress_percent}% ({task.actual_hours} hrs)", previous_value=f"{prev_pct}%", new_value=f"{pct}%")
    return jsonify({'message': 'Progress recorded successfully', 'task': task.to_dict()}), 200

@task_bp.route('/<int:task_id>/progress-history', methods=['GET'])
@active_user_required
def get_task_progress_history(task_id):
    entries = TaskProgress.query.filter_by(task_id=task_id).order_by(TaskProgress.created_at.asc()).all()
    return jsonify({'progress_history': [e.to_dict() for e in entries]}), 200

# ----------------------------------------------------
# TASK COMMENTS & ACTIVITY ROUTES
# ----------------------------------------------------
@task_bp.route('/<int:task_id>/comments', methods=['GET'])
@active_user_required
def get_task_comments(task_id):
    comments = TaskComment.query.filter_by(task_id=task_id).order_by(TaskComment.created_at.asc()).all()
    return jsonify({'comments': [c.to_dict() for c in comments]}), 200

@task_bp.route('/<int:task_id>/comments', methods=['POST'])
@active_user_required
def add_task_comment(task_id):
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    text = data.get('comment', '').strip()
    if not text:
        return jsonify({'error': 'Comment text required'}), 400

    comment = TaskComment(
        task_id=task_id,
        user_id=user_id,
        comment=text
    )
    db.session.add(comment)
    db.session.commit()

    log_audit(user_id, 'Task Comment Added', 'Task', task_id, f"Added comment: {text[:30]}...")
    return jsonify({'message': 'Comment added', 'comment': comment.to_dict()}), 201

# ----------------------------------------------------
# TASK ATTACHMENTS ROUTES
# ----------------------------------------------------
@task_bp.route('/<int:task_id>/attachments', methods=['GET'])
@active_user_required
def get_task_attachments(task_id):
    atts = TaskAttachment.query.filter_by(task_id=task_id).order_by(TaskAttachment.created_at.desc()).all()
    return jsonify({'attachments': [a.to_dict() for a in atts]}), 200

@task_bp.route('/<int:task_id>/attachments', methods=['POST'])
@active_user_required
def upload_task_attachment(task_id):
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    name = data.get('file_name', 'API_Spec.pdf')
    path = data.get('file_path', '/uploads/API_Spec.pdf')
    size = data.get('file_size', '2.4 MB')

    att = TaskAttachment(
        task_id=task_id,
        uploaded_by_id=user_id,
        file_name=name,
        file_path=path,
        file_size=size
    )
    db.session.add(att)
    db.session.commit()

    log_audit(user_id, 'Attachment Uploaded', 'Task', task_id, f"Uploaded file '{name}'")
    return jsonify({'message': 'Attachment uploaded', 'attachment': att.to_dict()}), 201

@task_bp.route('/<int:task_id>/cancel', methods=['PATCH'])
@role_required('Admin', 'Manager')
def cancel_task(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    task.status = 'Cancelled'
    db.session.commit()

    user_id = int(get_jwt_identity())
    log_audit(user_id, 'Task Cancelled', 'Task', task.id, f"Cancelled task '{task.title}'")

    return jsonify({'message': 'Task cancelled successfully', 'task': task.to_dict()}), 200

@task_bp.route('/<int:task_id>', methods=['DELETE'])
@role_required('Admin', 'Manager')
def delete_task(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    user_id = int(get_jwt_identity())
    log_audit(user_id, 'Task Deleted', 'Task', task.id, f"Deleted task '{task.title}'")

    db.session.delete(task)
    db.session.commit()

    return jsonify({'message': 'Task deleted successfully'}), 200


# ----------------------------------------------------
# DEADLINE DELAY DETECTION & MANAGER ALERTS
# ----------------------------------------------------
def detect_and_alert_delayed_tasks(notify_managers=True):
    """Detect active tasks past due_date and dispatch deduplicated alerts to Managers."""
    today_date = datetime.now(timezone.utc).date()
    today_str = today_date.strftime('%Y-%m-%d')

    incomplete_tasks = Task.query.options(
        joinedload(Task.project),
        joinedload(Task.assignee)
    ).filter(Task.status.notin_(['Completed', 'Cancelled'])).all()

    delayed_tasks = []
    alerts_dispatched = 0
    one_day_ago = datetime.now(timezone.utc) - timedelta(days=1)

    managers_cache = None

    for t in incomplete_tasks:
        if not t.due_date:
            continue
        try:
            due_dt = datetime.strptime(str(t.due_date)[:10], '%Y-%m-%d').date()
        except Exception:
            continue

        if due_dt < today_date:
            delay_days = (today_date - due_dt).days
            t_dict = t.to_dict()
            t_dict['is_delayed'] = True
            t_dict['delay_days'] = delay_days
            delayed_tasks.append(t_dict)

            if notify_managers:
                assignee_name = t.assignee.full_name if t.assignee else 'Unassigned'
                msg = (
                    f"[DELAY ALERT] Task #{t.id} '{t.title}' assigned to {assignee_name} "
                    f"missed deadline ({t.due_date}) by {delay_days} day(s). "
                    f"Reassignment & review recommended."
                )

                recipient_ids = set()
                if t.project and t.project.manager_id:
                    recipient_ids.add(t.project.manager_id)
                if t.project and t.project.department and t.project.department.manager_id:
                    recipient_ids.add(t.project.department.manager_id)
                if t.created_by_id:
                    creator = db.session.get(User, t.created_by_id)
                    if creator and creator.role in ('Admin', 'Manager'):
                        recipient_ids.add(creator.id)

                if not recipient_ids:
                    if managers_cache is None:
                        managers_cache = User.query.filter(User.role.in_(['Manager', 'Admin']), User.is_active == True).all()
                    for mgr in managers_cache:
                        recipient_ids.add(mgr.id)

                for rid in recipient_ids:
                    existing = Notification.query.filter(
                        Notification.user_id == rid,
                        Notification.message.like(f"%Task #{t.id} '{t.title}'%missed deadline%"),
                        Notification.created_at >= one_day_ago
                    ).first()
                    if not existing:
                        db.session.add(Notification(
                            user_id=rid,
                            message=msg,
                            type='danger',
                            risk_score=0.9,
                            risk_level='High',
                            delivery_channel='Dashboard + Email + SMS',
                            is_email_sent=True,
                            is_sms_sent=True,
                            is_read=False
                        ))
                        alerts_dispatched += 1

    if alerts_dispatched > 0:
        db.session.commit()

    return delayed_tasks, alerts_dispatched


@task_bp.route('/delayed', methods=['GET'])
@active_user_required
def get_delayed_tasks():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    delayed_tasks, alerts_dispatched = detect_and_alert_delayed_tasks(notify_managers=True)

    if user.role == 'Employee':
        delayed_tasks = [t for t in delayed_tasks if str(t.get('assigned_to_id')) == str(user.id)]

    return jsonify({
        'delayed_tasks': delayed_tasks,
        'delayed_count': len(delayed_tasks),
        'alerts_dispatched': alerts_dispatched
    }), 200


@task_bp.route('/check-delays', methods=['POST'])
@role_required('Admin', 'Manager')
def trigger_delay_check():
    user_id = int(get_jwt_identity())
    delayed_tasks, alerts_dispatched = detect_and_alert_delayed_tasks(notify_managers=True)
    log_audit(user_id, 'Deadline Delay Scan Executed', 'Task', None, f"Detected {len(delayed_tasks)} delayed task(s); dispatched {alerts_dispatched} manager alert(s)")
    return jsonify({
        'message': f"Delay scan complete: {len(delayed_tasks)} delayed task(s) detected, {alerts_dispatched} manager alert(s) dispatched.",
        'delayed_tasks': delayed_tasks,
        'delayed_count': len(delayed_tasks),
        'alerts_dispatched': alerts_dispatched
    }), 200


# ----------------------------------------------------
# TASK REASSIGNMENT & CANDIDATE MATCHING
# ----------------------------------------------------
@task_bp.route('/<int:task_id>/reassignment-candidates', methods=['GET'])
@role_required('Admin', 'Manager')
def get_reassignment_candidates(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    employees = User.query.filter_by(role='Employee', is_active=True).all()
    candidates_pool = [e for e in employees if str(e.id) != str(task.assigned_to_id)]
    if not candidates_pool:
        candidates_pool = employees

    all_active_tasks = Task.query.filter(Task.status.notin_(['Completed', 'Cancelled'])).all()

    evaluations = ai_engine.evaluate_advanced_smart_assignment(
        task_title=task.title,
        task_desc=task.description or '',
        task_complexity=task.complexity or 'Medium',
        est_hours=task.estimated_hours or 8.0,
        employees=candidates_pool,
        all_tasks=all_active_tasks
    )

    emp_map = {e.id: e for e in candidates_pool}
    for cand in evaluations:
        emp = emp_map.get(cand['employee_id'])
        cand['availability'] = emp.availability if emp else 'Available'
        cand['skills'] = emp.skills if emp else ''
        cand['email'] = emp.email if emp else ''

    return jsonify({
        'task': task.to_dict(),
        'candidates': evaluations
    }), 200


@task_bp.route('/<int:task_id>/reassign', methods=['POST'])
@role_required('Admin', 'Manager')
def reassign_task_workflow(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    manager_id = int(get_jwt_identity())
    manager = db.session.get(User, manager_id)
    data = request.get_json() or {}

    new_assignee_id = data.get('new_assignee_id')
    reason = (data.get('reason') or '').strip()
    prev_emp_status = (data.get('previous_employee_status') or '').strip()
    manager_action = (data.get('manager_action') or 'None').strip()
    manager_action_notes = (data.get('manager_action_notes') or '').strip()
    new_due_date = (data.get('new_due_date') or '').strip()

    if not new_assignee_id:
        return jsonify({'error': 'Please select a new employee to reassign this task'}), 400
    if not reason:
        return jsonify({'error': 'Please enter a reason for task reassignment'}), 400

    new_assignee = db.session.get(User, int(new_assignee_id))
    if not new_assignee or not new_assignee.is_active:
        return jsonify({'error': 'Selected target employee not found or inactive'}), 404

    prev_assignee_id = task.assigned_to_id
    prev_assignee = db.session.get(User, prev_assignee_id) if prev_assignee_id else None
    prev_assignee_name = prev_assignee.full_name if prev_assignee else 'Unassigned'

    if prev_assignee_id and str(prev_assignee_id) == str(new_assignee.id):
        return jsonify({'error': 'New assignee must be different from the current assignee'}), 400

    t_dict_before = task.to_dict()
    was_delayed = bool(t_dict_before.get('is_delayed'))
    delay_days = int(t_dict_before.get('delay_days') or 0)

    if not prev_emp_status:
        prev_emp_status = f"Missed Deadline ({delay_days}d delay)" if was_delayed else "Workload Rebalanced"

    # 1. Record TaskReassignment entry
    reassignment = TaskReassignment(
        task_id=task.id,
        project_id=task.project_id,
        previous_assignee_id=prev_assignee_id,
        new_assignee_id=new_assignee.id,
        reassigned_by_id=manager_id,
        reason=reason,
        was_delayed=was_delayed,
        delay_days=delay_days,
        previous_employee_status=prev_emp_status,
        manager_action=manager_action,
        manager_action_notes=manager_action_notes
    )
    db.session.add(reassignment)

    # 2. Update Task Assignment & optional updated deadline
    task.assigned_to_id = new_assignee.id
    if new_due_date:
        task.due_date = new_due_date
    if task.status in ('Pending', 'Delayed'):
        task.status = 'In Progress'

    # 3. Record Previous Employee Performance/Status & Manager Action
    perf_record = None
    if prev_assignee_id:
        event_type = 'Deadline Missed' if was_delayed else 'Task Reassigned'
        severity = 'Warning' if was_delayed else 'Info'
        if manager_action in ('Warning Issued', 'Performance Review Scheduled'):
            event_type = manager_action
            severity = 'Critical' if manager_action == 'Performance Review Scheduled' else 'Warning'

        perf_notes = (
            f"Task '{task.title}' reassigned to {new_assignee.full_name}. "
            f"Status: {prev_emp_status}. Reason: {reason}."
        )
        if manager_action_notes:
            perf_notes += f" Manager Notes: {manager_action_notes}"

        perf_record = EmployeePerformanceRecord(
            user_id=prev_assignee_id,
            task_id=task.id,
            issued_by_id=manager_id,
            event_type=event_type,
            severity=severity,
            notes=perf_notes,
            status='Open'
        )
        db.session.add(perf_record)

        # Notify previous employee if warning or performance review was issued
        if manager_action in ('Warning Issued', 'Performance Review Scheduled'):
            db.session.add(Notification(
                user_id=prev_assignee_id,
                message=(
                    f"[MANAGER ACTION: {manager_action}] Task #{task.id} '{task.title}' was reassigned "
                    f"({prev_emp_status}). Reason: {reason}. {manager_action_notes}"
                ).strip(),
                type='warning',
                risk_score=0.75 if manager_action == 'Warning Issued' else 0.85,
                risk_level='High',
                delivery_channel='Dashboard + Email + SMS',
                is_email_sent=True,
                is_sms_sent=True,
                is_read=False
            ))

    # 4. Notify New Employee about the reassigned task
    project_name = task.project.name if task.project else 'Assigned Project'
    db.session.add(Notification(
        user_id=new_assignee.id,
        message=(
            f"[TASK REASSIGNED TO YOU] You have been assigned Task #{task.id} '{task.title}' "
            f"(Project: {project_name}, Priority: {task.priority}, Due: {task.due_date or 'TBD'}). "
            f"Reassigned by {manager.full_name if manager else 'Manager'}. Reason: {reason}."
        ),
        type='info',
        risk_score=0.45 if not was_delayed else 0.75,
        risk_level='High' if was_delayed else 'Low',
        delivery_channel='Dashboard + Email + SMS' if was_delayed else 'Dashboard Only',
        is_email_sent=bool(was_delayed),
        is_sms_sent=bool(was_delayed),
        is_read=False
    ))

    db.session.commit()

    log_audit(
        manager_id,
        'Task Reassigned',
        'Task',
        task.id,
        f"Reassigned '{task.title}' from {prev_assignee_name} to {new_assignee.full_name}. Reason: {reason}. Manager Action: {manager_action}",
        previous_value=f"{prev_assignee_name} ({prev_emp_status})",
        new_value=f"{new_assignee.full_name} (Action: {manager_action})"
    )

    return jsonify({
        'message': f"Task '{task.title}' successfully reassigned to {new_assignee.full_name}!",
        'task': task.to_dict(),
        'reassignment': reassignment.to_dict(),
        'performance_record': perf_record.to_dict() if perf_record else None
    }), 200


@task_bp.route('/<int:task_id>/reassignments', methods=['GET'])
@active_user_required
def get_task_reassignment_history(task_id):
    history = TaskReassignment.query.filter_by(task_id=task_id).order_by(TaskReassignment.created_at.desc()).all()
    return jsonify({'reassignments': [r.to_dict() for r in history]}), 200


@task_bp.route('/reassignments', methods=['GET'])
@role_required('Admin', 'Manager')
def get_all_reassignments():
    limit = request.args.get('limit', default=50, type=int)
    history = TaskReassignment.query.order_by(TaskReassignment.created_at.desc()).limit(limit).all()
    return jsonify({'reassignments': [r.to_dict() for r in history]}), 200

