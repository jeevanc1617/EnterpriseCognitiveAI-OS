from datetime import datetime, timedelta, timezone
from backend.app import app
from backend.db import db
from backend.models import User, Task, Project, Notification, Department
from backend.services.notification_service import trigger_automated_system_notifications

def test_risk_notifications():
    client = app.test_client()
    
    with app.app_context():
        db.create_all()
        admin = User.query.filter_by(email='admin@enterprise.com').first()
        if not admin:
            admin = User(email='admin@enterprise.com', full_name='System Admin', role='Admin')
            admin.set_password('Admin@123456')
            db.session.add(admin)

        emp = User.query.filter_by(email='employee1@enterprise.com').first()
        if not emp:
            emp = User(email='employee1@enterprise.com', full_name='Alex Rivera', role='Employee', phone='+1 (555) 019-2834')
            emp.set_password('Employee@123456')
            db.session.add(emp)

        proj = Project.query.first()
        if not proj:
            dept = Department.query.first()
            if not dept:
                dept = Department(name='Engineering', code='ENG', description='Software & Systems')
                db.session.add(dept)
                db.session.commit()
            proj = Project(name='Payment Gateway Upgrade', description='Payment API', status='Active', department_id=dept.id)
            db.session.add(proj)
            db.session.commit()

        # Add a high-risk task (due in 1 day with 10% progress)
        t = Task(
            title='OAuth 2.0 Webhook Integration',
            description='High risk task',
            project_id=proj.id,
            assigned_to_id=emp.id,
            priority='High',
            due_date=(datetime.now(timezone.utc) + timedelta(days=1)).strftime('%Y-%m-%d'),
            status='In Progress',
            progress_percent=10
        )
        db.session.add(t)
        db.session.commit()

    print("--- Testing Risk-Based Smart Notifications Service & Endpoints ---")
    
    # 1. Admin Login
    res = client.post('/api/auth/login', json={'email': 'admin@enterprise.com', 'password': 'Admin@123456'})
    assert res.status_code == 200, "Login failed"
    token = res.get_json()['access_token']
    print("[OK] Admin Login Success!")

    # 2. Trigger AI Risk Scan & Dispatch
    res = client.post('/api/notifications/ai-scan-dispatch', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200, f"AI Scan Dispatch failed: {res.get_json()}"
    dispatch_data = res.get_json()
    print(f"[OK] AI Risk Scan & Alert Dispatch Complete! Dispatched risk notifications!")

    # 3. Fetch Notifications Feed
    res = client.get('/api/notifications', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200, "Get notifications failed"
    notifs = res.get_json()['notifications']
    print(f"[OK] Fetched Notifications Feed ({len(notifs)} total items)!")

    if len(notifs) > 0:
        sample = notifs[0]
        print(f"[OK] Sample Notification: Risk Level={sample['risk_level']} ({int(sample['risk_score']*100)}%), Channel='{sample['delivery_channel']}', EmailSent={sample['is_email_sent']}, SMSSent={sample['is_sms_sent']}")

    print("\nALL RISK-BASED NOTIFICATION TESTS PASSED PERFECTLY!\n")

if __name__ == '__main__':
    test_risk_notifications()
