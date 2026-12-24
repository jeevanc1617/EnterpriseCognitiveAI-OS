from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from backend.models import Department, User, AuditLog
from backend.db import db
from backend.middleware import role_required, active_user_required, log_audit
from sqlalchemy.orm import joinedload, subqueryload

dept_bp = Blueprint('departments', __name__, url_prefix='/api/departments')

@dept_bp.route('', methods=['GET'])
@active_user_required
def get_departments():
    limit = request.args.get('limit', default=200, type=int)
    offset = request.args.get('offset', default=0, type=int)

    query = Department.query.options(
        joinedload(Department.manager),
        joinedload(Department.deputy_manager),
        subqueryload(Department.members)
    ).order_by(Department.name)

    if limit:
        query = query.limit(min(limit, 500)).offset(offset)

    departments = query.all()

    return jsonify({'departments': [d.to_dict() for d in departments]}), 200

@dept_bp.route('/<int:dept_id>', methods=['GET'])
@active_user_required
def get_department_details(dept_id):
    dept = Department.query.options(
        joinedload(Department.manager),
        joinedload(Department.deputy_manager),
        subqueryload(Department.members)
    ).filter_by(id=dept_id).first()

    if not dept:
        return jsonify({'error': 'Department not found'}), 404

    return jsonify({'department': dept.to_dict()}), 200

@dept_bp.route('', methods=['POST'])
@role_required('Admin')
def create_department():
    admin_id = int(get_jwt_identity())
    data = request.get_json() or {}

    name = data.get('name', '').strip()
    code = data.get('code', '').strip().upper() or name[:3].upper()
    description = data.get('description', '').strip()
    manager_id = data.get('manager_id')
    deputy_manager_id = data.get('deputy_manager_id')

    if not name:
        return jsonify({'error': 'Department name is required'}), 400

    if Department.query.filter_by(name=name).first():
        return jsonify({'error': 'A department with this name already exists'}), 400

    dept = Department(
        name=name,
        code=code,
        description=description,
        manager_id=manager_id or None,
        deputy_manager_id=deputy_manager_id or None,
        is_active=True
    )

    db.session.add(dept)
    db.session.commit()

    log_audit(admin_id, 'Department Created', 'Department', dept.id, f"Created department {dept.name}")

    return jsonify({'message': 'Department created successfully', 'department': dept.to_dict()}), 201
