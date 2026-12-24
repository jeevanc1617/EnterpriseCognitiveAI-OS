from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from backend.models import Notification, User
from backend.db import db
from backend.middleware import active_user_required, role_required
from backend.services.notification_service import trigger_automated_system_notifications

notification_bp = Blueprint('notifications', __name__, url_prefix='/api/notifications')

@notification_bp.route('', methods=['GET'])
@active_user_required
def get_notifications():
    user_id = int(get_jwt_identity())
    notifications = Notification.query.filter_by(user_id=user_id).order_by(Notification.created_at.desc()).all()
    return jsonify({
        'notifications': [n.to_dict() for n in notifications],
        'unread_count': sum(1 for n in notifications if not n.is_read)
    }), 200

@notification_bp.route('/ai-scan-dispatch', methods=['POST'])
@role_required('Admin', 'Manager')
def trigger_ai_risk_scan_and_dispatch():
    try:
        trigger_automated_system_notifications()
        user_id = int(get_jwt_identity())
        notifications = Notification.query.filter_by(user_id=user_id).order_by(Notification.created_at.desc()).limit(10).all()
        return jsonify({
            'message': 'AI Risk Scan complete! Risk-level multi-channel alerts (Dashboard/Email/SMS) dispatched.',
            'dispatched_count': len(notifications),
            'recent_notifications': [n.to_dict() for n in notifications]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@notification_bp.route('/<int:notification_id>/read', methods=['PATCH'])
@active_user_required
def mark_notification_read(notification_id):
    user_id = int(get_jwt_identity())
    notification = Notification.query.filter_by(id=notification_id, user_id=user_id).first()
    if not notification:
        return jsonify({'error': 'Notification not found'}), 404

    notification.is_read = True
    db.session.commit()
    return jsonify({'message': 'Notification marked as read', 'notification': notification.to_dict()}), 200

@notification_bp.route('/read-all', methods=['PATCH'])
@active_user_required
def mark_all_notifications_read():
    user_id = int(get_jwt_identity())
    notifications = Notification.query.filter_by(user_id=user_id, is_read=False).all()
    for n in notifications:
        n.is_read = True
    db.session.commit()
    return jsonify({'message': 'All notifications marked as read'}), 200
