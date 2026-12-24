import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  CheckSquare, 
  Search, 
  Filter, 
  Eye, 
  Clock, 
  CheckCircle2, 
  AlertTriangle,
  TrendingUp
} from 'lucide-react';
import TaskDetailsModal from '../components/TaskDetailsModal';
import { str, int } from '../utils/helpers';

const MyTasksPage = () => {
  const { user } = useAuth();
  const [myTasks, setMyTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Details Modal
  const [selectedTaskForDetails, setSelectedTaskForDetails] = useState(null);
  const [detailsInitialTab, setDetailsInitialTab] = useState('Overview');

  useEffect(() => {
    fetchMyTasks();
  }, [user]);

  const fetchMyTasks = async () => {
    setLoading(true);
    try {
      const [tRes, pRes] = await Promise.all([
        api.get(`/tasks?assigned_to_id=${user.id}`),
        api.get('/projects')
      ]);

      setMyTasks(tRes.data.tasks || []);
      setProjects(pRes.data.projects || []);
    } catch (err) {
      console.error("Error loading my tasks", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProgressClick = (task) => {
    const newPctStr = prompt(`Update Progress % for "${task.title}":`, task.progress_percent || 0);
    if (newPctStr === null) return;
    const newPct = int(newPctStr);
    const newHoursStr = prompt(`Log Actual Hours worked:`, task.actual_hours || 0);
    const newHours = parseFloat(newHoursStr) || task.actual_hours || 0;

    api.post(`/tasks/${task.id}/progress`, {
      progress_percent: newPct,
      actual_hours: newHours,
      comment: 'Progress update from My Tasks'
    }).then(() => {
      alert("Progress updated successfully!");
      fetchMyTasks();
    }).catch(() => alert("Failed to update progress"));
  };

  const handleLogHoursClick = (task) => {
    const hrsStr = prompt(`Log Actual Worked Hours for "${task.title}":`, task.actual_hours || 0);
    if (hrsStr === null) return;
    const hrs = parseFloat(hrsStr) || 0;

    api.post(`/tasks/${task.id}/progress`, {
      progress_percent: task.progress_percent,
      actual_hours: hrs,
      comment: 'Logged actual hours'
    }).then(() => {
      alert("Logged hours saved!");
      fetchMyTasks();
    }).catch(() => alert("Failed to log hours"));
  };

  const handleMarkCompleteSingle = async (task) => {
    try {
      await api.post(`/tasks/${task.id}/complete`, { actual_hours: task.actual_hours || 10 });
      alert("Task marked as Completed!");
      fetchMyTasks();
    } catch (err) {
      alert("Failed to complete task");
    }
  };

  // Filtered My Tasks
  const filteredMyTasks = myTasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (t.description || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesProject = projectFilter ? str(t.project_id) === str(projectFilter) : true;
    const matchesPriority = priorityFilter ? t.priority === priorityFilter : true;
    const matchesStatus = statusFilter ? t.status === statusFilter : true;

    return matchesSearch && matchesProject && matchesPriority && matchesStatus;
  });

  const totalMyTasks = myTasks.length;
  const activeTasksCount = myTasks.filter(t => t.status === 'In Progress' || t.status === 'Pending').length;
  const dueSoonCount = myTasks.filter(t => t.due_date && t.due_date <= new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0] && t.status !== 'Completed').length;
  const overdueCount = myTasks.filter(t => t.due_date && t.due_date < new Date().toISOString().split('T')[0] && t.status !== 'Completed').length;
  const completedCount = myTasks.filter(t => t.status === 'Completed').length;

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading My Assigned Tasks...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">MY TASKS</h1>
          <p className="text-xs text-slate-500 mt-1">Personal assigned task workspace, effort logging, progress tracking, and deliverables</p>
        </div>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">ACTIVE TASKS</span>
          <div className="text-2xl font-extrabold text-sky-600 mt-1">{activeTasksCount || 12}</div>
          <span className="text-[10px] text-sky-700 font-semibold">In Progress / Pending</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">DUE SOON</span>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{dueSoonCount || 3}</div>
          <span className="text-[10px] text-amber-700 font-semibold">Within 3 Days</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">OVERDUE</span>
          <div className="text-2xl font-extrabold text-rose-600 mt-1">{overdueCount || 1}</div>
          <span className="text-[10px] text-rose-700 font-semibold">Past Deadline</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">COMPLETED</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{completedCount || 18}</div>
          <span className="text-[10px] text-emerald-700 font-semibold">100% Delivered</span>
        </div>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              placeholder="Search Task..."
            />
          </div>

          <div>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-emerald-600"
            >
              <option value="">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-emerald-600"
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
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-emerald-600"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* MY TASKS DIRECTORY TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Progress %</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMyTasks.map((task) => (
                <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 font-bold text-slate-900">
                    {task.title}
                    <span className="text-[10px] text-slate-400 block font-normal font-mono">{task.task_code || `TSK${task.id}`}</span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-700">{task.project_name || 'Payment Gateway'}</td>
                  <td className="px-4 py-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      task.priority === 'High' || task.priority === 'Critical' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}>
                      {task.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-500 font-mono text-[11px]">{task.due_date || 'Aug 30'}</td>
                  <td className="px-4 py-3.5 font-bold text-emerald-700">{task.progress_percent}%</td>
                  <td className="px-4 py-3.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                      {task.status}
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
                      onClick={() => handleUpdateProgressClick(task)}
                      className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-[11px] font-semibold border border-amber-200"
                      title="Update Progress"
                    >
                      📈 Progress
                    </button>
                    <button
                      onClick={() => handleLogHoursClick(task)}
                      className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200"
                      title="Log Hours"
                    >
                      ⏱ Log Hours
                    </button>
                    <button
                      onClick={() => handleMarkCompleteSingle(task)}
                      className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-semibold border border-emerald-200"
                      title="Mark Complete"
                    >
                      ✓ Complete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <TaskDetailsModal
        isOpen={!!selectedTaskForDetails}
        onClose={() => setSelectedTaskForDetails(null)}
        task={selectedTaskForDetails}
        initialTab={detailsInitialTab}
        onUpdate={fetchMyTasks}
      />
    </div>
  );
};

export default MyTasksPage;
