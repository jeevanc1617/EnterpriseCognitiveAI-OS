import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from backend.db import db
from backend.config import Config

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Enable CORS for all routes and origins
    CORS(app, resources={r"/*": {"origins": "*"}}, allow_headers=["Content-Type", "Authorization"], methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"])
    JWTManager(app)

    db.init_app(app)

    # Global OPTIONS preflight handler
    @app.before_request
    def handle_preflight():
        if request.method == 'OPTIONS':
            response = app.make_default_options_response()
            response.headers['Access-Control-Allow-Origin'] = '*'
            response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
            response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS'
            return response, 200

    # Register Blueprints
    from backend.routes.auth_routes import auth_bp
    from backend.routes.user_routes import user_bp, emp_bp
    from backend.routes.department_routes import dept_bp
    from backend.routes.project_routes import project_bp
    from backend.routes.task_routes import task_bp
    from backend.routes.audit_routes import audit_bp
    from backend.routes.notification_routes import notification_bp
    from backend.routes.ai_routes import ai_bp
    from backend.routes.report_routes import report_bp
    from backend.routes.team_chat_routes import team_chat_bp
    from backend.routes.meeting_routes import meeting_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(user_bp)
    app.register_blueprint(emp_bp)
    app.register_blueprint(dept_bp)
    app.register_blueprint(project_bp)
    app.register_blueprint(task_bp)
    app.register_blueprint(audit_bp)
    app.register_blueprint(notification_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(team_chat_bp)
    app.register_blueprint(meeting_bp)

    @app.after_request
    def after_request(response):
        response.headers['Access-Control-Allow-Origin'] = '*'
        response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS'
        return response

    @app.errorhandler(Exception)
    def handle_global_exception(e):
        print("Unhandled exception occurred:", str(e))
        response = jsonify({'error': str(e) or 'Internal Server Error'})
        response.headers['Access-Control-Allow-Origin'] = '*'
        response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS'
        return response, 500

    @app.route('/health', methods=['GET'])
    def health():
        return jsonify({'status': 'healthy', 'service': 'Enterprise AI Management Backend'}), 200

    with app.app_context():
        _ensure_schema_and_seed_defaults()

    return app

def _ensure_schema_and_seed_defaults():
    """Idempotent schema verification and core account guarantee (Admin, Manager, Employees)."""
    try:
        from sqlalchemy import inspect, text
        from backend.models import User, Department

        db.create_all()

        inspector = inspect(db.engine)
        table_names = set(inspector.get_table_names())
        column_migrations = [
            ('teams', 'project_id', 'INTEGER'),
            ('meetings', 'zoom_meeting_id', 'VARCHAR(100)'),
            ('meetings', 'zoom_join_url', 'VARCHAR(500)'),
            ('meetings', 'zoom_start_url', 'VARCHAR(500)'),
            ('meeting_records', 'recording_url', 'VARCHAR(500)'),
            ('meeting_records', 'audio_stream_url', 'VARCHAR(500)'),
            ('meeting_records', 'is_live_transcript', 'BOOLEAN DEFAULT FALSE'),
        ]
        for tbl, col, ddl_type in column_migrations:
            if tbl in table_names:
                existing_cols = {c['name'] for c in inspector.get_columns(tbl)}
                if col not in existing_cols:
                    with db.engine.begin() as conn:
                        conn.execute(text(f"ALTER TABLE {tbl} ADD COLUMN {col} {ddl_type}"))

        # Ensure core Department exists
        eng_dept = Department.query.filter_by(name='Engineering').first()
        if not eng_dept:
            eng_dept = Department(name='Engineering', code='ENG', description='Software engineering and AI operations', is_active=True)
            db.session.add(eng_dept)
            db.session.commit()

        # Ensure default Admin, Manager, and Employee accounts exist & are active
        admin = User.query.filter_by(email='admin@enterprise.com').first()
        if not admin:
            admin = User(email='admin@enterprise.com', full_name='System Administrator', role='Admin', is_active=True, status_state='Active')
            admin.set_password('Admin@123456')
            db.session.add(admin)

        manager = User.query.filter_by(email='manager@enterprise.com').first()
        if not manager:
            manager = User(
                email='manager@enterprise.com',
                full_name='Sarah Connor (Manager)',
                role='Manager',
                department_id=eng_dept.id,
                job_title='Engineering Manager',
                is_active=True,
                status_state='Active'
            )
            manager.set_password('Manager@123456')
            db.session.add(manager)
        else:
            # Guarantee Manager account remains active and properly scoped
            if not manager.is_active:
                manager.is_active = True
                manager.status_state = 'Active'
            if (manager.role or '').strip().lower() != 'manager':
                manager.role = 'Manager'
            if not manager.department_id:
                manager.department_id = eng_dept.id

        emp1 = User.query.filter_by(email='employee1@enterprise.com').first()
        if not emp1:
            emp1 = User(
                email='employee1@enterprise.com',
                full_name='Alex Rivera',
                role='Employee',
                department_id=eng_dept.id,
                skills='Python, React, FastAPI, PostgreSQL',
                availability='Available',
                job_title='Senior Software Engineer',
                is_active=True,
                status_state='Active'
            )
            emp1.set_password('Employee@123456')
            db.session.add(emp1)
        elif not emp1.department_id:
            emp1.department_id = eng_dept.id

        emp2 = User.query.filter_by(email='employee2@enterprise.com').first()
        if not emp2:
            emp2 = User(
                email='employee2@enterprise.com',
                full_name='Jordan Lee',
                role='Employee',
                department_id=eng_dept.id,
                skills='Python, Machine Learning, React, SQL',
                availability='Available',
                job_title='Full Stack Engineer',
                is_active=True,
                status_state='Active'
            )
            emp2.set_password('Employee@123456')
            db.session.add(emp2)
        elif not emp2.department_id:
            emp2.department_id = eng_dept.id

        db.session.commit()

        if eng_dept and not eng_dept.manager_id and manager and manager.id:
            eng_dept.manager_id = manager.id
            db.session.commit()
    except Exception as e:
        print("Schema/seed initialization notice:", e)
        db.session.rollback()

app = create_app()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
