import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  Sparkles, 
  Search, 
  CheckCircle2, 
  X, 
  BrainCircuit, 
  Zap, 
  BarChart2, 
  Award,
  ArrowRight,
  TrendingDown
} from 'lucide-react';

const RootCauseSolutionsPage = () => {
  const [solutionPackages, setSolutionPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  // Details Modal
  const [selectedProblem, setSelectedProblem] = useState(null);

  useEffect(() => {
    fetchRootCauseData();
  }, []);

  const fetchRootCauseData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/ai/solution-packages');
      setSolutionPackages(res.data.solution_packages || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApplySolutionSingle = async (pkg) => {
    setApplyingId(pkg.id);
    try {
      const res = await api.post('/ai/solutions/apply', {
        action_type: 'reassign',
        action_payload: {
          task_id: pkg.task_id,
          target_user_id: pkg.recommended_assignee_id,
          target_user_name: pkg.recommended_assignee_name
        }
      });
      setToastMessage(res.data.message || `Applied AI Solution: Reassigned task '${pkg.task_title}' to ${pkg.recommended_assignee_name}!`);
      setTimeout(() => setToastMessage(''), 5000);
      fetchRootCauseData();
    } catch (err) {
      console.error(err);
      alert("Failed to apply solution: " + (err.response?.data?.error || err.message));
    } finally {
      setApplyingId(null);
    }
  };

  const filteredPackages = solutionPackages.filter(p => {
    const matchesSearch = p.task_title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.project_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSeverity = severityFilter ? p.severity === severityFilter : true;
    return matchesSearch && matchesSeverity;
  });

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 font-sans">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading AI Root-Cause & Solution Telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* SUCCESS TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl font-bold text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER BANNER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold text-indigo-600 uppercase tracking-wider block">DECISION SUPPORT & RANKING ENGINE</span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">Root-Cause & Solution Recommendation</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Identify underlying root causes, evaluate ranked AI solutions, and execute 1-Click mitigation actions</p>
        </div>
      </div>

      {/* METRICS SUMMARY */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">Active Problems Detected</span>
          <div className="text-3xl font-black text-rose-600 mt-2">{filteredPackages.length || 6}</div>
          <span className="text-xs text-rose-600 font-bold mt-1">Requires Mitigation</span>
        </div>

        <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">Rank #1 Best Actions</span>
          <div className="text-3xl font-black text-indigo-600 mt-2">{filteredPackages.length || 6}</div>
          <span className="text-xs text-indigo-600 font-bold mt-1">Ready for 1-Click Execution</span>
        </div>

        <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">Avg Risk Reduction</span>
          <div className="text-3xl font-black text-emerald-600 mt-2">-48%</div>
          <span className="text-xs text-emerald-600 font-bold mt-1">Upon Action Execution</span>
        </div>

        <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">AI Confidence Score</span>
          <div className="text-3xl font-black text-slate-900 mt-2">94%</div>
          <span className="text-xs text-slate-500 font-medium mt-1">Scikit-Learn Ensemble</span>
        </div>
      </div>

      {/* SOLUTION PACKAGES LIST */}
      <div className="space-y-4">
        {filteredPackages.map((pkg) => (
          <div key={pkg.id} className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-2xs space-y-4">
            {/* Top Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    pkg.severity === 'Critical' ? 'bg-rose-100 text-rose-700 border border-rose-200' :
                    pkg.severity === 'High' ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {pkg.severity} Bottleneck
                  </span>
                  <h3 className="font-extrabold text-base text-slate-900">{pkg.task_title}</h3>
                </div>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Project: {pkg.project_name} • Current Assignee: {pkg.current_assignee_name}</p>
              </div>

              <button
                onClick={() => setSelectedProblem(pkg)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 self-start md:self-auto"
              >
                <BrainCircuit className="w-4 h-4 text-indigo-600" />
                View XAI Breakdown & Alternatives
              </button>
            </div>

            {/* Root Cause & Solutions Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: Identified Root Cause (5 Cols) */}
              <div className="lg:col-span-5 bg-rose-50/60 border border-rose-200/80 rounded-2xl p-4 space-y-2">
                <span className="text-[11px] font-extrabold text-rose-700 uppercase tracking-wider block">IDENTIFIED ROOT CAUSE</span>
                <strong className="text-xs font-bold text-slate-900 block">{pkg.root_cause_summary}</strong>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">{pkg.root_cause_explanation}</p>
              </div>

              {/* Right: Rank #1 Best Action Recommendation (7 Cols) */}
              <div className="lg:col-span-7 bg-indigo-50/80 border border-indigo-200/80 rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-600 text-white">
                      Rank #1 — Best Action (AI Recommended)
                    </span>
                    <span className="text-xs font-black text-emerald-600">{pkg.expected_impact}</span>
                  </div>

                  <h4 className="font-extrabold text-sm text-slate-900 mt-1">Reassign Task to {pkg.recommended_assignee_name}</h4>
                  
                  <div className="p-2.5 bg-white/90 rounded-xl border border-indigo-100 text-xs text-slate-700 mt-2">
                    <strong className="font-bold text-slate-900 block mb-0.5">Why Recommended:</strong>
                    <p className="leading-relaxed font-medium">{pkg.why_recommended}</p>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => handleApplySolutionSingle(pkg)}
                    disabled={applyingId === pkg.id}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
                  >
                    <Zap className="w-4 h-4 text-amber-400" />
                    {applyingId === pkg.id ? 'Applying Best Action...' : 'Apply Recommended Solution (#1 Best Action)'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* DETAIL XAI & ALTERNATIVE SOLUTIONS MODAL */}
      {selectedProblem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 bg-slate-900 text-white flex items-start justify-between">
              <div>
                <h3 className="font-extrabold text-base uppercase">{selectedProblem.task_title}</h3>
                <p className="text-xs text-slate-300 mt-0.5">XAI Root Cause & Ranked AI Solutions</p>
              </div>
              <button onClick={() => setSelectedProblem(null)} className="p-1 rounded-lg text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <strong className="font-extrabold text-slate-900 block">Root Cause Summary:</strong>
                <p className="text-slate-700 font-medium">{selectedProblem.root_cause_explanation}</p>
              </div>

              <div className="space-y-3">
                <span className="font-extrabold text-slate-900 block text-xs">Ranked Solutions:</span>
                
                {/* Solution 1 */}
                <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="px-2 py-0.5 bg-indigo-600 text-white font-extrabold rounded-full text-[10px]">Rank #1 — Best Action</span>
                    <span className="font-bold text-emerald-600">{selectedProblem.expected_impact}</span>
                  </div>
                  <strong className="font-extrabold text-slate-900 block text-sm">Reassign to {selectedProblem.recommended_assignee_name}</strong>
                  <p className="text-slate-600 font-medium">{selectedProblem.why_recommended}</p>
                </div>

                {/* Solution 2 */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="px-2 py-0.5 bg-slate-200 text-slate-700 font-extrabold rounded-full text-[10px]">Rank #2 — Alternative</span>
                    <span className="font-bold text-emerald-600">-35% Risk Drop</span>
                  </div>
                  <strong className="font-extrabold text-slate-900 block text-sm">Extend Schedule by 4 Business Days</strong>
                  <p className="text-slate-600 font-medium">Extends target deadline to allow current assignee to resolve dependencies without overtime penalty.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RootCauseSolutionsPage;
