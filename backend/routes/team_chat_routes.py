from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from backend.models import Team, TeamMember, TeamMessage, User, Notification, Project, Task
from backend.db import db
from backend.middleware import role_required, active_user_required, log_audit

team_chat_bp = Blueprint('teams', __name__, url_prefix='/api/teams')


def _sync_project_chat_channels():
    """Ensure every active Project has a project-scoped Team Chat channel."""
    projects = Project.query.filter_by(is_archived=False).all()
    if not projects:
        return

    existing_by_project = {t.project_id: t for t in Team.query.filter(Team.project_id.isnot(None)).all()}
    existing_names = {t.name for t in Team.query.all()}
    changed = False

    for proj in projects:
        if proj.id in existing_by_project:
            continue
        base_name = f"Project: {proj.name}"[:115]
        channel_name = base_name if base_name not in existing_names else f"Project #{proj.id}: {proj.name}"[:115]
        if channel_name in existing_names:
            continue

        team = Team(
            name=channel_name,
            description=proj.description or f"Project collaboration channel for {proj.name}",
            department_id=proj.department_id,
            project_id=proj.id,
            created_by_id=proj.manager_id
        )
        db.session.add(team)
        db.session.flush()
        existing_names.add(channel_name)

        member_ids = set()
        if proj.manager_id:
            member_ids.add(proj.manager_id)
        for t in (proj.tasks or []):
            if t.assigned_to_id:
                member_ids.add(t.assigned_to_id)
        if proj.department_id:
            dept_users = User.query.filter_by(department_id=proj.department_id, is_active=True).all()
            for du in dept_users:
                member_ids.add(du.id)

        for uid in member_ids:
            db.session.add(TeamMember(team_id=team.id, user_id=uid))

        if member_ids:
            sender_id = proj.manager_id or next(iter(member_ids))
            db.session.add(TeamMessage(
                team_id=team.id,
                sender_id=sender_id,
                message=f"Project chat channel created for '{proj.name}'. Team members can collaborate here."
            ))
        changed = True

    if changed:
        db.session.commit()


def _user_can_access_team(user, team):
    """Authorize user access cleanly for general, department, and project teams."""
    if not user or not team:
        return False
    if (user.role or '').strip().lower() == 'admin':
        return True

    if TeamMember.query.filter_by(team_id=team.id, user_id=user.id).first():
        return True

    if team.project_id:
        proj = db.session.get(Project, team.project_id)
        if proj:
            if proj.manager_id and str(proj.manager_id) == str(user.id):
                return True
            if proj.department_id and user.department_id and str(proj.department_id) == str(user.department_id):
                return True
            has_task = Task.query.filter_by(project_id=proj.id, assigned_to_id=user.id).first()
            if has_task:
                return True

    if team.department_id and user.department_id and str(team.department_id) == str(user.department_id):
        return True

    return False


@team_chat_bp.route('', methods=['GET'])
@active_user_required
def get_teams():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({'error': 'User not found'}), 404

    _sync_project_chat_channels()

    all_teams = Team.query.order_by(Team.created_at.desc()).all()
    if (user.role or '').strip().lower() == 'admin':
        teams = all_teams
    else:
        teams = [t for t in all_teams if _user_can_access_team(user, t)]

    return jsonify({'teams': [t.to_dict() for t in teams]}), 200


@team_chat_bp.route('/<int:team_id>', methods=['GET'])
@active_user_required
def get_team_detail(team_id):
    team = db.session.get(Team, team_id)
    if not team:
        return jsonify({'error': 'Team not found'}), 404

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not _user_can_access_team(user, team):
        return jsonify({'error': 'Access denied to this team channel'}), 403

    return jsonify({'team': team.to_dict()}), 200


