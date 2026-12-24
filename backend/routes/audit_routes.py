from flask import Blueprint, request, jsonify
from backend.models import AuditLog
from backend.middleware import role_required

audit_bp = Blueprint('audit', __name__, url_prefix='/api/audit-logs')

@audit_bp.route('', methods=['GET'])
@role_required('Admin', 'Manager')
def get_audit_logs():
    limit = int(request.args.get('limit', 100))
    logs = AuditLog.query.order_by(AuditLog.created_at.desc()).limit(limit).all()
    return jsonify({'audit_logs': [log.to_dict() for log in logs]}), 200
