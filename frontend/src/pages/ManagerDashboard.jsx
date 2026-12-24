import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  FolderKanban, 
  CheckSquare, 
  BarChart3, 
  ShieldAlert, 
  Plus, 
  Sparkles,
  AlertTriangle,
  UserCheck,
  CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AddProjectWizardModal from '../components/AddProjectWizardModal';
import TaskModal from '../components/TaskModal';
import ReassignTaskModal from '../components/ReassignTaskModal';
import AIEarlyWarningBanner from '../components/AIEarlyWarningBanner';

const ManagerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(() => {
    try {
      const cached = localStorage.getItem('cache_manager_stats');
      if (cached) return JSON.parse(cached);
    } catch {}
    return {
      teamMembers: 0,
      activeProjects: 0,
      activeTasks: 0,
      avgWorkload: 0,
      overloadedCount: 0
    };
  });

  const [projectsList, setProjectsList] = useState([]);
  const [tasksList, setTasksList] = useState([]);
  const [delayedTasks, setDelayedTasks] = useState([]);
  const [employeesList, setEmployeesList] = useState([]);
  const [departmentsList, setDepartmentsList] = useState([]);
  const [managersList, setManagersList] = useState([]);
  const [loading, setLoading] = useState(() => {
    return !localStorage.getItem('cache_manager_stats');
  });
  const [toastMsg, setToastMsg] = useState('');

  // Modals
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [taskToReassign, setTaskToReassign] = useState(null);

  useEffect(() => {
    if (user) {
      fetchManagerDashboardData();
    }
  }, [user]);

  const fetchManagerDashboardData = async () => {
    try {
      const [pRes, tRes, eRes, wRes, dRes, delRes, mRes] = await Promise.allSettled([
        api.get('/projects'),
        api.get('/tasks'),
        api.get('/employees'),
        api.get('/ai/workload-analytics'),
        api.get('/departments'),
        api.get('/tasks/delayed'),
        api.get('/users?role=Manager')
      ]);

      const projects = pRes.status === 'fulfilled' ? (pRes.value.data.projects || []) : [];
      const tasks = tRes.status === 'fulfilled' ? (tRes.value.data.tasks || []) : [];
      const employees = eRes.status === 'fulfilled' ? (eRes.value.data.employees || []) : [];
      const workloadMetrics = wRes.status === 'fulfilled' ? (wRes.value.data.workload_analytics || []) : [];
      const delayed = delRes.status === 'fulfilled' ? (delRes.value.data.delayed_tasks || []) : [];

      const overloaded = workloadMetrics.filter(m => m.workload_percent > 100).length;
      const avgW = workloadMetrics.length > 0
        ? Math.round(workloadMetrics.reduce((sum, m) => sum + (m.workload_percent || 0), 0) / workloadMetrics.length)
        : 0;

      setProjectsList(projects);
      setTasksList(tasks);
      setDelayedTasks(delayed);
      setEmployeesList(employees);
      setDepartmentsList(dRes.status === 'fulfilled' ? (dRes.value.data.departments || []) : []);
      setManagersList(mRes.status === 'fulfilled' ? (mRes.value.data.users || []) : []);

      const activeTasksCount = tasks.filter(t => t.status !== 'Completed' && t.status !== 'Cancelled').length;

      const newStats = {
        teamMembers: employees.length,
        activeProjects: projects.length,
        activeTasks: activeTasksCount,
        avgWorkload: avgW,
        overloadedCount: overloaded
      };

      setStats(newStats);
      localStorage.setItem('cache_manager_stats', JSON.stringify(newStats));
    } catch (err) {
      console.error("Error loading Manager Dashboard data", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="p-8 text-center text-slate-500 font-sans">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Department Telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl font-bold text-xs flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* PAGE HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold text-indigo-600 uppercase tracking-wider block">
            DEPARTMENT MANAGEMENT
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            Team & Project Operations
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Authorized resource overview for {user?.full_name || 'Manager'} ({user?.role || 'Manager'})
          </p>
        </div>

        {/* TOP RIGHT QUICK ACTIONS */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCreateProject(true)}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            Create Project
          </button>
          <button
            onClick={() => setShowCreateTask(true)}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-md flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            Create Task
          </button>
        </div>
      </div>

      {/* AI EARLY-WARNING SYSTEM BANNER */}
      <AIEarlyWarningBanner onMitigate={fetchManagerDashboardData} />

      {/* 5 METRIC STAT CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Team Members</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.teamMembers}</div>
          <div className="text-xs text-slate-500 font-medium mt-1">in authorized team</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Active Projects</span>
            <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
              <FolderKanban className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.activeProjects}</div>
          <div className="text-xs text-slate-500 font-medium mt-1">department scope</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Active Tasks</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.activeTasks}</div>
          <div className="text-xs text-slate-500 font-medium mt-1">in execution</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Avg Workload</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.avgWorkload}%</div>
          <div className="text-xs text-emerald-600 font-bold mt-1">Balanced Capacity</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Delayed / Overdue</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{delayedTasks.length}</div>
          <div className="text-xs text-rose-600 font-bold mt-1">
            {delayedTasks.length > 0 ? 'Needs Reassignment' : 'On Schedule'}
          </div>
        </div>
      </div>

      {/* BOTTOM SPLIT: QUICK ACTIONS & DELAYED TASK REASSIGNMENT ALERTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Quick Actions (6 Cols) */}
        <div className="lg:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <h3 className="font-extrabold text-sm text-slate-900 mb-4">Department Management Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              onClick={() => setShowCreateProject(true)}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <FolderKanban className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 text-center">New Project</span>
            </button>

            <button
              onClick={() => setShowCreateTask(true)}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <CheckSquare className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 text-center">New Task</span>
            </button>

            <button
              onClick={() => navigate('/tasks')}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <UserCheck className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 text-center">Reassign Tasks</span>
            </button>

            <button
              onClick={() => navigate('/team-chat')}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 text-center">Team Chat</span>
            </button>
          </div>
        </div>

        {/* Right: Delayed Tasks & Reassignment Queue (6 Cols) */}
        <div className="lg:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Delayed Tasks & Reassignment Alerts</span>
            </h3>
            <button onClick={() => navigate('/tasks')} className="text-xs font-bold text-indigo-600 hover:underline">
              Manage All Tasks →
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            {delayedTasks.length === 0 ? (
              <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-xl flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <strong className="text-slate-900 block font-bold">All Tasks Within Deadline</strong>
                  <span className="text-slate-600 block mt-0.5">No overdue tasks detected across active projects.</span>
                </div>
              </div>
            ) : (
              delayedTasks.slice(0, 3).map((dt) => (
                <div key={dt.id} className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-xl flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <strong className="text-slate-900 block font-bold truncate">{dt.title}</strong>
                    <span className="text-rose-700 font-semibold block mt-0.5 text-[11px]">
                      {dt.assigned_to_name || 'Unassigned'} · Missed deadline {dt.due_date} (+{dt.delay_days}d)
                    </span>
                  </div>
                  <button
                    onClick={() => setTaskToReassign(dt)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-[11px] shrink-0 shadow-xs"
                  >
                    Reassign
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* WIZARDS & REASSIGN MODAL */}
      <AddProjectWizardModal
        isOpen={showCreateProject}
        onClose={() => setShowCreateProject(false)}
        departments={departmentsList}
        managers={managersList.length > 0 ? managersList : employeesList}
        onProjectCreated={fetchManagerDashboardData}
      />
      <TaskModal
        isOpen={showCreateTask}
        onClose={() => setShowCreateTask(false)}
        projects={projectsList}
        onTaskCreated={fetchManagerDashboardData}
      />
      <ReassignTaskModal
        isOpen={!!taskToReassign}
        onClose={() => setTaskToReassign(null)}
        task={taskToReassign}
        onReassigned={(resData) => {
          setToastMsg(resData?.message || 'Task reassigned & notifications sent!');
          setTimeout(() => setToastMsg(''), 5000);
          fetchManagerDashboardData();
        }}
      />
    </div>
  );
};

export default ManagerDashboard;
