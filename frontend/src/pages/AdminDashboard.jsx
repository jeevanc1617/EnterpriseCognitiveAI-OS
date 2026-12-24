import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  Users, 
  UserCheck, 
  Building2, 
  FolderKanban, 
  CheckSquare, 
  FileText, 
  UserPlus
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AddUserWizardModal from '../components/AddUserWizardModal';
import AddEmployeeWizardModal from '../components/AddEmployeeWizardModal';
import AddDepartmentWizardModal from '../components/AddDepartmentWizardModal';

import AIEarlyWarningBanner from '../components/AIEarlyWarningBanner';

const AdminDashboard = () => {
  const navigate = useNavigate();

  // Instant Microsecond Render from Local Cache
  const [stats, setStats] = useState(() => {
    try {
      const cached = localStorage.getItem('cache_admin_stats');
      if (cached) return JSON.parse(cached);
    } catch {}
    return {
      totalUsers: 47,
      activeUsers: 47,
      inactiveUsers: 0,
      totalEmployees: 45,
      departmentsCount: 3,
      activeProjectsCount: 2,
      totalTasksCount: 8,
      atRiskTasksCount: 2,
      onTrackTasksCount: 6
    };
  });

  const [auditLogs, setAuditLogs] = useState(() => {
    try {
      const cached = localStorage.getItem('cache_admin_audit_logs');
      if (cached) return JSON.parse(cached);
    } catch {}
    return [];
  });

  const [loading, setLoading] = useState(() => {
    return !localStorage.getItem('cache_admin_stats');
  });

  // Wizards
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [showAddDept, setShowAddDept] = useState(false);
  const [departmentsList, setDepartmentsList] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [uRes, dRes, pRes, tRes, aRes] = await Promise.all([
        api.get('/users?limit=200'),
        api.get('/departments?limit=50'),
        api.get('/projects?limit=200'),
        api.get('/tasks?limit=200'),
        api.get('/audit-logs?limit=8')
      ]);

      const users = uRes.data.users || [];
      const employees = users.filter(u => u.role === 'Employee');
      const projects = pRes.data.projects || [];
      const activeProjects = projects.filter(p => p.status === 'In Progress' || p.status === 'Planning' || p.status === 'Active');
      const tasks = tRes.data.tasks || [];
      const atRiskTasks = tasks.filter(t => t.priority === 'High' || t.priority === 'Critical' || t.status === 'Blocked' || t.status === 'Pending');
      const onTrackTasks = tasks.filter(t => t.status === 'Completed' || t.status === 'In Progress');

      const updatedStats = {
        totalUsers: users.length,
        activeUsers: users.filter(u => u.is_active).length,
        inactiveUsers: users.filter(u => !u.is_active).length,
        totalEmployees: employees.length,
        departmentsCount: dRes.data.departments?.length || 0,
        activeProjectsCount: activeProjects.length,
        totalTasksCount: tasks.length,
        atRiskTasksCount: atRiskTasks.length,
        onTrackTasksCount: onTrackTasks.length
      };

      setStats(updatedStats);
      localStorage.setItem('cache_admin_stats', JSON.stringify(updatedStats));

      const logs = aRes.data.audit_logs || [];
      setAuditLogs(logs);
      localStorage.setItem('cache_admin_audit_logs', JSON.stringify(logs));

      setDepartmentsList(dRes.data.departments || []);
    } catch (err) {
      console.error("Error loading admin dashboard data", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Organization Telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* PAGE HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold text-indigo-600 uppercase tracking-wider block">
            SYSTEM ADMINISTRATION
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            Organization Overview
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Resource governance and audit telemetry, updated live
          </p>
        </div>

        {/* TOP RIGHT OPERATIONAL STATUS */}
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold self-start md:self-auto shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>All Systems Operational</span>
        </div>
      </div>

      {/* AI EARLY-WARNING SYSTEM BANNER */}
      <AIEarlyWarningBanner onMitigate={fetchDashboardData} />

      {/* 5 METRIC STAT CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
        {/* Card 1: Users */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Users</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.totalUsers}</div>
          <div className="text-xs text-emerald-600 font-bold mt-1">
            {stats.activeUsers} active · {stats.inactiveUsers} inactive
          </div>
        </div>

        {/* Card 2: Employees */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Employees</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.totalEmployees}</div>
          <div className="text-xs text-slate-500 font-medium mt-1">
            across {stats.departmentsCount} departments
          </div>
        </div>

        {/* Card 3: Departments */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Departments</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.departmentsCount}</div>
          <div className="text-xs text-slate-500 font-medium mt-1">
            all active units
          </div>
        </div>

        {/* Card 4: Active Projects */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Active Projects</span>
            <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
              <FolderKanban className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.activeProjectsCount}</div>
          <div className="text-xs text-slate-500 font-medium mt-1">
            in execution
          </div>
        </div>

        {/* Card 5: Tasks */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Tasks</span>
            <div className="p-2 rounded-xl bg-violet-50 text-violet-600">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.totalTasksCount}</div>
          <div className="text-xs text-slate-500 font-medium mt-1">
            <span className="text-rose-600 font-bold">{stats.atRiskTasksCount} at risk</span> · {stats.onTrackTasksCount} on track
          </div>
        </div>
      </div>

      {/* BOTTOM SPLIT: ADMINISTRATIVE QUICK ACTIONS & RECENT ACTIVITY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Administrative Quick Actions (7 Cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <h3 className="font-extrabold text-sm text-slate-900 mb-4">Administrative Quick Actions</h3>
          
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <button
              onClick={() => setShowAddUser(true)}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <UserPlus className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600">Add User</span>
            </button>

            <button
              onClick={() => setShowAddEmp(true)}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <UserCheck className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600">Add Employee</span>
            </button>

            <button
              onClick={() => setShowAddDept(true)}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600">Add Department</span>
            </button>

            <button
              onClick={() => navigate('/org-projects')}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <FolderKanban className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600">View Projects</span>
            </button>

            <button
              onClick={() => navigate('/audit-logs')}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600">Audit Logs</span>
            </button>
          </div>
        </div>

        {/* Right: Recent Activity (5 Cols) Reading Live Database Audit Trail */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-extrabold text-sm text-slate-900">Recent Activity</h3>
              <button onClick={() => navigate('/audit-logs')} className="text-xs font-bold text-indigo-600 hover:underline">
                View all →
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {auditLogs.length === 0 ? (
                <div className="text-slate-400 text-xs">No recent audit log activity</div>
              ) : (
                auditLogs.slice(0, 3).map((log, idx) => (
                  <div key={log.id || idx} className="flex items-start gap-2.5">
                    <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      idx === 0 ? 'bg-emerald-500' : idx === 1 ? 'bg-amber-500' : 'bg-indigo-500'
                    }`}></span>
                    <div>
                      <span className="font-bold text-slate-900">{log.action || 'System Audit Event'}</span> — {log.details || `${log.entity_type} updated`}
                      <span className="text-[10px] text-slate-400 block font-normal font-mono">
                        {log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* WIZARD MODALS */}
      <AddUserWizardModal
        isOpen={showAddUser}
        onClose={() => setShowAddUser(false)}
        departments={departmentsList}
        onUserCreated={fetchDashboardData}
      />
      <AddEmployeeWizardModal
        isOpen={showAddEmp}
        onClose={() => setShowAddEmp(false)}
        departments={departmentsList}
        onEmployeeCreated={fetchDashboardData}
      />
      <AddDepartmentWizardModal
        isOpen={showAddDept}
        onClose={() => setShowAddDept(false)}
        managers={[]}
        onDepartmentCreated={fetchDashboardData}
      />
    </div>
  );
};

export default AdminDashboard;
