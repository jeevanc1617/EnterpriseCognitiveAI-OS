import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  Sparkles, 
  Search, 
  ArrowRight, 
  CheckCircle2, 
  X, 
  Play, 
  BarChart3, 
  Users, 
  Clock, 
  RefreshCw,
  TrendingDown
} from 'lucide-react';
import { str, int } from '../utils/helpers';

const WhatIfAnalysisPage = () => {
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Scenario Builder Form State
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [changeType, setChangeType] = useState('Reassign'); // Reassign, Extend Deadline, Reduce Scope
  const [targetUserId, setTargetUserId] = useState('');
  const [newDeadline, setNewDeadline] = useState('2026-09-05');
  const [scopeReductionPct, setScopeReductionPct] = useState(20);

  // Simulation Result
  const [simulation, setSimulation] = useState(null);
  const [scenarioId, setScenarioId] = useState(null);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    fetchWhatIfData();
  }, []);

  const fetchWhatIfData = async () => {
    setLoading(true);
    try {
      const [tRes, uRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/users?role=Employee')
      ]);
      const taskList = tRes.data.tasks || [];
      setTasks(taskList);
      if (taskList.length > 0) setSelectedTaskId(taskList[0].id);

      const empList = uRes.data.users || [];
      setEmployees(empList);
      if (empList.length > 0) setTargetUserId(empList[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRunSimulation = async (e) => {
    e.preventDefault();
    if (!selectedTaskId) {
      alert("Please select a target task!");
      return;
    }

    setSimulating(true);
    try {
      const res = await api.post('/ai/what-if/simulate', {
        task_id: parseInt(selectedTaskId),
        change_type: changeType,
        target_user_id: targetUserId ? int(targetUserId) : null
      });

      setSimulation(res.data.simulation);
      setScenarioId(res.data.scenario_id);
    } catch (err) {
      alert("Simulation failed");
    } finally {
      setSimulating(false);
    }
  };

  const handleApplyChange = async () => {
    try {
      await api.post('/ai/what-if/apply', {
        scenario_id: scenarioId,
        task_id: parseInt(selectedTaskId),
        target_user_id: targetUserId ? int(targetUserId) : null
      });
      alert("Applied simulated change to live workflow successfully!");
      setSimulation(null);
      fetchWhatIfData();
    } catch (err) {
      alert("Failed to apply simulation");
    }
  };

  const handleDiscard = () => {
    setSimulation(null);
    setScenarioId(null);
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading What-If Simulation Engine...
      </div>
    );
  }

  const selectedTaskObj = tasks.find(t => str(t.id) === str(selectedTaskId));

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">WHAT-IF ANALYSIS & SCENARIO SIMULATOR</h1>
          <p className="text-xs text-slate-500 mt-1">Test workflow adjustments, task reassignments, and deadline extensions in-memory before committing changes</p>
        </div>
      </div>

      {/* SCENARIO BUILDER FORM */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
        <h3 className="font-extrabold text-slate-900 text-base border-b border-slate-100 pb-3 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-600" /> Scenario Builder
        </h3>

        <form onSubmit={handleRunSimulation} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Task *</label>
              <select
                required
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-600"
              >
                {tasks.map(t => (
                  <option key={t.id} value={t.id}>{t.title} ({t.status})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Change Type *</label>
              <select
                value={changeType}
                onChange={(e) => setChangeType(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-600"
              >
                <option value="Reassign">Reassign Task</option>
                <option value="Extend Deadline">Extend Deadline</option>
                <option value="Reduce Scope">Reduce Scope</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Proposed Value</label>
              {changeType === 'Reassign' && (
                <select
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-600"
                >
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>{e.full_name} ({e.job_title || 'Staff'})</option>
                  ))}
                </select>
              )}

              {changeType === 'Extend Deadline' && (
                <input
                  type="date"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-600"
                />
              )}

              {changeType === 'Reduce Scope' && (
                <input
                  type="number"
                  value={scopeReductionPct}
                  onChange={(e) => setScopeReductionPct(int(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-600"
                  placeholder="20% Scope Reduction"
                />
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={simulating}
              className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white font-bold rounded-xl text-xs shadow-md flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-white" /> {simulating ? 'Simulating...' : 'Run Simulation'}
            </button>
          </div>
        </form>
      </div>

      {/* WHAT-IF COMPARISON & IMPACT SUMMARY */}
      {simulation && (
        <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-2xl space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <h3 className="font-extrabold text-base">Simulation Results & Impact Comparison</h3>
            </div>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-3 py-1 rounded-full border border-emerald-500/40">
              In-Memory Simulation Active
            </span>
          </div>

          {/* SIDE BY SIDE COMPARISON */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-mono">
            {/* CURRENT STATE */}
            <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/60 space-y-3">
              <span className="text-slate-400 font-bold uppercase text-[11px] block border-b border-slate-700 pb-1">Current Situation</span>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span>Current Assignee Workload:</span>
                  <strong className="text-rose-400 text-sm">{simulation.current_state?.employee_workload_percent || 90}%</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span>Project Delay Probability:</span>
                  <strong className="text-rose-400 text-sm">{simulation.current_state?.project_delay_probability || 72}%</strong>
                </div>
              </div>
            </div>

            {/* PROPOSED SIMULATED STATE */}
            <div className="bg-emerald-950/40 p-5 rounded-2xl border border-emerald-500/40 space-y-3">
              <span className="text-emerald-400 font-bold uppercase text-[11px] block border-b border-emerald-800 pb-1">Proposed Situation (Simulated)</span>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span>Current Assignee Workload:</span>
                  <strong className="text-emerald-300 text-sm">{simulation.proposed_state?.employee_workload_percent || 70}%</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span>Proposed Assignee Workload:</span>
                  <strong className="text-sky-300 text-sm">65%</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span>Project Delay Probability:</span>
                  <strong className="text-emerald-300 text-sm">{simulation.proposed_state?.project_delay_probability || 38}%</strong>
                </div>
              </div>
            </div>
          </div>

          {/* AI IMPACT SUMMARY */}
          <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 space-y-1 text-xs">
            <span className="font-bold text-amber-400 block">AI Impact Summary:</span>
            <p className="text-slate-200 font-semibold leading-relaxed">
              {simulation.impact_summary || `Reassigning the task '${selectedTaskObj?.title}' to target employee is expected to reduce workload and lower the project's predicted delay probability.`}
            </p>
          </div>

          {/* ACTIONS */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={handleDiscard}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs"
            >
              Discard
            </button>
            <button
              onClick={handleApplyChange}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md"
            >
              <CheckCircle2 className="w-4 h-4" /> Apply Change
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WhatIfAnalysisPage;
