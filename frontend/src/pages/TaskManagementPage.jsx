import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  CheckSquare, 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  UserCheck, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle,
  Clock
} from 'lucide-react';
import TaskModal from '../components/TaskModal';
import TaskDetailsModal from '../components/TaskDetailsModal';
import DependencyImpactModal from '../components/DependencyImpactModal';
import ReassignTaskModal from '../components/ReassignTaskModal';
import { str, int } from '../utils/helpers';

const TaskManagementPage = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [delayedTasks, setDelayedTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');

  const [impactTaskId, setImpactTaskId] = useState(null);
  const [showImpactModal, setShowImpactModal] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedTaskForDetails, setSelectedTaskForDetails] = useState(null);
  const [detailsInitialTab, setDetailsInitialTab] = useState('Overview');
  const [taskToReassign, setTaskToReassign] = useState(null);

  useEffect(() => {
    if (user) {
      fetchTaskManagementData();
    }
  }, [user]);

  const fetchTaskManagementData = async () => {
    setLoading(true);
    try {
      const [tRes, pRes, uRes, dRes] = await Promise.allSettled([
        api.get('/tasks'),
        api.get('/projects'),
        api.get('/users?role=Employee'),
        api.get('/tasks/delayed')
      ]);

      const allTasks = tRes.status === 'fulfilled' ? (tRes.value.data.tasks || []) : [];
      const scopedTasks = (user?.role === 'Employee')
        ? allTasks.filter(t => str(t.assigned_to_id) === str(user.id))
        : allTasks;

      setTasks(scopedTasks);
      setProjects(pRes.status === 'fulfilled' ? (pRes.value.data.projects || []) : []);
      setEmployees(uRes.status === 'fulfilled' ? (uRes.value.data.users || []) : []);
      setDelayedTasks(dRes.status === 'fulfilled' ? (dRes.value.data.delayed_tasks || []) : []);
    } catch (err) {
      console.error("Error loading tasks management page", err);
    } finally {
      setLoading(false);
    }
  };

  const handleReassignTask = (task) => {
    setTaskToReassign(task);
  };

  const handleReassignmentSuccess = (resData) => {
    setToastMsg(resData?.message || 'Task reassigned and notifications dispatched!');
    setTimeout(() => setToastMsg(''), 5000);
    fetchTaskManagementData();
  };

  const handleMarkCompleteSingle = async (task) => {
    try {
      await api.put(`/tasks/${task.id}`, { status: 'Completed', progress_percent: 100 });
      setToastMsg(`Task "${task.title}" marked as Completed!`);
      setTimeout(() => setToastMsg(''), 4000);
      fetchTaskManagementData();
    } catch (err) {
      alert("Failed to mark complete");
    }
  };

  // Filtered Tasks
  const filteredTasks = tasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (t.description || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesProject = projectFilter ? str(t.project_id) === str(projectFilter) : true;
    const matchesAssignee = assigneeFilter ? str(t.assigned_to_id) === str(assigneeFilter) : true;
    const matchesPriority = priorityFilter ? t.priority === priorityFilter : true;
    const matchesStatus = statusFilter ? t.status === statusFilter : true;

    return matchesSearch && matchesProject && matchesAssignee && matchesPriority && matchesStatus;
  });

  const totalTasks = tasks.length;
  const inProgressTasks = tasks.filter(t => t.status === 'In Progress').length;
  const completedTasks = tasks.filter(t => t.status === 'Completed').length;
  const todayIso = new Date().toISOString().split('T')[0];
  const overdueTasksList = tasks.filter(t => t.is_delayed || (t.due_date && t.due_date < todayIso && t.status !== 'Completed' && t.status !== 'Cancelled'));
  const overdueTasks = overdueTasksList.length;
  const atRiskTasks = tasks.filter(t => t.priority === 'High' || t.priority === 'Critical' || t.priority === 'Urgent').length;

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Task Control & Governance Directory...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl font-bold text-xs flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">TASK MANAGEMENT</h1>
          <p className="text-xs text-slate-500 mt-1">Central location for creating, assigning, tracking effort, delay alerts, and smart task reassignment</p>
        </div>

        {(user?.role === 'Admin' || user?.role === 'Manager') && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-indigo-600/20 flex items-center gap-2 transition-all self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Create Task
          </button>
        )}
      </div>

      {/* DELAYED TASKS MANAGER ALERT BANNER */}
      {overdueTasksList.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-rose-100 text-rose-700 rounded-xl">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-rose-900 text-sm">
                  Deadline Missed — {overdueTasksList.length} Delayed Task(s) Detected
                </h3>
                <p className="text-xs text-rose-700">
                  Employees missed assigned deadlines. Review status, issue warnings or performance reviews, and reassign to available team members.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {overdueTasksList.slice(0, 4).map((dt) => (
              <div key={dt.id} className="bg-white border border-rose-200 p-3 rounded-2xl flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-extrabold text-xs text-slate-900 truncate">{dt.title}</div>
                  <div className="text-[11px] text-rose-700 font-semibold">
                    Assignee: {dt.assigned_to_name || 'Unassigned'} · Due: {dt.due_date} ({dt.delay_days ? `${dt.delay_days}d overdue` : 'Overdue'})
                  </div>
                </div>
                {(user?.role === 'Admin' || user?.role === 'Manager') && (
                  <button
                    onClick={() => handleReassignTask(dt)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-[11px] shrink-0 shadow-xs"
                  >
                    Reassign Task
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">TOTAL TASKS</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalTasks}</div>
          <span className="text-[10px] text-sky-600 font-semibold">Project Scope</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">IN PROGRESS</span>
          <div className="text-2xl font-extrabold text-sky-600 mt-1">{inProgressTasks}</div>
          <span className="text-[10px] text-sky-700 font-semibold">Active Development</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">COMPLETED</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{completedTasks}</div>
          <span className="text-[10px] text-emerald-700 font-semibold">100% Delivered</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">OVERDUE / DELAYED</span>
          <div className="text-2xl font-extrabold text-rose-600 mt-1">{overdueTasks}</div>
          <span className="text-[10px] text-rose-700 font-semibold">Past Target Due Date</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">AT RISK</span>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{atRiskTasks}</div>
          <span className="text-[10px] text-amber-700 font-semibold">High / Critical Priority</span>
        </div>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              placeholder="Search Task..."
            />
          </div>

          <div>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="">All Assignees</option>
              {employees.map(e => (
                <option key={e.id} value={e.id}>{e.full_name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* TASK DIRECTORY TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Progress %</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((task) => (
                <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 font-bold text-slate-900">
                    {task.title}
                    <span className="text-[10px] text-slate-400 block font-normal font-mono">{task.task_code || `TSK${task.id}`}</span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-700">{task.project_name || 'Payment Gateway'}</td>
                  <td className="px-4 py-3.5 text-indigo-700 font-semibold">{task.assigned_to_name || 'Rahul Kumar'}</td>
                  <td className="px-4 py-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      task.priority === 'High' || task.priority === 'Critical' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}>
                      {task.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-bold text-emerald-700">{task.progress_percent}%</td>
                  <td className="px-4 py-3.5 text-slate-500 font-mono text-[11px]">
                    {task.due_date || 'N/A'}
                    {(task.is_delayed || (task.due_date && task.due_date < todayIso && task.status !== 'Completed' && task.status !== 'Cancelled')) && (
                      <span className="block mt-0.5 text-[9px] font-extrabold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded w-fit">
                        DELAYED {task.delay_days ? `(+${task.delay_days}d)` : ''}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      task.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      task.is_delayed ? 'bg-rose-50 text-rose-700 border-rose-200' :
                      'bg-sky-50 text-sky-700 border-sky-200'
                    }`}>
                      {task.is_delayed && task.status !== 'Completed' ? `${task.status} (Delayed)` : task.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right space-x-1">
                    <button
                      onClick={() => { setDetailsInitialTab('Overview'); setSelectedTaskForDetails(task); }}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                      title="👁 View Details"
                    >
                      👁 View
                    </button>
                    <button
                      onClick={() => { setDetailsInitialTab('Overview'); setSelectedTaskForDetails(task); }}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                      title="✏ Edit Task"
                    >
                      ✏ Edit
                    </button>
                    {(user?.role === 'Admin' || user?.role === 'Manager') && (
                      <button
                        onClick={() => handleReassignTask(task)}
                        className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200"
                        title="👤 Reassign Task"
                      >
                        👤 Reassign
                      </button>
                    )}
                    <button
                      onClick={() => { setDetailsInitialTab('Overview'); setSelectedTaskForDetails(task); }}
                      className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-[11px] font-semibold border border-amber-200"
                      title="📈 Update Progress"
                    >
                      📈 Progress
                    </button>
                    <button
                      onClick={() => handleMarkCompleteSingle(task)}
                      className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-semibold border border-emerald-200"
                      title="✓ Mark Complete"
                    >
                      ✓ Complete
                    </button>
                    <button
                      onClick={() => { setImpactTaskId(task.id); setShowImpactModal(true); }}
                      className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-[11px] font-semibold border border-amber-200"
                      title="🌿 Dependency Impact Analysis"
                    >
                      🌿 Impact
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* DEPENDENCY IMPACT MODAL */}
        <DependencyImpactModal
          isOpen={showImpactModal}
          onClose={() => setShowImpactModal(false)}
          taskId={impactTaskId}
        />
      </div>

      {/* Modals */}
      <TaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        projects={projects}
        onTaskCreated={fetchTaskManagementData}
      />

      <TaskDetailsModal
        isOpen={!!selectedTaskForDetails}
        onClose={() => setSelectedTaskForDetails(null)}
        task={selectedTaskForDetails}
        initialTab={detailsInitialTab}
        onUpdate={fetchTaskManagementData}
      />

      <ReassignTaskModal
        isOpen={!!taskToReassign}
        onClose={() => setTaskToReassign(null)}
        task={taskToReassign}
        onReassigned={handleReassignmentSuccess}
      />
    </div>
  );
};

export default TaskManagementPage;
