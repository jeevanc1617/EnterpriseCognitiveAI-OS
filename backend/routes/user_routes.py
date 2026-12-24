from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash
from flask_jwt_extended import get_jwt_identity
from backend.models import User, Department, Task, AuditLog, EmployeePerformanceRecord, Notification
from backend.db import db
from backend.middleware import role_required, active_user_required, log_audit
from sqlalchemy.orm import joinedload

user_bp = Blueprint('users', __name__, url_prefix='/api/users')
emp_bp = Blueprint('employees', __name__, url_prefix='/api/employees')

@user_bp.route('', methods=['GET'])
@active_user_required
def get_users():
    current_user_id = int(get_jwt_identity())
    current_user = db.session.get(User, current_user_id)

    role_filter = request.args.get('role')
    department_id = request.args.get('department_id')
    limit = request.args.get('limit', default=200, type=int)
    offset = request.args.get('offset', default=0, type=int)

    query = User.query.options(joinedload(User.department))

    if role_filter:
        query = query.filter_by(role=role_filter)

    if department_id:
        query = query.filter_by(department_id=department_id)

    if current_user.role == 'Manager':
        query = query.filter(User.role != 'Admin')

    if limit:
        query = query.limit(min(limit, 500)).offset(offset)

    users = query.order_by(User.full_name).all()
    return jsonify({'users': [u.to_dict() for u in users]}), 200
    @user_bp.route('', methods=['POST'])
@active_user_required
def create_user():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    full_name = (data.get('full_name') or '').strip()

    if not email or not password or not full_name:
        return jsonify({'error': 'email, password, and full_name are required'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'User with this email already exists'}), 409

    user = User(
        email=email,
        full_name=full_name,
        role=data.get('role') or 'Employee',
        job_title=data.get('job_title'),
        phone=data.get('phone'),
        department_id=data.get('department_id'),
        is_active=data.get('is_active', True),
    )
    if hasattr(user, 'password_hash'):
        user.password_hash = generate_password_hash(password)
    if hasattr(user, 'modules_access'):
        user.modules_access = data.get('modules_access')
    if hasattr(user, 'skills'):
        user.skills = data.get('skills')

    db.session.add(user)
    db.session.commit()
    return jsonify({'user': user.to_dict()}), 201

@user_bp.route('/<int:user_id>', methods=['PUT'])
@role_required('Admin')
def update_user(user_id):
    admin_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json() or {}
    prev_val = f"Role:{user.role}, Dept:{user.department_id}, Active:{user.is_active}"

    if 'full_name' in data:
        user.full_name = data['full_name'].strip()
    if 'email' in data:
        user.email = data['email'].strip().lower()
    if 'role' in data:
        user.role = data['role']
    if 'department_id' in data:
        user.department_id = data['department_id'] if data['department_id'] else None
    if 'is_active' in data:
        user.is_active = bool(data['is_active'])

    db.session.commit()
    log_audit(admin_id, 'User Profile Updated', 'User', user.id, f"Updated user {user.email}", previous_value=prev_val)

    return jsonify({'message': 'User updated successfully', 'user': user.to_dict()}), 200

@user_bp.route('/<int:user_id>/toggle-status', methods=['PATCH'])
@role_required('Admin')
def toggle_user_status(user_id):
    admin_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    user.is_active = not user.is_active
    user.status_state = 'Active' if user.is_active else 'Inactive'
    db.session.commit()

    action = 'Activated' if user.is_active else 'Deactivated'
    log_audit(admin_id, f'User {action}', 'User', user.id, f"{action} account for {user.email}")

    return jsonify({'message': f'User account has been {action.lower()}', 'user': user.to_dict()}), 200

# ----------------------------------------------------
# EMPLOYEE MANAGEMENT API ENDPOINTS
# ----------------------------------------------------
@emp_bp.route('', methods=['GET'])
@active_user_required
def get_employees():
    department_id = request.args.get('department_id')
    limit = request.args.get('limit', default=200, type=int)
    offset = request.args.get('offset', default=0, type=int)
    query = User.query.options(joinedload(User.department)).filter_by(role='Employee')

    if department_id:
        query = query.filter_by(department_id=department_id)

    if limit:
        query = query.limit(min(limit, 500)).offset(offset)

    employees = query.order_by(User.full_name).all()
    return jsonify({'employees': [e.to_dict() for e in employees]}), 200

@emp_bp.route('/<int:employee_id>', methods=['GET'])
@active_user_required
def get_employee_detail(employee_id):
    employee = User.query.options(joinedload(User.department), joinedload(User.assigned_tasks)).filter_by(id=employee_id).first()
    if not employee:
        return jsonify({'error': 'Employee not found'}), 404

    assigned_tasks = [t.to_dict() for t in employee.assigned_tasks]
    perf_records = EmployeePerformanceRecord.query.filter_by(user_id=employee_id).order_by(EmployeePerformanceRecord.created_at.desc()).all()
    emp_dict = employee.to_dict()
    emp_dict['assigned_tasks'] = assigned_tasks
    emp_dict['performance_records'] = [p.to_dict() for p in perf_records]

    return jsonify({'employee': emp_dict}), 200

@emp_bp.route('/<int:employee_id>/performance', methods=['GET'])
@active_user_required
def get_employee_performance(employee_id):
    employee = db.session.get(User, employee_id)
    if not employee:
        return jsonify({'error': 'Employee not found'}), 404
    records = EmployeePerformanceRecord.query.filter_by(user_id=employee_id).order_by(EmployeePerformanceRecord.created_at.desc()).all()
    return jsonify({'performance_records': [r.to_dict() for r in records]}), 200

@emp_bp.route('/<int:employee_id>/performance-action', methods=['POST'])
@role_required('Admin', 'Manager')
def issue_employee_performance_action(employee_id):
    employee = db.session.get(User, employee_id)
    if not employee:
        return jsonify({'error': 'Employee not found'}), 404

    manager_id = int(get_jwt_identity())
    data = request.get_json() or {}
    event_type = (data.get('event_type') or 'Warning Issued').strip()
    severity = (data.get('severity') or ('Critical' if 'Review' in event_type else 'Warning')).strip()
    notes = (data.get('notes') or '').strip()
    task_id = data.get('task_id')

    if not notes:
        return jsonify({'error': 'Action notes/reason are required'}), 400

    record = EmployeePerformanceRecord(
        user_id=employee.id,
        task_id=int(task_id) if task_id else None,
        issued_by_id=manager_id,
        event_type=event_type,
        severity=severity,
        notes=notes,
        status='Open'
    )
    db.session.add(record)

    db.session.add(Notification(
        user_id=employee.id,
        message=f"[MANAGER ACTION: {event_type}] {notes}",
        type='warning',
        risk_score=0.8,
        risk_level='High',
        delivery_channel='Dashboard + Email + SMS',
        is_email_sent=True,
        is_sms_sent=True,
        is_read=False
    ))
    db.session.commit()

    log_audit(manager_id, f'Employee {event_type}', 'User', employee.id, f"{event_type} for {employee.full_name}: {notes}")

    return jsonify({
        'message': f"{event_type} recorded for {employee.full_name}",
        'performance_record': record.to_dict()
    }), 201
