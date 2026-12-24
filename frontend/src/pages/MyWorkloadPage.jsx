import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BarChart3, Clock, CheckSquare, Layers, AlertCircle, CheckCircle2 } from 'lucide-react';

const MyWorkloadPage = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [workloadInfo, setWorkloadInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyWorkloadData();
  }, []);

  const fetchMyWorkloadData = async () => {
    setLoading(true);
    try {
      const [tRes, wRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/reports/employee')
      ]);

      const empTasks = (tRes.data.tasks || []).filter(t => str(t.assigned_to_id) === str(user.id) && t.status !== 'Completed');
      setTasks(empTasks);
      setWorkloadInfo(wRes.data.personal_workload || { assigned_active_hours: 0, workload_percent: 0, workload_status: 'Normal' });
    } catch (err) {
      console.error("Error loading my workload", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !workloadInfo) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading My Workload Capacity...
      </div>
    );
  }

  const assignedHrs = workloadInfo.assigned_active_hours || 0;
  const capacityHrs = 40.0;
  const availHrs = Math.max(0, capacityHrs - assignedHrs);
  const workloadPct = workloadInfo.workload_percent || Math.round((assignedHrs / capacityHrs) * 100);

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Workload & Capacity</h1>
          <p className="text-xs text-slate-500 mt-1">Personal weekly capacity metrics and active task breakdown</p>
        </div>
      </div>

      {/* EMPLOYEE PAGE 4 STATISTICS GRID */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Current Workload</span>
          <div className="text-2xl font-extrabold text-indigo-600 mt-1">{workloadPct}%</div>
          <span className="text-[10px] text-indigo-700 font-semibold">{workloadInfo.workload_status}</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Assigned Hours</span>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{assignedHrs} hrs</div>
          <span className="text-[10px] text-amber-700 font-semibold">Active Workload</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Available Hours</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{availHrs} hrs</div>
          <span className="text-[10px] text-emerald-700 font-semibold">Remaining Capacity</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Weekly Standard Capacity</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{capacityHrs} hrs</div>
          <span className="text-[10px] text-sky-600 font-semibold">Standard Full-Time</span>
        </div>
      </div>

      {/* EMPLOYEE PAGE 4 VISUALIZATION CARD */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Workload Capacity Meter</h2>
        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex justify-between items-center text-xs font-bold text-slate-900">
            <span>Capacity Utilization</span>
            <span className="text-indigo-600 text-sm font-extrabold">{workloadPct}%</span>
          </div>

          <div className="w-full bg-slate-200 rounded-full h-4 overflow-hidden border border-slate-300">
            <div
              className={`h-4 rounded-full transition-all ${
                workloadPct > 90 ? 'bg-rose-500' :
                workloadPct > 70 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, workloadPct)}%` }}
            ></div>
          </div>

          <div className="flex justify-between text-xs text-slate-500 font-semibold pt-1">
            <span>Available: <strong className="text-emerald-700">{availHrs} hrs</strong></span>
            <span>Assigned: <strong className="text-amber-700">{assignedHrs} hrs</strong></span>
            <span>Capacity: <strong className="text-slate-900">{capacityHrs} hrs</strong></span>
          </div>
        </div>
      </div>

      {/* TASK BREAKDOWN TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Task Breakdown Contributing to Workload</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Task Title</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Estimated Hours</th>
                <th className="px-4 py-3">Actual Hours Logged</th>
                <th className="px-4 py-3">Progress %</th>
                <th className="px-4 py-3">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 font-bold text-slate-900">{t.title}</td>
                  <td className="px-4 py-3.5 text-slate-600">{t.project_name}</td>
                  <td className="px-4 py-3.5 font-bold text-amber-700">{t.estimated_hours} hrs</td>
                  <td className="px-4 py-3.5 font-bold text-indigo-700">{t.actual_hours} hrs</td>
                  <td className="px-4 py-3.5 font-bold text-emerald-700">{t.progress_percent}%</td>
                  <td className="px-4 py-3.5 text-slate-500 font-mono text-[11px]">{t.due_date || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MyWorkloadPage;
