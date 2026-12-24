from functools import wraps
from flask import request, jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from backend.models import User, AuditLog
from backend.db import db

def active_user_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        try:
            verify_jwt_in_request()
            jwt_id = get_jwt_identity()
            user_id = int(jwt_id) if jwt_id is not None else None
            user = db.session.get(User, user_id) if user_id else None
        except Exception as e:
            return jsonify({'error': f'Unauthorized authentication error: {str(e)}'}), 401

        if not user or not user.is_active:
            return jsonify({'error': 'Account is inactive or disabled. Contact administrator.'}), 403
        return fn(*args, **kwargs)
    return wrapper

def role_required(*roles):
    normalized_roles = {r.strip().lower() for r in roles}
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            try:
                verify_jwt_in_request()
                jwt_id = get_jwt_identity()
                user_id = int(jwt_id) if jwt_id is not None else None
                user = db.session.get(User, user_id) if user_id else None
            except Exception as e:
                return jsonify({'error': f'Unauthorized authentication error: {str(e)}'}), 401

            if not user or not user.is_active:
                return jsonify({'error': 'Account inactive or disabled'}), 403
            user_role = (user.role or '').strip().lower()
            if user_role not in normalized_roles:
                return jsonify({'error': f'Permission denied. Requires one of roles: {list(roles)}'}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def log_audit(user_id, action, entity_type, entity_id=None, details=None, previous_value=None, new_value=None):
    """
    Enhanced Audit Log recorder:
    User -> Action -> Resource -> Timestamp -> Previous Value -> New Value
    """
    try:
        log = AuditLog(
            user_id=int(user_id) if user_id else None,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id) if entity_id else None,
            previous_value=str(previous_value) if previous_value is not None else '',
            new_value=str(new_value) if new_value is not None else '',
            details=details,
            ip_address=request.remote_addr if request else '127.0.0.1'
        )
        db.session.add(log)
        db.session.commit()
    except Exception as e:
        print("Error recording audit log:", e)
        db.session.rollback()
