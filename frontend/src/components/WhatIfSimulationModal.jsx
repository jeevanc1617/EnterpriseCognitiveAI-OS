import React, { useState } from 'react';
import { X, Sliders, ArrowRight, CheckCircle2, RefreshCw, TrendingDown } from 'lucide-react';
import api from '../services/api';

const WhatIfSimulationModal = ({ isOpen, onClose, tasks, employees, onDecisionAccepted }) => {
  const [selectedTaskId, setSelectedTaskId] = useState(tasks[0]?.id || '');
  const [selectedTargetUserId, setSelectedTargetUserId] = useState(employees[0]?.id || '');
  const [simulation, setSimulation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);

  if (!isOpen) return null;

  const handleRunSimulation = async (e) => {
    e.preventDefault();
    if (!selectedTaskId || !selectedTargetUserId) return;
    setLoading(true);
    try {
      const res = await api.post('/ai/what-if-simulation', {
        task_id: selectedTaskId,
        target_user_id: selectedTargetUserId
      });
      setSimulation(res.data.simulation);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to run What-If simulation");
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptChange = async () => {
    if (!simulation) return;
    setApplying(true);
    try {
      const res = await api.post('/api/ai/accept-what-if', {
        task_id: simulation.task.id,
        target_user_id: simulation.target_employee.id
      });
      alert(res.data.message);
      onDecisionAccepted();
      onClose();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to accept simulation");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <Sliders className="w-5 h-5 text-indigo-600" />
            What-If Decision Support Simulator (Manager Exclusive)
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Controls Form */}
          <form onSubmit={handleRunSimulation} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold uppercase text-slate-500">Configure Hypothetical Scenario</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Task to Reassign</label>
                <select
                  value={selectedTaskId}
                  onChange={(e) => { setSelectedTaskId(e.target.value); setSimulation(null); }}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                >
                  <option value="">Select Task</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      Task #{t.id}: {t.title} ({t.assigned_to_name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Move Task → Target Employee</label>
                <select
                  value={selectedTargetUserId}
                  onChange={(e) => { setSelectedTargetUserId(e.target.value); setSimulation(null); }}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                >
                  <option value="">Select Target Employee</option>
                  {employees.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({u.job_title || 'Staff'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !selectedTaskId || !selectedTargetUserId}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Calculating Telemetry Simulation...' : 'Simulate What-If Impact'}
            </button>
          </form>

          {/* SIMULATION TELEMETRY COMPARISON DISPLAY */}
          {simulation && (
            <div className="space-y-6 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">What-If Telemetry Comparison</h4>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                  <TrendingDown className="w-3.5 h-3.5" />
                  Project Risk Reduced by {simulation.improvement_summary.project_risk_delta}%
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* CURRENT SCENARIO CARD */}
                <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block border-b border-slate-200 pb-2">
                    Current Live Scenario
                  </span>

                  <div className="space-y-2 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Source Employee ({simulation.source_employee.name})</span>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {simulation.current_scenario.source_tasks_count} Tasks • {simulation.current_scenario.source_workload_pct}% Workload
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1.5">
                        <div className="bg-rose-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, simulation.current_scenario.source_workload_pct)}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Target Employee ({simulation.target_employee.name})</span>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {simulation.current_scenario.target_tasks_count} Tasks • {simulation.current_scenario.target_workload_pct}% Workload
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1.5">
                        <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, simulation.current_scenario.target_workload_pct)}%` }}></div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                        <span className="text-slate-500 block text-[10px]">Project Risk</span>
                        <span className="font-bold text-rose-600 text-sm">{simulation.current_scenario.project_risk_pct}%</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                        <span className="text-slate-500 block text-[10px]">Task Delay Risk</span>
                        <span className="font-bold text-amber-600 text-sm">{simulation.current_scenario.task_delay_prob_pct}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* PROPOSED SCENARIO CARD */}
                <div className="bg-indigo-50/70 border border-indigo-200 p-5 rounded-2xl space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-900 block border-b border-indigo-200 pb-2">
                    Proposed What-If Scenario
                  </span>

                  <div className="space-y-2 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-indigo-100">
                      <span className="text-indigo-800 block text-[10px]">Source Employee ({simulation.source_employee.name})</span>
                      <div className="font-bold text-emerald-700 mt-0.5">
                        {simulation.proposed_scenario.source_tasks_count} Tasks • {simulation.proposed_scenario.source_workload_pct}% Workload (Relieved)
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1.5">
                        <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, simulation.proposed_scenario.source_workload_pct)}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-indigo-100">
                      <span className="text-indigo-800 block text-[10px]">Target Employee ({simulation.target_employee.name})</span>
                      <div className="font-bold text-indigo-900 mt-0.5">
                        {simulation.proposed_scenario.target_tasks_count} Tasks • {simulation.proposed_scenario.target_workload_pct}% Workload
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1.5">
                        <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${Math.min(100, simulation.proposed_scenario.target_workload_pct)}%` }}></div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="bg-white p-2.5 rounded-xl border border-indigo-100">
                        <span className="text-slate-500 block text-[10px]">Project Risk</span>
                        <span className="font-bold text-emerald-600 text-sm">{simulation.proposed_scenario.project_risk_pct}%</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-indigo-100">
                        <span className="text-slate-500 block text-[10px]">Task Delay Risk</span>
                        <span className="font-bold text-emerald-600 text-sm">{simulation.proposed_scenario.task_delay_prob_pct}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ACCEPT / REJECT ACTION BUTTONS */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSimulation(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Reject & Discard Scenario
                </button>

                <button
                  type="button"
                  disabled={applying}
                  onClick={handleAcceptChange}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/20"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {applying ? 'Applying Change...' : 'Accept Proposed Change'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WhatIfSimulationModal;
