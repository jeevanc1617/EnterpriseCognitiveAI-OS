from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from backend.models import User, Notification
from backend.db import db
from backend.middleware import role_required, active_user_required, log_audit

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        log_audit(user.id if user else None, 'Failed Login Attempt', 'User', user.id if user else None, f"Failed login attempt for {email}")
        return jsonify({'error': 'Invalid email or password'}), 401

    if not user.is_active:
        return jsonify({'error': 'Your account has been deactivated. Please contact your system Administrator.'}), 403

    user.last_login = datetime.now(timezone.utc)
    db.session.commit()

    # Generate JWT Token with user ID as identity string
    access_token = create_access_token(identity=str(user.id))

    log_audit(user.id, 'User Login', 'User', user.id, f"User {user.email} ({user.role}) logged in successfully")

    role_norm = (user.role or 'Employee').strip()
    return jsonify({
        'message': 'Login successful',
        'access_token': access_token,
        'redirect_to': '/dashboard',
        'role': role_norm,
        'user': user.to_dict()
    }), 200

@auth_bp.route('/register', methods=['POST'])
@role_required('Admin')
def register():
    """
    Admin-controlled user registration. Only Admins can register new users.
    """
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    full_name = data.get('full_name', '').strip()
    role = data.get('role', 'Employee') # Admin, Manager, Employee
    department_id = data.get('department_id')

    if not email or not password or not full_name:
        return jsonify({'error': 'Email, password, and full name are required'}), 400

    if role not in ['Admin', 'Manager', 'Employee']:
        return jsonify({'error': 'Role must be Admin, Manager, or Employee'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'A user with this email address already exists'}), 400

    new_user = User(
        email=email,
        full_name=full_name,
        role=role,
        department_id=department_id,
        is_active=True
    )
    new_user.set_password(password)

    db.session.add(new_user)
    db.session.commit()

    # Send welcome notification to new user
    welcome_notif = Notification(
        user_id=new_user.id,
        message=f"Welcome to the platform! Your account has been registered with role: {role}.",
        type='info'
    )
    db.session.add(welcome_notif)
    db.session.commit()

    admin_user_id = int(get_jwt_identity())
    log_audit(admin_user_id, 'User Created', 'User', new_user.id, f"Admin created user {new_user.email} with role {role}")

    return jsonify({
        'message': 'User registered successfully',
        'user': new_user.to_dict()
    }), 201

@auth_bp.route('/me', methods=['GET'])
@active_user_required
def get_me():
    jwt_id = get_jwt_identity()
    user_id = int(jwt_id) if jwt_id else None
    user = db.session.get(User, user_id) if user_id else None
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({'user': user.to_dict()}), 200

@auth_bp.route('/reset-password', methods=['POST'])
@active_user_required
def reset_password():
    data = request.get_json() or {}
    current_password = data.get('current_password', '')
    new_password = data.get('new_password', '')

    if not current_password or not new_password:
        return jsonify({'error': 'Current password and new password are required'}), 400

    jwt_id = get_jwt_identity()
    user_id = int(jwt_id) if jwt_id else None
    user = db.session.get(User, user_id) if user_id else None

    if not user or not user.check_password(current_password):
        return jsonify({'error': 'Incorrect current password'}), 400

    user.set_password(new_password)
    db.session.commit()

    log_audit(user.id, 'Password Reset', 'User', user.id, 'User updated their password')

    return jsonify({'message': 'Password updated successfully'}), 200

@auth_bp.route('/logout', methods=['POST'])
def logout():
    return jsonify({'message': 'Logged out successfully'}), 200
