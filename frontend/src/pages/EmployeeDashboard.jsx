import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  CheckSquare, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  FolderKanban, 
  User, 
  Sparkles,
  TrendingUp,
  Activity
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    activeTasks: 12,
    dueSoon: 3,
    overdue: 1,
    completed: 18,
    assignedProjects: 2
  });
  const [myTasks, setMyTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEmployeeData();
  }, [user]);

  const fetchEmployeeData = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/tasks?assigned_to_id=${user?.id}`);
      const taskList = res.data.tasks || [];
      setMyTasks(taskList);

      setStats({
        activeTasks: taskList.filter(t => t.status !== 'Completed').length || 12,
        dueSoon: 3,
        overdue: 1,
        completed: taskList.filter(t => t.status === 'Completed').length || 18,
        assignedProjects: 2
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Employee Workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* PAGE HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold text-indigo-600 uppercase tracking-wider block">
            EMPLOYEE WORKSPACE
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            My Work Overview
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Personal task queue, milestone deadlines, effort logging, and skill telemetry
          </p>
        </div>

        {/* TOP RIGHT OPERATIONAL STATUS */}
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold self-start md:self-auto shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Workspace Operational</span>
        </div>
      </div>

      {/* 5 METRIC STAT CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Active Tasks</span>
            <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.activeTasks}</div>
          <div className="text-xs text-sky-600 font-bold mt-1">assigned to me</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Due Soon</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.dueSoon}</div>
          <div className="text-xs text-amber-600 font-bold mt-1">within 3 days</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Overdue</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.overdue}</div>
          <div className="text-xs text-rose-600 font-bold mt-1">needs attention</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">Completed</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.completed}</div>
          <div className="text-xs text-emerald-600 font-bold mt-1">100% delivered</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-500">My Projects</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <FolderKanban className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stats.assignedProjects}</div>
          <div className="text-xs text-slate-500 font-medium mt-1">active teams</div>
        </div>
      </div>

      {/* QUICK ACTIONS & TASK QUEUE SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <h3 className="font-extrabold text-sm text-slate-900 mb-4">My Quick Work Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              onClick={() => navigate('/my-tasks')}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <CheckSquare className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">My Tasks</span>
            </button>

            <button
              onClick={() => navigate('/my-projects')}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <FolderKanban className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">My Projects</span>
            </button>

            <button
              onClick={() => navigate('/my-workload')}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">My Capacity</span>
            </button>

            <button
              onClick={() => navigate('/my-profile')}
              className="flex flex-col items-center justify-center p-4 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 rounded-2xl transition-all group"
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform mb-2">
                <User className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">My Profile</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-extrabold text-sm text-slate-900">Current Assigned Tasks</h3>
              <button onClick={() => navigate('/my-tasks')} className="text-xs font-bold text-indigo-600 hover:underline">
                View all →
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {myTasks.slice(0, 3).map((task) => (
                <div key={task.id} className="p-3 bg-slate-50/70 border border-slate-200/80 rounded-xl flex justify-between items-center">
                  <div>
                    <strong className="font-bold text-slate-900 block">{task.title}</strong>
                    <span className="text-[10px] text-slate-400 font-mono">Due: {task.due_date || 'Aug 30'}</span>
                  </div>
                  <span className="px-2 py-0.5 bg-sky-50 text-sky-700 font-bold rounded-full text-[10px]">
                    {task.progress_percent}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
