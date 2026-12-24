from datetime import datetime, timezone
import werkzeug.security as security
from backend.db import db

class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    emp_id = db.Column(db.String(50), unique=True, nullable=True) # e.g. EMP001
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(50), nullable=True, default='')
    role = db.Column(db.String(50), nullable=False, default='Employee') # Admin, Manager, Employee
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='SET NULL'), nullable=True)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    status_state = db.Column(db.String(50), default='Active') # Active, Inactive, Archived
    
    skills = db.Column(db.String(255), nullable=True, default='')
    skills_proficiency = db.Column(db.Text, nullable=True, default='[{"skill":"Python","proficiency":"Advanced"},{"skill":"React","proficiency":"Intermediate"}]')
    availability = db.Column(db.String(50), nullable=False, default='Available')
    weekly_capacity = db.Column(db.Integer, default=40)
    working_days = db.Column(db.String(100), default='Mon-Fri')
    leave_dates = db.Column(db.String(255), default='')
    job_title = db.Column(db.String(100), nullable=True, default='Staff Member')
    employment_status = db.Column(db.String(50), default='Full-Time')
    modules_access = db.Column(db.String(255), nullable=True, default='Tasks,Projects,Dashboard')
    last_login = db.Column(db.DateTime, nullable=True, default=lambda: datetime.now(timezone.utc))
    joining_date = db.Column(db.String(50), nullable=True, default='2026-01-15')

    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    department = db.relationship('Department', foreign_keys=[department_id], backref='members', lazy='joined')
    assigned_tasks = db.relationship('Task', foreign_keys='Task.assigned_to_id', backref=db.backref('assignee', lazy='joined'))

    def set_password(self, password):
        self.password_hash = security.generate_password_hash(password)

    def check_password(self, password):
        return security.check_password_hash(self.password_hash, password)

    def to_dict(self):
        emp_code = self.emp_id or f"EMP{self.id:03d}"
        return {
            'id': self.id,
            'emp_id': emp_code,
            'email': self.email,
            'full_name': self.full_name,
            'phone': self.phone or '+1 (555) 019-2834',
            'role': self.role,
            'department_id': self.department_id,
            'department_name': self.department.name if self.department else None,
            'is_active': self.is_active,
            'status_state': self.status_state or ('Active' if self.is_active else 'Inactive'),
            'skills': self.skills or 'Python, React',
            'skills_proficiency': self.skills_proficiency or '[{"skill":"Python","proficiency":"Advanced"},{"skill":"React","proficiency":"Intermediate"}]',
            'availability': self.availability or 'Available',
            'weekly_capacity': self.weekly_capacity or 40,
            'working_days': self.working_days or 'Mon-Fri',
            'leave_dates': self.leave_dates or 'None',
            'job_title': self.job_title or 'Staff Member',
            'employment_status': self.employment_status or 'Full-Time',
            'joining_date': self.joining_date or '2026-01-15',
            'modules_access': self.modules_access or 'Tasks,Projects,Dashboard',
            'last_login': self.last_login.isoformat() if self.last_login else (self.created_at.isoformat() if self.created_at else None),
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class Department(db.Model):
    __tablename__ = 'departments'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    code = db.Column(db.String(20), nullable=True, default='ENG') # e.g. ENG
    description = db.Column(db.Text, nullable=True)
    manager_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    deputy_manager_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    status_state = db.Column(db.String(50), default='Active') # Active, Inactive, Archived
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    manager = db.relationship('User', foreign_keys=[manager_id], lazy='joined')
    deputy_manager = db.relationship('User', foreign_keys=[deputy_manager_id], lazy='joined')

    def to_dict(self):
        member_count = len(self.members) if self.members else 0
        dept_code = self.code or (self.name[:3].upper() if self.name else 'ENG')
        return {
            'id': self.id,
            'name': self.name,
            'code': dept_code,
            'description': self.description or 'Department operations and management.',
            'manager_id': self.manager_id,
            'manager_name': self.manager.full_name if self.manager else None,
            'deputy_manager_id': self.deputy_manager_id,
            'deputy_manager_name': self.deputy_manager.full_name if self.deputy_manager else None,
            'member_count': member_count,
            'is_active': self.is_active,
            'status_state': self.status_state or ('Active' if self.is_active else 'Inactive'),
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Project(db.Model):
    __tablename__ = 'projects'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='CASCADE'), nullable=False)
    manager_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    status = db.Column(db.String(50), default='In Progress')
    is_archived = db.Column(db.Boolean, default=False)
    start_date = db.Column(db.String(50), nullable=True)
    end_date = db.Column(db.String(50), nullable=True)
    budget = db.Column(db.Float, default=0.0)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    department = db.relationship('Department', backref='projects', lazy='joined')
    manager = db.relationship('User', foreign_keys=[manager_id], lazy='joined')
    tasks = db.relationship('Task', foreign_keys='Task.project_id', backref=db.backref('project', lazy='joined'), cascade='all, delete-orphan', lazy='selectin')

    def to_dict(self):
        total_tasks = len(self.tasks)
        completed_tasks = sum(1 for t in self.tasks if t.status == 'Completed')
        progress = int((completed_tasks / total_tasks * 100)) if total_tasks > 0 else 0

        assigned_members = list(set([t.assignee.full_name for t in self.tasks if t.assignee]))

        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'department_id': self.department_id,
            'department_name': self.department.name if self.department else None,
            'manager_id': self.manager_id,
            'manager_name': self.manager.full_name if self.manager else 'Rahul Sharma',
            'status': self.status,
            'is_archived': self.is_archived,
            'start_date': self.start_date or '2026-08-01',
            'end_date': self.end_date or '2026-09-30',
            'budget': self.budget,
            'task_count': total_tasks,
            'completed_task_count': completed_tasks,
            'progress_percent': progress,
            'assigned_members': assigned_members,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Task(db.Model):
    __tablename__ = 'tasks'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    task_code = db.Column(db.String(50), nullable=True) # e.g. TSK001
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False)
    assigned_to_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    parent_task_id = db.Column(db.Integer, db.ForeignKey('tasks.id', ondelete='SET NULL'), nullable=True)

    status = db.Column(db.String(50), default='Pending')
    priority = db.Column(db.String(50), default='Medium')
    complexity = db.Column(db.String(50), default='Medium') # Low, Medium, High
    progress_percent = db.Column(db.Integer, default=0)
    estimated_hours = db.Column(db.Float, default=8.0)
    actual_hours = db.Column(db.Float, default=0.0)
    due_date = db.Column(db.String(50), nullable=True)
    start_date = db.Column(db.String(50), nullable=True)
    completed_at = db.Column(db.DateTime, nullable=True)

    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    creator = db.relationship('User', foreign_keys=[created_by_id])
    prerequisite_task = db.relationship('Task', remote_side=[id], foreign_keys=[parent_task_id], backref='dependent_tasks')

    def to_dict(self):
        is_blocked_by_dependency = False
        prerequisite_name = None
        if self.prerequisite_task:
            prerequisite_name = self.prerequisite_task.title
            if self.prerequisite_task.status != 'Completed':
                is_blocked_by_dependency = True

        is_delayed = False
        delay_days = 0
        if self.due_date and self.status not in ('Completed', 'Cancelled'):
            try:
                due_dt = datetime.strptime(str(self.due_date)[:10], '%Y-%m-%d').date()
                today_dt = datetime.now(timezone.utc).date()
                if due_dt < today_dt:
                    is_delayed = True
                    delay_days = (today_dt - due_dt).days
            except Exception:
                pass

        t_code = self.task_code or f"TSK{self.id:03d}"
        return {
            'id': self.id,
            'task_code': t_code,
            'title': self.title,
            'description': self.description,
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else None,
            'assigned_to_id': self.assigned_to_id,
            'assigned_to_name': self.assignee.full_name if self.assignee else 'Unassigned',
            'created_by_id': self.created_by_id,
            'created_by_name': self.creator.full_name if self.creator else None,
            'parent_task_id': self.parent_task_id,
            'prerequisite_task_name': prerequisite_name,
            'is_blocked_by_dependency': is_blocked_by_dependency,
            'is_delayed': is_delayed,
            'delay_days': delay_days,
            'status': 'Blocked' if (is_blocked_by_dependency and self.status != 'Completed') else self.status,
            'priority': self.priority,
            'complexity': self.complexity or 'Medium',
            'progress_percent': self.progress_percent,
            'estimated_hours': self.estimated_hours,
            'actual_hours': self.actual_hours,
            'start_date': self.start_date or '2026-08-22',
            'due_date': self.due_date or '2026-08-26',
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class TaskProgress(db.Model):
    __tablename__ = 'task_progress'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    task_id = db.Column(db.Integer, db.ForeignKey('tasks.id', ondelete='CASCADE'), nullable=False)
    progress_percentage = db.Column(db.Integer, nullable=False)
    actual_hours = db.Column(db.Float, default=0.0)
    comment = db.Column(db.Text, nullable=True)
    updated_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    updated_by = db.relationship('User', foreign_keys=[updated_by_id])

    def to_dict(self):
        return {
            'id': self.id,
            'task_id': self.task_id,
            'progress_percentage': self.progress_percentage,
            'actual_hours': self.actual_hours,
            'comment': self.comment,
            'updated_by_name': self.updated_by.full_name if self.updated_by else 'System',
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class TaskComment(db.Model):
    __tablename__ = 'task_comments'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    task_id = db.Column(db.Integer, db.ForeignKey('tasks.id', ondelete='CASCADE'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    comment = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = db.relationship('User', foreign_keys=[user_id])

    def to_dict(self):
        return {
            'id': self.id,
            'task_id': self.task_id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else 'User',
            'comment': self.comment,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class TaskAttachment(db.Model):
    __tablename__ = 'task_attachments'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    task_id = db.Column(db.Integer, db.ForeignKey('tasks.id', ondelete='CASCADE'), nullable=False)
    uploaded_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    file_name = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_type = db.Column(db.String(100), default='application/pdf')
    file_size = db.Column(db.String(50), default='2.4 MB')
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    uploader = db.relationship('User', foreign_keys=[uploaded_by_id])

    def to_dict(self):
        return {
            'id': self.id,
            'task_id': self.task_id,
            'uploaded_by_id': self.uploaded_by_id,
            'uploaded_by_name': self.uploader.full_name if self.uploader else 'System',
            'file_name': self.file_name,
            'file_path': self.file_path,
            'file_type': self.file_type,
            'file_size': self.file_size,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class TaskDependency(db.Model):
    __tablename__ = 'task_dependencies'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    task_id = db.Column(db.Integer, db.ForeignKey('tasks.id', ondelete='CASCADE'), nullable=False)
    depends_on_task_id = db.Column(db.Integer, db.ForeignKey('tasks.id', ondelete='CASCADE'), nullable=False)
    dependency_type = db.Column(db.String(50), default='Finish-to-Start')
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    task = db.relationship('Task', foreign_keys=[task_id])
    depends_on_task = db.relationship('Task', foreign_keys=[depends_on_task_id])

    def to_dict(self):
        return {
            'id': self.id,
            'task_id': self.task_id,
            'task_title': self.task.title if self.task else None,
            'depends_on_task_id': self.depends_on_task_id,
            'depends_on_task_title': self.depends_on_task.title if self.depends_on_task else None,
            'dependency_type': self.dependency_type,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class AIPrediction(db.Model):
    __tablename__ = 'ai_predictions'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    entity_type = db.Column(db.String(50), nullable=False) # task, project
    entity_id = db.Column(db.Integer, nullable=False)
    model_name = db.Column(db.String(100), default='delay_prediction')
    model_version = db.Column(db.String(50), default='1.2')
    prediction = db.Column(db.String(100), nullable=False)
    probability = db.Column(db.Float, default=0.82)
    confidence = db.Column(db.Float, default=0.91)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'entity_type': self.entity_type,
            'entity_id': self.entity_id,
            'model_name': self.model_name,
            'model_version': self.model_version,
            'prediction': self.prediction,
            'probability': self.probability,
            'confidence': self.confidence,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class AIRecommendation(db.Model):
    __tablename__ = 'ai_recommendations'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    entity_type = db.Column(db.String(50), nullable=False)
    entity_id = db.Column(db.Integer, nullable=False)
    recommendation_type = db.Column(db.String(100), nullable=False)
    rank = db.Column(db.Integer, default=1)
    recommendation = db.Column(db.Text, nullable=False)
    expected_impact = db.Column(db.String(100), default='High')
    risk_level = db.Column(db.String(50), default='Low')
    explanation = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(50), default='Pending') # Pending, Accepted, Dismissed, Applied, Expired
    acted_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    acted_at = db.Column(db.DateTime, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'entity_type': self.entity_type,
            'entity_id': self.entity_id,
            'recommendation_type': self.recommendation_type,
            'rank': self.rank,
            'recommendation': self.recommendation,
            'expected_impact': self.expected_impact,
            'risk_level': self.risk_level,
            'explanation': self.explanation,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'acted_at': self.acted_at.isoformat() if self.acted_at else None
        }

class AIRootCause(db.Model):
    __tablename__ = 'ai_root_causes'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    entity_type = db.Column(db.String(50), nullable=False)
    entity_id = db.Column(db.Integer, nullable=False)
    cause = db.Column(db.String(255), nullable=False)
    probability = db.Column(db.Float, default=0.82)
    evidence = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'entity_type': self.entity_type,
            'entity_id': self.entity_id,
            'cause': self.cause,
            'probability': self.probability,
            'evidence': self.evidence,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class AIScenario(db.Model):
    __tablename__ = 'ai_scenarios'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    created_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    task_id = db.Column(db.Integer, db.ForeignKey('tasks.id', ondelete='CASCADE'), nullable=True)
    change_type = db.Column(db.String(50), nullable=False) # Reassign, Extend Deadline, Reduce Scope
    current_state = db.Column(db.Text, nullable=True)
    proposed_state = db.Column(db.Text, nullable=True)
    predicted_impact = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(50), default='Simulated') # Simulated, Applied, Discarded
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    applied_at = db.Column(db.DateTime, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'created_by_id': self.created_by_id,
            'task_id': self.task_id,
            'change_type': self.change_type,
            'current_state': self.current_state,
            'proposed_state': self.proposed_state,
            'predicted_impact': self.predicted_impact,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'applied_at': self.applied_at.isoformat() if self.applied_at else None
        }

class AuditLog(db.Model):
    __tablename__ = 'audit_logs'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    action = db.Column(db.String(100), nullable=False)
    entity_type = db.Column(db.String(50), nullable=False)
    entity_id = db.Column(db.String(50), nullable=True)
    previous_value = db.Column(db.Text, nullable=True, default='')
    new_value = db.Column(db.Text, nullable=True, default='')
    details = db.Column(db.Text, nullable=True)
    ip_address = db.Column(db.String(50), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    user = db.relationship('User', foreign_keys=[user_id])

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else 'System',
            'user_role': self.user.role if self.user else 'System',
            'action': self.action,
            'entity_type': self.entity_type,
            'entity_id': self.entity_id,
            'previous_value': self.previous_value or 'N/A',
            'new_value': self.new_value or 'N/A',
            'details': self.details,
            'ip_address': self.ip_address,
            'timestamp': self.created_at.isoformat() if self.created_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Notification(db.Model):
    __tablename__ = 'notifications'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    message = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(50), default='info')
    risk_score = db.Column(db.Float, default=0.0)
    risk_level = db.Column(db.String(50), default='Low')
    delivery_channel = db.Column(db.String(100), default='Dashboard Only')
    is_email_sent = db.Column(db.Boolean, default=False)
    is_sms_sent = db.Column(db.Boolean, default=False)
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    user = db.relationship('User', foreign_keys=[user_id])

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'user_email': self.user.email if self.user else None,
            'user_phone': self.user.phone if self.user else None,
            'message': self.message,
            'type': self.type,
            'risk_score': round(self.risk_score, 2),
            'risk_level': self.risk_level or 'Low',
            'delivery_channel': self.delivery_channel or 'Dashboard Only',
            'is_email_sent': self.is_email_sent,
            'is_sms_sent': self.is_sms_sent,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class AIInsight(db.Model):
    __tablename__ = 'ai_insights'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='CASCADE'), nullable=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=True)
    risk_score = db.Column(db.Float, default=0.0)
    risk_category = db.Column(db.String(50), default='Low')
    recommendation = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    project = db.relationship('Project', foreign_keys=[project_id])
    user = db.relationship('User', foreign_keys=[user_id])

    def to_dict(self):
        return {
            'id': self.id,
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else None,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'risk_score': round(self.risk_score, 2),
            'risk_category': self.risk_category,
            'recommendation': self.recommendation,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Team(db.Model):
    __tablename__ = 'teams'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(120), nullable=False, unique=True)
    description = db.Column(db.Text, nullable=True)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='SET NULL'), nullable=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='SET NULL'), nullable=True)
    created_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    department = db.relationship('Department', foreign_keys=[department_id], lazy='joined')
    project = db.relationship('Project', foreign_keys=[project_id], lazy='joined')
    created_by = db.relationship('User', foreign_keys=[created_by_id], lazy='joined')
    members = db.relationship('TeamMember', backref='team', cascade='all, delete-orphan', lazy='selectin')

    def to_dict(self):
        member_list = []
        for m in (self.members or []):
            if m.user:
                member_list.append({
                    'id': m.user.id,
                    'full_name': m.user.full_name,
                    'role': m.user.role,
                    'email': m.user.email,
                    'department_id': m.user.department_id
                })
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description or 'Project Team Collaboration Channel',
            'department_id': self.department_id,
            'department_name': self.department.name if self.department else None,
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else None,
            'created_by_id': self.created_by_id,
            'created_by_name': self.created_by.full_name if self.created_by else 'System',
            'member_count': len(member_list),
            'members': member_list,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class TeamMember(db.Model):
    __tablename__ = 'team_members'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    team_id = db.Column(db.Integer, db.ForeignKey('teams.id', ondelete='CASCADE'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    joined_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    user = db.relationship('User', foreign_keys=[user_id])

    def to_dict(self):
        return {
            'id': self.id,
            'team_id': self.team_id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'user_role': self.user.role if self.user else None,
            'joined_at': self.joined_at.isoformat() if self.joined_at else None
        }

class TeamMessage(db.Model):
    __tablename__ = 'team_messages'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    team_id = db.Column(db.Integer, db.ForeignKey('teams.id', ondelete='CASCADE'), nullable=False)
    sender_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    sender = db.relationship('User', foreign_keys=[sender_id])

    def to_dict(self):
        return {
            'id': self.id,
            'team_id': self.team_id,
            'sender_id': self.sender_id,
            'sender_name': self.sender.full_name if self.sender else 'System',
            'sender_role': self.sender.role if self.sender else 'Member',
            'message': self.message,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Meeting(db.Model):
    __tablename__ = 'meetings'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    title = db.Column(db.String(255), nullable=False)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='SET NULL'), nullable=True)
    host_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    meeting_date = db.Column(db.String(50), nullable=False)
    meeting_time = db.Column(db.String(50), default='10:00 AM')
    duration_minutes = db.Column(db.Integer, default=30)
    status = db.Column(db.String(50), default='Scheduled')
    consent_recording_enabled = db.Column(db.Boolean, default=True)
    meeting_link = db.Column(db.String(255), nullable=True)
    zoom_meeting_id = db.Column(db.String(100), nullable=True)
    zoom_join_url = db.Column(db.String(500), nullable=True)
    zoom_start_url = db.Column(db.String(500), nullable=True)
    agenda = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    project = db.relationship('Project', foreign_keys=[project_id])
    host = db.relationship('User', foreign_keys=[host_id])
    attendees = db.relationship('MeetingAttendee', backref='meeting', cascade='all, delete-orphan')
    record = db.relationship('MeetingRecord', uselist=False, backref='meeting', cascade='all, delete-orphan')

    def to_dict(self):
        attendee_list = [a.to_dict() for a in self.attendees]
        return {
            'id': self.id,
            'title': self.title,
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else 'General Channel',
            'host_id': self.host_id,
            'host_name': self.host.full_name if self.host else 'Host',
            'meeting_date': self.meeting_date,
            'meeting_time': self.meeting_time or '10:00 AM',
            'duration_minutes': self.duration_minutes or 30,
            'status': self.status or 'Scheduled',
            'consent_recording_enabled': self.consent_recording_enabled,
            'meeting_link': self.meeting_link or f"https://meet.enterprise.ai/room/{self.id}",
            'zoom_meeting_id': self.zoom_meeting_id,
            'zoom_join_url': self.zoom_join_url,
            'zoom_start_url': self.zoom_start_url,
            'agenda': self.agenda or 'Project sprint discussion and milestone alignment.',
            'attendee_count': len(attendee_list),
            'attendees': attendee_list,
            'has_ai_record': self.record is not None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class MeetingAttendee(db.Model):
    __tablename__ = 'meeting_attendees'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    meeting_id = db.Column(db.Integer, db.ForeignKey('meetings.id', ondelete='CASCADE'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    consent_given = db.Column(db.Boolean, default=True)

    user = db.relationship('User', foreign_keys=[user_id])

    def to_dict(self):
        return {
            'id': self.id,
            'meeting_id': self.meeting_id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'user_role': self.user.role if self.user else None,
            'consent_given': self.consent_given
        }

class MeetingRecord(db.Model):
    __tablename__ = 'meeting_records'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    meeting_id = db.Column(db.Integer, db.ForeignKey('meetings.id', ondelete='CASCADE'), nullable=False)
    transcript_text = db.Column(db.Text, nullable=True)
    summary_text = db.Column(db.Text, nullable=True)
    key_decisions = db.Column(db.Text, nullable=True)
    action_items_json = db.Column(db.Text, nullable=True)
    recording_url = db.Column(db.String(500), nullable=True)
    audio_stream_url = db.Column(db.String(500), nullable=True)
    is_live_transcript = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        import json
        actions = []
        if self.action_items_json:
            try:
                actions = json.loads(self.action_items_json)
            except Exception:
                pass

        return {
            'id': self.id,
            'meeting_id': self.meeting_id,
            'transcript_text': self.transcript_text,
            'summary_text': self.summary_text,
            'key_decisions': self.key_decisions,
            'action_items': actions,
            'recording_url': self.recording_url,
            'audio_stream_url': self.audio_stream_url,
            'is_live_transcript': self.is_live_transcript,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class TaskReassignment(db.Model):
    __tablename__ = 'task_reassignments'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    task_id = db.Column(db.Integer, db.ForeignKey('tasks.id', ondelete='CASCADE'), nullable=False)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='SET NULL'), nullable=True)
    previous_assignee_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    new_assignee_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    reassigned_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    reason = db.Column(db.Text, nullable=False)
    was_delayed = db.Column(db.Boolean, default=False)
    delay_days = db.Column(db.Integer, default=0)
    previous_employee_status = db.Column(db.String(100), default='Reassigned')
    manager_action = db.Column(db.String(100), default='None')
    manager_action_notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    task = db.relationship('Task', foreign_keys=[task_id], lazy='joined')
    project = db.relationship('Project', foreign_keys=[project_id], lazy='joined')
    previous_assignee = db.relationship('User', foreign_keys=[previous_assignee_id], lazy='joined')
    new_assignee = db.relationship('User', foreign_keys=[new_assignee_id], lazy='joined')
    reassigned_by = db.relationship('User', foreign_keys=[reassigned_by_id], lazy='joined')

    def to_dict(self):
        return {
            'id': self.id,
            'task_id': self.task_id,
            'task_title': self.task.title if self.task else None,
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else None,
            'previous_assignee_id': self.previous_assignee_id,
            'previous_assignee_name': self.previous_assignee.full_name if self.previous_assignee else 'Unassigned',
            'new_assignee_id': self.new_assignee_id,
            'new_assignee_name': self.new_assignee.full_name if self.new_assignee else 'Unassigned',
            'reassigned_by_id': self.reassigned_by_id,
            'reassigned_by_name': self.reassigned_by.full_name if self.reassigned_by else 'Manager',
            'reason': self.reason,
            'was_delayed': self.was_delayed,
            'delay_days': self.delay_days,
            'previous_employee_status': self.previous_employee_status or 'Reassigned',
            'manager_action': self.manager_action or 'None',
            'manager_action_notes': self.manager_action_notes or '',
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class EmployeePerformanceRecord(db.Model):
    __tablename__ = 'employee_performance_records'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    task_id = db.Column(db.Integer, db.ForeignKey('tasks.id', ondelete='SET NULL'), nullable=True)
    issued_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    event_type = db.Column(db.String(100), nullable=False)  # Deadline Missed, Warning Issued, Performance Review
    severity = db.Column(db.String(50), default='Warning')  # Info, Warning, Critical
    notes = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(50), default='Open')
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    user = db.relationship('User', foreign_keys=[user_id], lazy='joined')
    task = db.relationship('Task', foreign_keys=[task_id], lazy='joined')
    issued_by = db.relationship('User', foreign_keys=[issued_by_id], lazy='joined')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'task_id': self.task_id,
            'task_title': self.task.title if self.task else None,
            'issued_by_id': self.issued_by_id,
            'issued_by_name': self.issued_by.full_name if self.issued_by else 'Manager',
            'event_type': self.event_type,
            'severity': self.severity,
            'notes': self.notes or '',
            'status': self.status or 'Open',
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


