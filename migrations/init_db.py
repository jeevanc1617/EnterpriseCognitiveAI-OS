import os
import sys

# Add project root to Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from backend.app import app
from backend.db import db
from backend.models import User, Department, Project, Task, AuditLog, Notification, AIInsight
from sqlalchemy import text

def run_migrations():
    with app.app_context():
        print("==========================================================")
        print(f"Connecting to Supabase PostgreSQL Database Pooler...")
        print(f"Target DB URI: {app.config['SQLALCHEMY_DATABASE_URI']}")
        print("==========================================================")

        # 1. Execute SQL DDL Migrations for Schema Columns
        print("\n[Step 1/3] Executing SQL DDL migrations for schema updates...")
        engine = db.engine
        with engine.connect() as conn:
            # Users Table Columns
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS skills VARCHAR(255) DEFAULT '';"))
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS availability VARCHAR(50) DEFAULT 'Available';"))
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS job_title VARCHAR(100) DEFAULT 'Staff Member';"))

            # Projects Table Columns
            conn.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT FALSE;"))
            conn.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS start_date VARCHAR(50);"))
            conn.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS end_date VARCHAR(50);"))
            conn.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS budget FLOAT DEFAULT 0.0;"))

            # Tasks Table Columns
            conn.execute(text("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS complexity VARCHAR(50) DEFAULT 'Medium';"))
            conn.execute(text("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS parent_task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL;"))

            # Audit Logs Columns
            conn.execute(text("ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS previous_value TEXT DEFAULT '';"))
            conn.execute(text("ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS new_value TEXT DEFAULT '';"))

            # Teams Project Link Column
            conn.execute(text("ALTER TABLE teams ADD COLUMN IF NOT EXISTS project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL;"))

            conn.commit()
            print("[OK] SQL DDL Migrations applied cleanly!")

        # 2. Create missing ORM Tables
        print("\n[Step 2/3] Verifying and creating ORM tables...")
        db.create_all()
        print("[OK] All ORM tables verified and created successfully!")

        # 3. Seed Initial Seed Data
        print("\n[Step 3/3] Checking seed data...")

        # Seed default Admin account
        admin = User.query.filter_by(email='admin@enterprise.com').first()
        if not admin:
            print("Seeding initial Admin account (admin@enterprise.com)...")
            admin = User(
                email='admin@enterprise.com',
                full_name='System Administrator',
                role='Admin',
                is_active=True
            )
            admin.set_password('Admin@123456')
            db.session.add(admin)
            db.session.commit()
            print("[OK] Admin created!")

        # Seed initial Departments
        eng_dept = Department.query.filter_by(name='Engineering').first()
        if not eng_dept:
            print("Seeding initial Departments...")
            eng_dept = Department(name='Engineering', description='Software development and AI engineering')
            prod_dept = Department(name='Product & Design', description='Product strategy and UI/UX design')
            mkt_dept = Department(name='Marketing & Sales', description='Growth marketing and sales outreach')
            db.session.add_all([eng_dept, prod_dept, mkt_dept])
            db.session.commit()
            print("[OK] Departments created!")

        # Seed Manager
        manager = User.query.filter_by(email='manager@enterprise.com').first()
        if not manager:
            print("Seeding initial Manager account (manager@enterprise.com)...")
            manager = User(
                email='manager@enterprise.com',
                full_name='Sarah Connor (Manager)',
                role='Manager',
                department_id=eng_dept.id,
                is_active=True
            )
            manager.set_password('Manager@123456')
            db.session.add(manager)
            db.session.commit()
            
            eng_dept.manager_id = manager.id
            db.session.commit()
            print("[OK] Manager created!")

        # Seed Employees
        emp1 = User.query.filter_by(email='employee1@enterprise.com').first()
        if not emp1:
            print("Seeding initial Employee accounts...")
            emp1 = User(
                email='employee1@enterprise.com',
                full_name='Alex Rivera (Engineer)',
                role='Employee',
                department_id=eng_dept.id,
                skills='Python, React, Scikit-Learn',
                availability='Available',
                job_title='Software Engineer',
                is_active=True
            )
            emp1.set_password('Employee@123456')

            emp2 = User(
                email='employee2@enterprise.com',
                full_name='Jordan Lee (Data Scientist)',
                role='Employee',
                department_id=eng_dept.id,
                skills='Python, Machine Learning, Data Analytics',
                availability='Available',
                job_title='Data Scientist',
                is_active=True
            )
            emp2.set_password('Employee@123456')

            db.session.add_all([emp1, emp2])
            db.session.commit()
            print("[OK] Employees created!")
        else:
            emp2 = User.query.filter_by(email='employee2@enterprise.com').first()

        # Seed Initial Projects
        project1 = Project.query.filter_by(name='AI Analytics Core').first()
        if not project1:
            print("Seeding initial Projects...")
            project1 = Project(
                name='AI Analytics Core',
                description='Scikit-Learn risk prediction pipeline and data processing backend',
                department_id=eng_dept.id,
                manager_id=manager.id,
                status='In Progress',
                start_date='2026-08-01',
                end_date='2026-09-15',
                budget=45000.0
            )
            db.session.add(project1)
            db.session.commit()
            print("[OK] Initial Project created!")

        # Seed Initial Tasks
        if Task.query.count() == 0:
            print("Seeding initial Tasks...")
            task1 = Task(
                title='Setup Supabase Database Schema',
                description='Configure PostgreSQL tables, relationships, and foreign keys',
                project_id=project1.id,
                assigned_to_id=emp1.id,
                created_by_id=manager.id,
                status='Completed',
                priority='High',
                complexity='Medium',
                progress_percent=100,
                estimated_hours=12.0,
                actual_hours=10.0,
                due_date='2026-08-10'
            )
            db.session.add(task1)
            db.session.commit()

            task2 = Task(
                title='Train Scikit-Learn Risk Model',
                description='Train RandomForest risk model and GradientBoosting delay predictor',
                project_id=project1.id,
                assigned_to_id=emp2.id,
                created_by_id=manager.id,
                parent_task_id=task1.id,
                status='In Progress',
                priority='Urgent',
                complexity='High',
                progress_percent=60,
                estimated_hours=24.0,
                actual_hours=18.0,
                due_date='2026-08-25'
            )
            db.session.add(task2)
            db.session.commit()
            print("[OK] Initial Tasks created!")

        print("\n==========================================================")
        print("DATABASE MIGRATIONS & SEEDING COMPLETED SUCCESSFULLY! SUCCESS")
        print("==========================================================")

if __name__ == '__main__':
    run_migrations()
