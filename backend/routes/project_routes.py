from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from backend.models import Project, Task, User
from backend.db import db
from backend.middleware import role_required, active_user_required, log_audit
from backend.ai_engine import ai_engine

project_bp = Blueprint('projects', __name__, url_prefix='/api/projects')

from sqlalchemy.orm import joinedload, subqueryload

@project_bp.route('', methods=['GET'])
@active_user_required
def get_projects():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    include_archived = request.args.get('include_archived', 'false').lower() == 'true'
    limit = request.args.get('limit', default=200, type=int)
    offset = request.args.get('offset', default=0, type=int)

    query = Project.query.options(
        joinedload(Project.department),
        joinedload(Project.manager),
        subqueryload(Project.tasks)
    )

    if not include_archived:
        query = query.filter_by(is_archived=False)

    if user.role == 'Manager':
        if user.department_id:
            query = query.filter((Project.department_id == user.department_id) | (Project.manager_id == user.id))
        else:
            query = query.filter_by(manager_id=user.id)
    elif user.role == 'Employee':
        assigned_proj_ids = [t.project_id for t in Task.query.filter_by(assigned_to_id=user.id).all() if t.project_id]
        if user.department_id and assigned_proj_ids:
            query = query.filter((Project.department_id == user.department_id) | (Project.id.in_(assigned_proj_ids)))
        elif user.department_id:
            query = query.filter_by(department_id=user.department_id)
        elif assigned_proj_ids:
            query = query.filter(Project.id.in_(assigned_proj_ids))

    if limit:
        query = query.limit(min(limit, 500)).offset(offset)

    projects = query.order_by(Project.created_at.desc()).all()
    project_list = []
    for p in projects:
        p_dict = p.to_dict()
        # Fast risk categorization for list views without running full ML pipelines in loop
        completed_cnt = p_dict.get('completed_task_count', 0)
        total_cnt = p_dict.get('task_count', 0)
        progress = p_dict.get('progress_percent', 0)
        risk_cat = 'High' if (total_cnt > 0 and progress < 40) else ('Medium' if progress < 75 else 'Low')
        p_dict['risk_score'] = round(100 - progress, 2)
        p_dict['risk_category'] = risk_cat
        project_list.append(p_dict)

    return jsonify({'projects': project_list}), 200

