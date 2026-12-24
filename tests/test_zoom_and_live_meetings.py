from datetime import datetime, timedelta
from backend.app import app
from backend.db import db
from backend.models import User, Meeting, MeetingRecord, Department, Project

def test_zoom_and_live_meetings():
    client = app.test_client()
    
    with app.app_context():
        db.create_all()
        admin = User.query.filter_by(email='admin@enterprise.com').first()
        if not admin:
            admin = User(email='admin@enterprise.com', full_name='System Admin', role='Admin')
            admin.set_password('Admin@123456')
            db.session.add(admin)

        dept = Department.query.first()
        if not dept:
            dept = Department(name='Engineering', code='ENG')
            db.session.add(dept)
            db.session.commit()

        proj = Project.query.first()
        if not proj:
            proj = Project(name='Zoom Integration Suite', department_id=dept.id, status='Active')
            db.session.add(proj)
            db.session.commit()

    print("--- Testing Zoom Integration & Live Meeting Recording Suite ---")

    # 1. Admin Login
    res = client.post('/api/auth/login', json={'email': 'admin@enterprise.com', 'password': 'Admin@123456'})
    assert res.status_code == 200, "Admin login failed"
    token = res.get_json()['access_token']
    print("[OK] Admin Login Success!")

    # 2. Schedule Clean Meeting with Zoom Link (No hardcoded record)
    res = client.post('/api/meetings', json={
        'title': 'Q4 Zoom Architecture & Real-Time Sync',
        'project_id': proj.id,
        'meeting_date': '2026-10-15',
        'meeting_time': '02:00 PM',
        'duration_minutes': 45,
        'enable_zoom': True
    }, headers={'Authorization': f'Bearer {token}'})
    
    assert res.status_code == 201, f"Schedule meeting failed: {res.get_json()}"
    m_data = res.get_json()['meeting']
    meeting_id = m_data['id']
    assert m_data['has_ai_record'] == False, "New meeting should start clean without hardcoded records"
    assert 'zoom.us' in m_data['zoom_join_url'], "Zoom join URL should be generated"
    print(f"[OK] Clean Meeting #{meeting_id} scheduled with Zoom Join URL: '{m_data['zoom_join_url']}' (has_ai_record=False)!")

    # 3. Process Live Mic Speech Transcript
    sample_live_transcript = (
        "[Host]: Welcome everyone to the live Zoom architecture session.\n"
        "[Alex Rivera]: We need to deploy the new database indexes and complete Zoom webhook endpoints.\n"
        "[Jordan Lee]: I will verify audit trail logging and complete frontend UI components by Friday."
    )
    res = client.post(f'/api/meetings/{meeting_id}/process-transcript', json={
        'transcript_text': sample_live_transcript
    }, headers={'Authorization': f'Bearer {token}'})
    
    assert res.status_code == 200, f"Process transcript failed: {res.get_json()}"
    processed = res.get_json()
    assert processed['meeting']['status'] == 'Completed', "Meeting status should update to Completed"
    assert len(processed['record']['action_items']) > 0, "Action items should be dynamically extracted"
    print(f"[OK] Processed Live Transcript for Meeting #{meeting_id}! Status='{processed['meeting']['status']}', Extracted {len(processed['record']['action_items'])} Action Items!")

    # 4. Zoom Webhook URL Validation Challenge Test
    res = client.post('/api/meetings/zoom-webhook', json={
        'event': 'endpoint.url_validation',
        'payload': {'plainToken': 'test_zoom_plain_token_12345'}
    })
    assert res.status_code == 200, "Zoom Webhook URL validation failed"
    assert res.get_json()['plainToken'] == 'test_zoom_plain_token_12345'
    print("[OK] Zoom Webhook URL Validation Challenge Handled Successfully!")

    print("\nALL ZOOM & LIVE MEETING RECORDING TESTS PASSED PERFECTLY!\n")

if __name__ == '__main__':
    test_zoom_and_live_meetings()
