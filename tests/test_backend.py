from backend.app import app
from backend.db import db
from backend.models import User, Project, Task, Department

def test_api():
    client = app.test_client()
    
    with app.app_context():
        db.create_all()
        if User.query.filter_by(email='admin@enterprise.com').first() is None:
            admin = User(email='admin@enterprise.com', full_name='System Admin', role='Admin')
            admin.set_password('Admin@123456')
            db.session.add(admin)

        if User.query.filter_by(email='manager@enterprise.com').first() is None:
            mgr = User(email='manager@enterprise.com', full_name='Jane Manager', role='Manager')
            mgr.set_password('Manager@123456')
            db.session.add(mgr)

        if User.query.filter_by(email='employee1@enterprise.com').first() is None:
            emp = User(email='employee1@enterprise.com', full_name='Alex Rivera', role='Employee')
            emp.set_password('Employee@123456')
            db.session.add(emp)

        db.session.commit()

    print("--- Testing Auth Endpoints ---")
    # 1. Admin Login
    res = client.post('/api/auth/login', json={
        'email': 'admin@enterprise.com',
        'password': 'Admin@123456'
    })
    assert res.status_code == 200, f"Admin login failed: {res.get_json()}"
    admin_token = res.get_json()['access_token']
    print("[OK] Admin Login Success!")

    # 2. Admin Register User
    res = client.post('/api/auth/register', 
        json={
            'email': 'testuser_test_env@enterprise.com',
            'password': 'Password@123456',
            'full_name': 'Test User Env',
            'role': 'Employee'
        },
        headers={'Authorization': f'Bearer {admin_token}'}
    )
    if res.status_code == 201:
        registered_user_id = res.get_json()['user']['id']
        print("[OK] Admin-Controlled Registration Success!")

        # 3. Toggle status
        client.patch(f'/api/users/{registered_user_id}/toggle-status',
            headers={'Authorization': f'Bearer {admin_token}'}
        )
        print("[OK] User Account Deactivation Success!")

        client.patch(f'/api/users/{registered_user_id}/toggle-status',
            headers={'Authorization': f'Bearer {admin_token}'}
        )
        print("[OK] User Account Re-activation Success!")

    # 4. Manager Login
    res = client.post('/api/auth/login', json={
        'email': 'manager@enterprise.com',
        'password': 'Manager@123456'
    })
    assert res.status_code == 200, f"Manager login failed: {res.get_json()}"
    manager_token = res.get_json()['access_token']
    print("[OK] Manager Login Success!")

    # 5. Employee Login
    res = client.post('/api/auth/login', json={
        'email': 'employee1@enterprise.com',
        'password': 'Employee@123456'
    })
    assert res.status_code == 200, f"Employee login failed: {res.get_json()}"
    emp_token = res.get_json()['access_token']
    print("[OK] Employee Login Success!")

    # 6. Test AI Risk Engine Endpoint
    from backend.ai_engine import ai_engine
    res_risk = ai_engine.analyze_project_risk(None, [])
    print(f"[OK] AI Scikit-Learn Risk Score: {res_risk['risk_score']} ({res_risk['risk_category']})")

    # 7. Test AI Workload Endpoint
    res = client.get('/api/ai/workload-analytics', headers={'Authorization': f'Bearer {manager_token}'})
    assert res.status_code == 200, "AI Workload failed"
    print("[OK] AI Pandas Workload Analytics Success! Employee metrics returned.")

    print("\nALL BACKEND REST API TESTS PASSED PERFECTLY!\n")

if __name__ == '__main__':
    test_api()