@project_bp.route('/<int:project_id>', methods=['GET'])
@active_user_required
def get_project_detail(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404

    p_dict = project.to_dict()
    p_dict['tasks'] = [t.to_dict() for t in project.tasks]
    risk_info = ai_engine.analyze_project_risk(project, project.tasks)
    p_dict['risk_analysis'] = risk_info

    return jsonify({'project': p_dict}), 200

@project_bp.route('', methods=['POST'])
@role_required('Admin', 'Manager')
def create_project():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    description = data.get('description', '').strip()
    department_id = data.get('department_id')
    manager_id = data.get('manager_id')
    status = data.get('status', 'In Progress')
    start_date = data.get('start_date')
    end_date = data.get('end_date')
    budget = float(data.get('budget', 0.0))

    if not name or not department_id:
        return jsonify({'error': 'Project name and department ID are required'}), 400

    if start_date and end_date and start_date >= end_date:
        return jsonify({'error': 'Validation Error: Start Date must be earlier than Target End Date!'}), 400

    user_id = int(get_jwt_identity())

    project = Project(
        name=name,
        description=description,
        department_id=department_id,
        manager_id=manager_id or user_id,
        status=status,
        start_date=start_date,
        end_date=end_date,
        budget=budget,
        is_archived=False
    )
    db.session.add(project)
    db.session.commit()

    # Auto-create project team chat channel
    try:
        from backend.routes.team_chat_routes import _sync_project_chat_channels
        _sync_project_chat_channels()
    except Exception as e:
        print("Project chat channel sync error:", e)

    log_audit(user_id, 'Project Created', 'Project', project.id, f"Created project {project.name}")

    return jsonify({'message': 'Project created successfully', 'project': project.to_dict()}), 201

@project_bp.route('/<int:project_id>', methods=['PUT'])
@role_required('Admin', 'Manager')
def update_project(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404

    data = request.get_json() or {}
    if 'name' in data:
        project.name = data['name'].strip()
    if 'description' in data:
        project.description = data['description'].strip()
    if 'department_id' in data:
        project.department_id = data['department_id']
    if 'manager_id' in data:
        project.manager_id = data['manager_id'] if data['manager_id'] else None
    if 'status' in data:
        project.status = data['status']
        if project.status == 'Archived':
            project.is_archived = True
    if 'start_date' in data:
        project.start_date = data['start_date']
    if 'end_date' in data:
        project.end_date = data['end_date']
    if 'budget' in data:
        project.budget = float(data['budget'])
    if 'is_archived' in data:
        project.is_archived = bool(data['is_archived'])

    db.session.commit()

    user_id = int(get_jwt_identity())
    log_audit(user_id, 'Project Updated', 'Project', project.id, f"Updated project {project.name}")

    return jsonify({'message': 'Project updated successfully', 'project': project.to_dict()}), 200

@project_bp.route('/<int:project_id>/status', methods=['PATCH'])
@role_required('Admin', 'Manager')
def update_project_status(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404

    data = request.get_json() or {}
    new_status = data.get('status', project.status)
    prev_status = project.status

    project.status = new_status
    if new_status == 'Archived':
        project.is_archived = True

    db.session.commit()

    user_id = int(get_jwt_identity())
    log_audit(user_id, 'Project Status Changed', 'Project', project.id, f"Project status changed from {prev_status} to {new_status}", previous_value=prev_status, new_value=new_status)

    return jsonify({'message': 'Project status updated successfully', 'project': project.to_dict()}), 200

@project_bp.route('/<int:project_id>/archive', methods=['PATCH'])
@role_required('Admin', 'Manager')
def archive_project(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404

    project.is_archived = not project.is_archived
    if project.is_archived:
        project.status = 'Archived'
    else:
        project.status = 'In Progress'

    db.session.commit()

    user_id = int(get_jwt_identity())
    action = 'Archived' if project.is_archived else 'Unarchived'
    log_audit(user_id, f'Project {action}', 'Project', project.id, f"{action} project {project.name}")

    return jsonify({'message': f'Project has been {action.lower()}', 'project': project.to_dict()}), 200

# ----------------------------------------------------
# PROJECT MEMBERS API
# ----------------------------------------------------
@project_bp.route('/<int:project_id>/members', methods=['GET'])
@active_user_required
def get_project_members(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404

    tasks = Task.query.filter_by(project_id=project_id).all()
    assigned_ids = set([t.assigned_to_id for t in tasks if t.assigned_to_id])

    members_query = User.query.filter((User.id.in_(assigned_ids)) | (User.department_id == project.department_id))
    members = members_query.all()

    return jsonify({'members': [m.to_dict() for m in members]}), 200

@project_bp.route('/<int:project_id>/members', methods=['POST'])
@role_required('Admin', 'Manager')
def add_project_member(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404

    data = request.get_json() or {}
    employee_id = data.get('employee_id')
    user = db.session.get(User, employee_id)
    if not user:
        return jsonify({'error': 'Employee not found'}), 404

    user_id = int(get_jwt_identity())
    log_audit(user_id, 'Project Member Added', 'Project', project.id, f"Added employee {user.full_name} to project {project.name}")

    return jsonify({'message': f'Added {user.full_name} to project team', 'member': user.to_dict()}), 201

@project_bp.route('/<int:project_id>', methods=['DELETE'])
@role_required('Admin', 'Manager')
def delete_project(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404

    user_id = int(get_jwt_identity())
    log_audit(user_id, 'Project Deleted', 'Project', project.id, f"Deleted project {project.name}")

    db.session.delete(project)
    db.session.commit()

    return jsonify({'message': 'Project deleted successfully'}), 200
