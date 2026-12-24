from backend.app import app
from backend.db import db
from backend.models import User, Meeting, MeetingAttendee, MeetingRecord, Task

def test_meeting_hub():
    client = app.test_client()
    
    with app.app_context():
        db.create_all()
        if User.query.filter_by(email='admin@enterprise.com').first() is None:
            admin = User(email='admin@enterprise.com', full_name='System Admin', role='Admin')
            admin.set_password('Admin@123456')
            db.session.add(admin)
            db.session.commit()

    print("--- Testing Team Communication & Meeting Hub API Endpoints ---")
    
    # 1. Admin Login
    res = client.post('/api/auth/login', json={'email': 'admin@enterprise.com', 'password': 'Admin@123456'})
    assert res.status_code == 200, "Login failed"
    token = res.get_json()['access_token']
    print("[OK] Admin Login Success!")

    # 2. Schedule Meeting with Consent Recording
    meeting_payload = {
        'title': 'Sprint 4 Architecture & PostgreSQL Schema Alignment',
        'meeting_date': '2026-08-30',
        'meeting_time': '10:00 AM',
        'duration_minutes': 45,
        'consent_recording_enabled': True,
        'agenda': 'Finalize schema pre-pinging and JWT RS256 token verification.'
    }
    res = client.post('/api/meetings', json=meeting_payload, headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 201, f"Schedule meeting failed: {res.get_json()}"
    meeting_data = res.get_json()['meeting']
    meeting_id = meeting_data['id']
    print(f"[OK] Scheduled Meeting #{meeting_id} '{meeting_data['title']}' with Consent Recording Enabled!")

    # 3. Fetch Meeting Detail
    res = client.get(f'/api/meetings/{meeting_id}', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200, "Get meeting detail failed"
    detail = res.get_json()['meeting']
    assert detail['has_ai_record'] == True, "Should have AI record"
    print(f"[OK] Fetched Meeting Detail! AI Diarized Transcript & Summary present!")

    # 4. Convert AI Action Item to Task
    convert_payload = {
        'title': 'Deploy JWT RS256 token verification middleware',
        'due_date': '2026-09-02',
        'priority': 'High'
    }
    res = client.post(f'/api/meetings/{meeting_id}/convert-action-item', json=convert_payload, headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 201, f"Convert action item failed: {res.get_json()}"
    task_data = res.get_json()['task']
    print(f"[OK] Converted AI Action Item to Task #{task_data['id']} '{task_data['title']}'!")

    print("\nALL MEETING HUB API TESTS PASSED PERFECTLY!\n")

if __name__ == '__main__':
    test_meeting_hub()
