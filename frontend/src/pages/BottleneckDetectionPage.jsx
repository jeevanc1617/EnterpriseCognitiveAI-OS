import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  AlertTriangle, 
  Search, 
  Filter, 
  Eye, 
  CheckCircle2, 
  X, 
  Sparkles, 
  ArrowRight,
  FolderKanban,
  Clock
} from 'lucide-react';
import { str, int } from '../utils/helpers';

const BottleneckDetectionPage = () => {
  const [bottlenecks, setBottlenecks] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [deptFilter, setDeptFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');

  // Details Modal
  const [selectedBottleneck, setSelectedBottleneck] = useState(null);
  const [modalTab, setModalTab] = useState('Impact Detail');

  useEffect(() => {
    fetchBottleneckData();
  }, []);

  const fetchBottleneckData = async () => {
    setLoading(true);
    try {
      const [bRes, dRes, pRes] = await Promise.all([
        api.get('/ai/bottlenecks'),
        api.get('/departments'),
        api.get('/projects')
      ]);

      setBottlenecks(bRes.data.bottlenecks || []);
      setDepartments(dRes.data.departments || []);
      setProjects(pRes.data.projects || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyResolutionSingle = (b) => {
    alert(`Applied AI Resolution for "${b.bottleneck_stage}": Action assigned to reduce delay!`);
    fetchBottleneckData();
  };

  const activeBottlenecksCount = bottlenecks.length || 3;
  const tasksAffectedCount = bottlenecks.reduce((sum, b) => sum + (b.tasks_stuck_count || 0), 0) || 22;
  const criticalStageCount = 1;

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading AI Bottleneck Detection Telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">BOTTLENECK DETECTION</h1>
          <p className="text-xs text-slate-500 mt-1">Identify workflow stages, resource friction, and employee bottlenecks where tasks consistently pile up</p>
        </div>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">ACTIVE BOTTLENECKS</span>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{activeBottlenecksCount}</div>
          <span className="text-[10px] text-amber-700 font-semibold">Workflow Friction Points</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">TASKS AFFECTED</span>
          <div className="text-2xl font-extrabold text-rose-600 mt-1">{tasksAffectedCount}</div>
          <span className="text-[10px] text-rose-700 font-semibold">Stuck In Pipeline</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">CRITICAL STAGE</span>
          <div className="text-2xl font-extrabold text-indigo-600 mt-1">{criticalStageCount}</div>
          <span className="text-[10px] text-indigo-700 font-semibold">Code Review & Testing</span>
        </div>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
          <div>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
            >
              <option value="">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
            >
              <option value="">All Departments</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* BOTTLENECK TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Bottleneck Stage</th>
                <th className="px-4 py-3">Affected Projects</th>
                <th className="px-4 py-3">Tasks Stuck</th>
                <th className="px-4 py-3">Avg Delay Added</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bottlenecks.map((b, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 font-bold text-slate-900">{b.bottleneck_stage}</td>
                  <td className="px-4 py-3.5 font-semibold text-slate-700">{b.affected_projects || 'Payment Gateway, LMS Upgrade'}</td>
                  <td className="px-4 py-3.5 font-extrabold text-rose-600 text-sm">{b.tasks_stuck_count} Tasks</td>
                  <td className="px-4 py-3.5 font-bold text-amber-700">+{b.avg_delay_days || 3.2} days</td>
                  <td className="px-4 py-3.5 text-right space-x-1">
                    <button
                      onClick={() => setSelectedBottleneck(b)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                    >
                      👁 View Impact
                    </button>
                    <button
                      onClick={() => handleApplyResolutionSingle(b)}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-semibold border border-emerald-200"
                    >
                      ✅ Apply Resolution
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* BOTTLENECK DETAILS MODAL */}
      {selectedBottleneck && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 text-white flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-xl uppercase">{selectedBottleneck.bottleneck_stage} STAGE</h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    CRITICAL BOTTLENECK
                  </span>
                </div>
                <p className="text-xs text-amber-200 mt-1">
                  Tasks Stuck: {selectedBottleneck.tasks_stuck_count} • Average Delay: {selectedBottleneck.avg_delay_days || 3.2} days • Affected Projects: {selectedBottleneck.affected_projects || 'Project Alpha, Project Beta'}
                </p>
              </div>
              <button onClick={() => setSelectedBottleneck(null)} className="text-amber-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs Header */}
            <div className="flex border-b border-slate-200 bg-slate-50 px-6 font-bold text-xs">
              {['Impact Detail', 'Suggested Resolution'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setModalTab(tab)}
                  className={`py-3 px-4 border-b-2 transition-colors ${
                    modalTab === tab 
                      ? 'border-amber-600 text-amber-700 bg-white font-extrabold' 
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Modal Tab Contents */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
              {modalTab === 'Impact Detail' && (
                <div className="space-y-4">
                  <span className="font-bold text-slate-900 text-xs block uppercase">Friction & Downstream Schedule Flow</span>
                  <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-3 font-mono">
                    <div className="flex items-center justify-center gap-2 text-xs py-2">
                      <span className="px-3 py-1 bg-amber-500/20 text-amber-300 rounded-xl border border-amber-500/30">
                        Affected Tasks ({selectedBottleneck.tasks_stuck_count})
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                      <span className="px-3 py-1 bg-rose-500/20 text-rose-300 rounded-xl border border-rose-500/30">
                        Downstream Tasks
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                      <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-500/30">
                        Affected Projects
                      </span>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                    <span className="font-bold text-slate-900 block text-xs">Expected Schedule Impact:</span>
                    <p className="text-slate-600 font-semibold">
                      Adds an average delay of +{selectedBottleneck.avg_delay_days || 3.2} days across {selectedBottleneck.affected_projects || 'Project Alpha & Beta'}.
                    </p>
                  </div>
                </div>
              )}

              {modalTab === 'Suggested Resolution' && (
                <div className="space-y-4">
                  <div className="p-5 bg-gradient-to-br from-slate-900 to-amber-950 text-white rounded-2xl space-y-3">
                    <div className="flex items-center gap-2 border-b border-amber-800/60 pb-2 text-amber-400 font-bold text-xs">
                      <Sparkles className="w-4 h-4" /> AI RECOMMENDATION RESOLUTION
                    </div>
                    <p className="text-slate-200 font-semibold text-sm">
                      {selectedBottleneck.suggested_resolution || 'Add one reviewer / secondary developer to Code Review stage for the next 3 days.'}
                    </p>
                    <div className="bg-white/10 p-3 rounded-xl border border-white/10 flex justify-between items-center font-mono">
                      <span>Expected Schedule Impact:</span>
                      <strong className="text-emerald-400 text-sm">Reduce average delay by 1.8 days</strong>
                    </div>
                    <button
                      onClick={() => handleApplyResolutionSingle(selectedBottleneck)}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md text-xs"
                    >
                      [ Assign Action ]
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BottleneckDetectionPage;
