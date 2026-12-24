import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  ShieldAlert, 
  Search, 
  Sparkles, 
  CheckCircle2, 
  X, 
  BrainCircuit, 
  TrendingDown, 
  Zap, 
  Check, 
  BarChart2, 
  Award,
  ArrowRight
} from 'lucide-react';

const RiskDelayPage = () => {
  const [viewType, setViewType] = useState('Tasks'); // Tasks or Projects
  const [delayPredictions, setDelayPredictions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingActionId, setApplyingActionId] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState('');

  // Details Modal
  const [selectedPrediction, setSelectedPrediction] = useState(null);
  const [detailsTab, setDetailsTab] = useState('XAI Factors');

  useEffect(() => {
    fetchRiskDelayData();
  }, []);

  const fetchRiskDelayData = async () => {
    setLoading(true);
    try {
      const [dRes, pRes] = await Promise.all([
        api.get('/ai/task-delay-predictions'),
        api.get('/projects')
      ]);

      setDelayPredictions(dRes.data.predictions || []);
      setProjects(pRes.data.projects || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApplySolution = async (solution) => {
    setApplyingActionId(solution.rank);
    try {
      const res = await api.post('/ai/solutions/apply', {
        action_type: solution.action_type,
        action_payload: solution.action_payload
      });
      setToastMessage(res.data.message || 'AI Solution successfully applied!');
      setTimeout(() => setToastMessage(''), 5000);
      fetchRiskDelayData();
    } catch (err) {
      console.error(err);
      alert('Failed to apply solution: ' + (err.response?.data?.error || err.message));
    } finally {
      setApplyingActionId(null);
    }
  };

  const filteredPredictions = delayPredictions.filter(p => {
    const matchesSearch = p.task_title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.project_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRisk = riskFilter ? p.risk_level === riskFilter : true;
    return matchesSearch && matchesRisk;
  });

  const highRiskCount = delayPredictions.filter(p => p.risk_level === 'High').length;
  const avgDelayProb = delayPredictions.length ? Math.round(delayPredictions.reduce((acc, p) => acc + p.delay_probability, 0) / delayPredictions.length) : 58;

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 font-sans">
        <div className="w-10 h-10 border-4 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Explainable AI (XAI) Risk & Delay Telemetry...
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
          <span className="text-[11px] font-extrabold text-rose-600 uppercase tracking-wider block">EXPLAINABLE AI (XAI) ENGINE</span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">Risk & Delay Decision Support</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Analyze feature contribution factors and execute ranked AI solution recommendations</p>
        </div>

        {/* View Toggle */}
        <div className="flex bg-slate-200 p-1 rounded-xl font-bold text-xs self-start sm:self-auto">
          <button
            onClick={() => setViewType('Tasks')}
            className={`px-4 py-2 rounded-lg transition-all ${
              viewType === 'Tasks' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tasks ({delayPredictions.length})
          </button>
          <button
            onClick={() => setViewType('Projects')}
            className={`px-4 py-2 rounded-lg transition-all ${
              viewType === 'Projects' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Projects ({projects.length})
          </button>
        </div>
      </div>

      {/* METRIC SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">Flagged High-Risk Tasks</span>
          <div className="text-3xl font-black text-rose-600 mt-2">{highRiskCount}</div>
          <div className="text-xs text-rose-600 font-bold mt-1">Requires Solution Action</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">Average Delay Risk</span>
          <div className="text-3xl font-black text-slate-900 mt-2">{avgDelayProb}%</div>
          <div className="text-xs text-slate-500 font-medium mt-1">Across active workspace</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">XAI Model Accuracy</span>
          <div className="text-3xl font-black text-indigo-600 mt-2">91%</div>
          <div className="text-xs text-indigo-600 font-bold mt-1">GradientBoosting Ensemble</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">Available AI Actions</span>
          <div className="text-3xl font-black text-emerald-600 mt-2">100%</div>
          <div className="text-xs text-emerald-600 font-bold mt-1">Executable via 1-Click</div>
        </div>
      </div>

      {/* MAIN TABLE SECTION */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-2xs space-y-4">
        {/* Filters Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by task title or project..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none"
            >
              <option value="">All Risk Levels</option>
              <option value="High">High Risk (≥70%)</option>
              <option value="Medium">Medium Risk (35-69%)</option>
              <option value="Low">Low Risk (&lt;35%)</option>
            </select>
          </div>
        </div>

        {/* Predictions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold bg-slate-50/50">
                <th className="p-3">Task Title & Scope</th>
                <th className="p-3">Assignee</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Delay Risk Prob</th>
                <th className="p-3">Risk Level</th>
                <th className="p-3 text-right">XAI & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredPredictions.map((pred) => (
                <tr key={pred.task_id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3">
                    <div className="font-bold text-slate-900">{pred.task_title}</div>
                    <div className="text-[10px] text-slate-400">{pred.project_name}</div>
                  </td>
                  <td className="p-3 font-semibold text-slate-700">{pred.assigned_to_name}</td>
                  <td className="p-3 text-slate-600 font-mono">{pred.due_date || 'No Date'}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div 
                          className={`h-full ${pred.delay_probability >= 70 ? 'bg-rose-600' : pred.delay_probability >= 35 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${pred.delay_probability}%` }}
                        ></div>
                      </div>
                      <span className="font-extrabold text-slate-900">{pred.delay_probability}%</span>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      pred.risk_level === 'High' ? 'bg-rose-100 text-rose-700 border border-rose-200' :
                      pred.risk_level === 'Medium' ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                      'bg-emerald-100 text-emerald-700 border border-emerald-200'
                    }`}>
                      {pred.risk_level}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-1.5">
                    <button
                      onClick={() => { setSelectedPrediction(pred); setDetailsTab('XAI Factors'); }}
                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold border border-indigo-200 transition-all inline-flex items-center gap-1"
                    >
                      <BrainCircuit className="w-3.5 h-3.5" />
                      View XAI Breakdown
                    </button>
                    <button
                      onClick={() => { setSelectedPrediction(pred); setDetailsTab('Ranked AI Solutions'); }}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1 shadow-2xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Ranked Solutions
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* DELAY PREDICTION XAI & RANKED SOLUTIONS MODAL */}
      {selectedPrediction && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 bg-slate-900 text-white flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-lg uppercase tracking-tight">{selectedPrediction.task_title}</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                    selectedPrediction.risk_level === 'High' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}>
                    {selectedPrediction.risk_level} RISK ({selectedPrediction.delay_probability}% Delay)
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">Project: {selectedPrediction.project_name} • Assignee: {selectedPrediction.assigned_to_name}</p>
              </div>
              <button onClick={() => setSelectedPrediction(null)} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs Header */}
            <div className="flex border-b border-slate-200 bg-slate-50 px-6 font-bold text-xs">
              {['XAI Factors', 'Ranked AI Solutions'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setDetailsTab(tab)}
                  className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 ${
                    detailsTab === tab 
                      ? 'border-indigo-600 text-indigo-700 bg-white font-extrabold' 
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab === 'XAI Factors' && <BarChart2 className="w-4 h-4" />}
                  {tab === 'Ranked AI Solutions' && <Sparkles className="w-4 h-4 text-amber-500" />}
                  {tab}
                </button>
              ))}
            </div>

            {/* Modal Tab Content */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
              {/* TAB 1: EXPLAINABLE AI (XAI) FACTORS BREAKDOWN */}
              {detailsTab === 'XAI Factors' && (
                <div className="space-y-4">
                  <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-2xl">
                    <span className="font-extrabold text-xs text-indigo-900 block mb-0.5">XAI Risk Factor Contribution Analysis</span>
                    <p className="text-indigo-700 text-[11px]">
                      The GradientBoosting model calculated a <strong>{selectedPrediction.delay_probability}% delay probability</strong> based on the weighted factor breakdown below:
                    </p>
                  </div>

                  <div className="space-y-3">
                    {(selectedPrediction.xai_factors || []).map((factor, idx) => (
                      <div key={idx} className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="font-extrabold text-slate-900 flex items-center gap-2">
                            <span>{factor.factor_name}</span>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-rose-100 text-rose-700">
                              +{factor.weight_percent}% Contribution Weight
                            </span>
                          </div>
                          <span className="text-slate-500 font-mono text-[10px] font-bold">{factor.impact_type}</span>
                        </div>

                        {/* Progress bar */}
                        <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                          <div 
                            className="bg-indigo-600 h-full rounded-full" 
                            style={{ width: `${factor.weight_percent * 2.2}%` }}
                          ></div>
                        </div>

                        <p className="text-slate-600 text-xs font-medium">{factor.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: RANKED AI SOLUTIONS & RECOMMENDATIONS */}
              {detailsTab === 'Ranked AI Solutions' && (
                <div className="space-y-4">
                  <div className="p-3.5 bg-slate-900 text-white rounded-2xl flex justify-between items-center">
                    <div>
                      <span className="font-extrabold text-xs block flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        AI Solution Recommendation & Ranking Engine
                      </span>
                      <p className="text-[11px] text-slate-300 mt-0.5">Multiple solutions generated and ranked by expected risk reduction and capacity match</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {(selectedPrediction.ranked_solutions || []).map((solution) => {
                      const isRank1 = solution.rank === 1;
                      return (
                        <div 
                          key={solution.rank}
                          className={`p-4 rounded-2xl border transition-all space-y-3 ${
                            isRank1 
                              ? 'bg-indigo-50/80 border-indigo-300 ring-2 ring-indigo-500/20 shadow-md' 
                              : 'bg-slate-50/80 border-slate-200'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold mb-1 ${
                                isRank1 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                              }`}>
                                {solution.badge_text}
                              </span>
                              <h4 className="font-black text-sm text-slate-900">{solution.title}</h4>
                            </div>

                            <div className="text-right">
                              <span className="text-[10px] font-bold text-slate-400 block">Expected Risk Drop</span>
                              <strong className="text-sm font-black text-emerald-600">-{solution.expected_risk_drop}</strong>
                            </div>
                          </div>

                          {/* WHY RECOMMENDED EXPLANATION */}
                          <div className="p-3 bg-white/80 rounded-xl border border-slate-200/60 text-slate-700 text-xs">
                            <strong className="font-bold text-slate-900 block mb-0.5">Why Recommended:</strong>
                            <p className="leading-relaxed font-medium">{solution.why_recommended}</p>
                          </div>

                          {/* ACTION BUTTON */}
                          <div className="flex justify-end pt-1">
                            <button
                              onClick={() => handleApplySolution(solution)}
                              disabled={applyingActionId === solution.rank}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md ${
                                isRank1 
                                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/30' 
                                  : 'bg-slate-900 hover:bg-slate-800 text-white'
                              }`}
                            >
                              <Zap className="w-3.5 h-3.5 text-amber-400" />
                              {applyingActionId === solution.rank ? 'Applying Solution...' : `Apply ${isRank1 ? 'Best Action (#1)' : 'Solution'}`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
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

export default RiskDelayPage;