@team_chat_bp.route('', methods=['POST'])
@role_required('Admin', 'Manager')
def create_team():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    description = data.get('description', '').strip()
    department_id = data.get('department_id')
    project_id = data.get('project_id')
    member_ids = data.get('member_ids', [])

    if not name:
        return jsonify({'error': 'Team Name is required'}), 400

    if Team.query.filter_by(name=name).first():
        return jsonify({'error': 'A team with this name already exists'}), 400

    creator_id = int(get_jwt_identity())

    team = Team(
        name=name,
        description=description,
        department_id=int(department_id) if department_id else None,
        project_id=int(project_id) if project_id else None,
        created_by_id=creator_id
    )
    db.session.add(team)
    db.session.commit()

    all_member_ids = set([int(uid) for uid in member_ids if str(uid).isdigit()])
    all_member_ids.add(creator_id)

    for uid in all_member_ids:
        tm = TeamMember(team_id=team.id, user_id=uid)
        db.session.add(tm)

    welcome_msg = TeamMessage(
        team_id=team.id,
        sender_id=creator_id,
        message=f"Welcome to #{name}! Team chat channel created."
    )
    db.session.add(welcome_msg)
    db.session.commit()

    log_audit(creator_id, 'Team Created', 'Team', team.id, f"Created team channel {team.name} with {len(all_member_ids)} members")

    return jsonify({'message': 'Team created successfully', 'team': team.to_dict()}), 201


@team_chat_bp.route('/<int:team_id>/members', methods=['POST'])
@role_required('Admin', 'Manager')
def add_team_members(team_id):
    team = db.session.get(Team, team_id)
    if not team:
        return jsonify({'error': 'Team not found'}), 404

    data = request.get_json() or {}
    member_ids = data.get('member_ids', [])

    actor_id = int(get_jwt_identity())
    existing_uids = set([m.user_id for m in team.members])

    added_count = 0
    for uid in member_ids:
        uid = int(uid)
        if uid not in existing_uids:
            tm = TeamMember(team_id=team.id, user_id=uid)
            db.session.add(tm)
            added_count += 1

    db.session.commit()
    log_audit(actor_id, 'Team Members Added', 'Team', team.id, f"Added {added_count} members to team {team.name}")

    return jsonify({'message': f'Added {added_count} members to team', 'team': team.to_dict()}), 200


@team_chat_bp.route('/<int:team_id>/members/<int:user_id>', methods=['DELETE'])
@role_required('Admin', 'Manager')
def remove_team_member(team_id, user_id):
    team = db.session.get(Team, team_id)
    if not team:
        return jsonify({'error': 'Team not found'}), 404

    member_rec = TeamMember.query.filter_by(team_id=team_id, user_id=user_id).first()
    if not member_rec:
        return jsonify({'error': 'User is not a member of this team'}), 404

    db.session.delete(member_rec)
    db.session.commit()

    actor_id = int(get_jwt_identity())
    log_audit(actor_id, 'Team Member Removed', 'Team', team.id, f"Removed user ID {user_id} from team {team.name}")

    return jsonify({'message': 'Team member removed successfully'}), 200


@team_chat_bp.route('/<int:team_id>/messages', methods=['GET'])
@active_user_required
def get_team_messages(team_id):
    team = db.session.get(Team, team_id)
    if not team:
        return jsonify({'error': 'Team not found'}), 404

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not _user_can_access_team(user, team):
        return jsonify({'error': 'Access denied. You are not authorized for this project team channel.'}), 403

    messages = TeamMessage.query.filter_by(team_id=team_id).order_by(TeamMessage.created_at.asc()).all()
    return jsonify({'messages': [m.to_dict() for m in messages]}), 200


@team_chat_bp.route('/<int:team_id>/messages', methods=['POST'])
@active_user_required
def send_team_message(team_id):
    team = db.session.get(Team, team_id)
    if not team:
        return jsonify({'error': 'Team not found'}), 404

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not _user_can_access_team(user, team):
        return jsonify({'error': 'Access denied. You are not authorized for this project team channel.'}), 403

    data = request.get_json() or {}
    message_text = data.get('message', '').strip()

    if not message_text:
        return jsonify({'error': 'Message content cannot be empty'}), 400

    msg = TeamMessage(
        team_id=team.id,
        sender_id=user_id,
        message=message_text
    )
    db.session.add(msg)
    db.session.commit()

    return jsonify({'message': 'Message sent', 'chat_message': msg.to_dict()}), 201
