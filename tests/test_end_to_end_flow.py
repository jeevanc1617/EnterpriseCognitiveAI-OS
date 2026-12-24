import os
import sys
from datetime import datetime, timedelta, timezone

# Ensure local SQLite fallback works in environments where psycopg C-extension is blocked
if os.environ.get('FORCE_LOCAL_SQLITE', '1') == '1':
    os.environ['DATABASE_URL'] = 'sqlite'

from backend.app import app
from backend.db import db
from backend.models import User, Department, Project, Task, Notification, TaskReassignment, EmployeePerformanceRecord, Team


def test_end_to_end_flow():
    client = app.test_client()

    with app.app_context():
        db.create_all()
        dept = Department.query.filter_by(name='Engineering').first()
        if not dept:
            dept = Department(name='Engineering', code='ENG', description='Engineering', is_active=True)
            db.session.add(dept)
            db.session.commit()

        # Verify default accounts exist
        mgr = User.query.filter_by(email='manager@enterprise.com').first()
        assert mgr is not None and mgr.role == 'Manager' and mgr.is_active, "Manager account missing or invalid"
        emp1 = User.query.filter_by(email='employee1@enterprise.com').first()
        emp2 = User.query.filter_by(email='employee2@enterprise.com').first()
        assert emp1 is not None and emp2 is not None, "Employee accounts missing"

    print("=== RUNNING COMPLETE END-TO-END SYSTEM TEST ===")

    # 1. Manager Login
    res = client.post('/api/auth/login', json={'email': 'manager@enterprise.com', 'password': 'Manager@123456'})
    assert res.status_code == 200, f"Manager login failed: {res.get_json()}"
    mgr_data = res.get_json()
    mgr_token = mgr_data['access_token']
    assert mgr_data['user']['role'] == 'Manager', "Role must be Manager"
    assert mgr_data['redirect_to'] == '/dashboard'

    # Verify /auth/me & Manager Dashboard APIs do NOT 401/crash
    me_res = client.get('/api/auth/me', headers={'Authorization': f'Bearer {mgr_token}'})
    assert me_res.status_code == 200
    ew_res = client.get('/api/ai/early-warnings', headers={'Authorization': f'Bearer {mgr_token}'})
    assert ew_res.status_code == 200, f"Early warnings crashed/401: {ew_res.status_code} {ew_res.get_json()}"
    print("[1/10 OK] Manager login, /auth/me, role-based dashboard & early-warnings passed!")

    # 2. Employee Login (both emp1 and emp2)
    res_e1 = client.post('/api/auth/login', json={'email': 'employee1@enterprise.com', 'password': 'Employee@123456'})
    assert res_e1.status_code == 200, f"Employee 1 login failed: {res_e1.get_json()}"
    e1_token = res_e1.get_json()['access_token']
    e1_id = res_e1.get_json()['user']['id']

    res_e2 = client.post('/api/auth/login', json={'email': 'employee2@enterprise.com', 'password': 'Employee@123456'})
    assert res_e2.status_code == 200, f"Employee 2 login failed: {res_e2.get_json()}"
    e2_token = res_e2.get_json()['access_token']
    e2_id = res_e2.get_json()['user']['id']
    print("[2/10 OK] Employee logins passed!")

    # 3. Project and Task Creation + 4. Task Assignment (with missed past deadline)
    with app.app_context():
        dept = Department.query.first()
        dept_id = dept.id

    proj_res = client.post('/api/projects', json={
        'name': 'E2E Delivery Recovery Project',
        'description': 'End-to-end validation project',
        'department_id': dept_id,
        'start_date': (datetime.now(timezone.utc) - timedelta(days=10)).strftime('%Y-%m-%d'),
        'end_date': (datetime.now(timezone.utc) + timedelta(days=20)).strftime('%Y-%m-%d')
    }, headers={'Authorization': f'Bearer {mgr_token}'})
    assert proj_res.status_code == 201, f"Project creation failed: {proj_res.get_json()}"
    project_id = proj_res.get_json()['project']['id']

    past_due = (datetime.now(timezone.utc) - timedelta(days=3)).strftime('%Y-%m-%d')
    start_dt = (datetime.now(timezone.utc) - timedelta(days=7)).strftime('%Y-%m-%d')
    task_res = client.post('/api/tasks', json={
        'title': 'E2E Critical Payment Webhook',
        'description': 'Must handle webhook retries cleanly',
        'project_id': project_id,
        'assigned_to_id': e1_id,
        'priority': 'High',
        'complexity': 'High',
        'estimated_hours': 12.0,
        'start_date': start_dt,
        'due_date': past_due
    }, headers={'Authorization': f'Bearer {mgr_token}'})
    assert task_res.status_code == 201, f"Task creation failed: {task_res.get_json()}"
    task_id = task_res.get_json()['task']['id']
    assert task_res.get_json()['task']['assigned_to_id'] == e1_id
    print(f"[3-4/10 OK] Project #{project_id} & Task #{task_id} created and assigned to Employee #{e1_id} with past due date {past_due}!")

    # 5. Deadline and Delay Detection
    delay_res = client.get('/api/tasks/delayed', headers={'Authorization': f'Bearer {mgr_token}'})
    assert delay_res.status_code == 200, f"Delay check failed: {delay_res.get_json()}"
    delayed_ids = [t['id'] for t in delay_res.get_json()['delayed_tasks']]
    assert task_id in delayed_ids, "Overdue task was not detected as delayed!"
    print(f"[5/10 OK] Delayed task #{task_id} accurately detected!")

    # 6. Manager Notification about Delayed Task
    mgr_notif_res = client.get('/api/notifications', headers={'Authorization': f'Bearer {mgr_token}'})
    assert mgr_notif_res.status_code == 200
    mgr_notifs = mgr_notif_res.get_json()['notifications']
    assert any('DELAY ALERT' in n['message'] and f"#{task_id}" in n['message'] for n in mgr_notifs), "Manager did not receive delay alert notification!"
    print("[6/10 OK] Manager received [DELAY ALERT] notification!")

    # 7. Task Reassignment (Candidates + Reassign + Reason + Previous Employee Status & Manager Action)
    cand_res = client.get(f'/api/tasks/{task_id}/reassignment-candidates', headers={'Authorization': f'Bearer {mgr_token}'})
    assert cand_res.status_code == 200, f"Candidates endpoint failed: {cand_res.get_json()}"
    cands = cand_res.get_json()['candidates']
    assert any(c['employee_id'] == e2_id for c in cands), "Employee 2 should be listed as a suitable candidate"

    reassign_res = client.post(f'/api/tasks/{task_id}/reassign', json={
        'new_assignee_id': e2_id,
        'reason': 'Previous assignee missed 3-day deadline; urgent customer launch requires immediate handoff.',
        'previous_employee_status': 'Missed Deadline',
        'manager_action': 'Warning Issued',
        'manager_action_notes': 'Formal warning logged for missing sprint milestone.'
    }, headers={'Authorization': f'Bearer {mgr_token}'})
    assert reassign_res.status_code == 200, f"Task reassignment failed: {reassign_res.get_json()}"
    r_data = reassign_res.get_json()
    assert r_data['task']['assigned_to_id'] == e2_id, "Task assignee did not update to Employee 2!"
    assert r_data['reassignment']['reason'].startswith('Previous assignee missed')
    assert r_data['reassignment']['manager_action'] == 'Warning Issued'
    assert r_data['performance_record']['event_type'] == 'Warning Issued'

    # Check reassignment history & employee 1 performance record endpoints
    hist_res = client.get(f'/api/tasks/{task_id}/reassignments', headers={'Authorization': f'Bearer {mgr_token}'})
    assert hist_res.status_code == 200 and len(hist_res.get_json()['reassignments']) >= 1
    perf_res = client.get(f'/api/employees/{e1_id}/performance', headers={'Authorization': f'Bearer {mgr_token}'})
    assert perf_res.status_code == 200 and len(perf_res.get_json()['performance_records']) >= 1
    print("[7/10 OK] Task reassigned to Employee 2, reason & previous employee warning/performance recorded!")

    # 8. Employee Notifications (New assignee gets assignment notif, previous gets warning notif)
    e2_notif_res = client.get('/api/notifications', headers={'Authorization': f'Bearer {e2_token}'})
    assert e2_notif_res.status_code == 200
    assert any('TASK REASSIGNED TO YOU' in n['message'] and f"#{task_id}" in n['message'] for n in e2_notif_res.get_json()['notifications']), "New employee did not receive reassignment notification!"

    e1_notif_res = client.get('/api/notifications', headers={'Authorization': f'Bearer {e1_token}'})
    assert e1_notif_res.status_code == 200
    assert any('MANAGER ACTION: Warning Issued' in n['message'] and f"#{task_id}" in n['message'] for n in e1_notif_res.get_json()['notifications']), "Previous employee did not receive manager warning notification!"
    print("[8/10 OK] Both new assignee and previous employee received their notifications!")

    # 9. Team Chat (Manager & Employee communicate in Project Chat without auto-logout)
    teams_res = client.get('/api/teams', headers={'Authorization': f'Bearer {e2_token}'})
    assert teams_res.status_code == 200, f"Team Chat GET /teams failed: {teams_res.status_code}"
    proj_team = next((t for t in teams_res.get_json()['teams'] if t.get('project_id') == project_id), None)
    assert proj_team is not None, "Project team chat channel was not synced!"

    msgs_get = client.get(f"/api/teams/{proj_team['id']}/messages", headers={'Authorization': f'Bearer {e2_token}'})
    assert msgs_get.status_code == 200, f"Team Chat GET messages failed: {msgs_get.status_code}"

    msg_post = client.post(f"/api/teams/{proj_team['id']}/messages", json={
        'message': 'Picked up the reassigned webhook task and starting integration now.'
    }, headers={'Authorization': f'Bearer {e2_token}'})
    assert msg_post.status_code == 201, f"Team Chat POST failed: {msg_post.status_code}"

    mgr_msgs = client.get(f"/api/teams/{proj_team['id']}/messages", headers={'Authorization': f'Bearer {mgr_token}'})
    assert mgr_msgs.status_code == 200
    assert any('Picked up the reassigned webhook task' in m['message'] for m in mgr_msgs.get_json()['messages'])
    print(f"[9/10 OK] Project Team Chat (#{proj_team['name']}) worked cleanly for both Employee and Manager without logout!")

    # 10. Logout and Login Again
    out_res = client.post('/api/auth/logout', headers={'Authorization': f'Bearer {mgr_token}'})
    assert out_res.status_code == 200
    relogin_res = client.post('/api/auth/login', json={'email': 'manager@enterprise.com', 'password': 'Manager@123456'})
    assert relogin_res.status_code == 200
    new_mgr_token = relogin_res.get_json()['access_token']
    assert client.get('/api/auth/me', headers={'Authorization': f'Bearer {new_mgr_token}'}).status_code == 200
    print("[10/10 OK] Logout and re-login verified successfully!")

    print("\nALL 10 END-TO-END FLOW CHECKS PASSED 100% PERFECTLY!\n")


if __name__ == '__main__':
    test_end_to_end_flow()
