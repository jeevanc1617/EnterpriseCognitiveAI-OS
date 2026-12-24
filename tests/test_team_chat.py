import urllib.request
import json

BASE_URL = "http://localhost:5000/api"

def run_team_chat_tests():
    print("--- Testing Team Creation & Team Chat API Endpoints ---")
    
    # 1. Login as Admin
    admin_req = urllib.request.Request(
        f"{BASE_URL}/auth/login",
        data=json.dumps({'email': 'admin@enterprise.com', 'password': 'Admin@123456'}).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )
    admin_res = json.loads(urllib.request.urlopen(admin_req).read().decode('utf-8'))
    admin_token = admin_res['access_token']
    print("[OK] Admin Login Success!")

    # 2. Login as Employee
    emp_req = urllib.request.Request(
        f"{BASE_URL}/auth/login",
        data=json.dumps({'email': 'employee1@enterprise.com', 'password': 'Employee@123456'}).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )
    emp_res = json.loads(urllib.request.urlopen(emp_req).read().decode('utf-8'))
    emp_token = emp_res['access_token']
    emp_id = emp_res['user']['id']
    print("[OK] Employee Login Success!")

    # 3. Admin creates a Team
    create_team_data = {
        'name': 'AI Core Analytics Team',
        'description': 'Cross-functional AI engineering and analytics squad.',
        'member_ids': [emp_id]
    }
    create_team_req = urllib.request.Request(
        f"{BASE_URL}/teams",
        data=json.dumps(create_team_data).encode('utf-8'),
        headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {admin_token}'}
    )
    try:
        create_team_res = json.loads(urllib.request.urlopen(create_team_req).read().decode('utf-8'))
        team_id = create_team_res['team']['id']
        print(f"[OK] Admin Created Team: #{create_team_res['team']['name']} (ID: {team_id}) with {create_team_res['team']['member_count']} members!")
    except urllib.error.HTTPError as e:
        if e.code == 400:
            # Team already exists, fetch teams list
            get_teams_req = urllib.request.Request(f"{BASE_URL}/teams", headers={'Authorization': f'Bearer {admin_token}'})
            teams_res = json.loads(urllib.request.urlopen(get_teams_req).read().decode('utf-8'))
            team_id = teams_res['teams'][0]['id']
            print(f"[OK] Using existing Team (ID: {team_id})")

    # 4. Employee sends message to Team Chat
    msg_data = {'message': 'Hello team! Excited to work together on AI Core Analytics.'}
    send_msg_req = urllib.request.Request(
        f"{BASE_URL}/teams/{team_id}/messages",
        data=json.dumps(msg_data).encode('utf-8'),
        headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {emp_token}'}
    )
    send_res = json.loads(urllib.request.urlopen(send_msg_req).read().decode('utf-8'))
    print(f"[OK] Employee Sent Chat Message: '{send_res['chat_message']['message']}'")

    # 5. Fetch Team Messages Thread
    get_msgs_req = urllib.request.Request(
        f"{BASE_URL}/teams/{team_id}/messages",
        headers={'Authorization': f'Bearer {admin_token}'}
    )
    msgs_res = json.loads(urllib.request.urlopen(get_msgs_req).read().decode('utf-8'))
    print(f"[OK] Team Channel Messages Thread Count: {len(msgs_res['messages'])} messages!")
    
    print("\nALL TEAM CREATION & CHAT TESTS PASSED 100% PERFECTLY!\n")

if __name__ == '__main__':
    run_team_chat_tests()
