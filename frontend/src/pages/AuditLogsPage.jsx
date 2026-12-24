import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  ShieldCheck, 
  FileText, 
  Clock, 
  User, 
  Filter, 
  Download, 
  Search,
  Calendar
} from 'lucide-react';

const AuditLogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    fetchAuditLogsData();
  }, []);

  const fetchAuditLogsData = async () => {
    setLoading(true);
    try {
      const [aRes, uRes] = await Promise.all([
        api.get('/audit-logs?limit=100'),
        api.get('/users')
      ]);
      setLogs(aRes.data.audit_logs || []);
      setUsers(uRes.data.users || []);
    } catch (err) {
      console.error("Error fetching audit logs", err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    const headers = "Date,User,Action,Module,Affected Record,Previous Value,New Value,Details\n";
    const rows = filteredLogs.map(l => 
      `"${new Date(l.created_at).toLocaleString()}","${l.user_name}","${l.action}","${l.entity_type}","${l.entity_id || ''}","${l.previous_value || ''}","${l.new_value || ''}","${(l.details || '').replace(/"/g, '""')}"`
    ).join("\n");

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Security_Audit_Logs_Report.csv`;
    a.click();
  };

  // Filtered Logs
  const filteredLogs = logs.filter(l => {
    const matchesSearch = l.details?.toLowerCase().includes(searchTerm.toLowerCase()) || l.action.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesUser = userFilter ? str(l.user_id) === str(userFilter) : true;
    const matchesAction = actionFilter ? l.action.toLowerCase().includes(actionFilter.toLowerCase()) : true;
    const matchesDate = dateFilter ? l.created_at?.startsWith(dateFilter) : true;

    return matchesSearch && matchesUser && matchesAction && matchesDate;
  });

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Security & Activity Audit Trail...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Security & System Audit Logs</h1>
          <p className="text-xs text-slate-500 mt-1">Full exportable security audit trail: User → Action → Resource → Timestamp → Previous Value → New Value</p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs shadow-md flex items-center gap-1.5 transition-all self-start sm:self-auto"
        >
          <Download className="w-4 h-4" /> Export CSV Audit Trail
        </button>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-600"
              placeholder="Search audit details..."
            />
          </div>

          <div>
            <select
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-rose-600"
            >
              <option value="">All Users</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>
              ))}
            </select>
          </div>

          <div>
            <input
              type="text"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-600"
              placeholder="Filter action type (e.g. Reassigned)..."
            />
          </div>

          <div>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-rose-600"
            />
          </div>
        </div>
      </div>

      {/* ADMIN PAGE 10 AUDIT LOGS TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">User & Role</th>
                <th className="px-4 py-3">Action Type</th>
                <th className="px-4 py-3">Module</th>
                <th className="px-4 py-3">Affected Record</th>
                <th className="px-4 py-3">Previous Value</th>
                <th className="px-4 py-3">New Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                    <Clock className="w-3 h-3 inline mr-1 text-slate-400" />
                    {new Date(l.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-slate-900">
                    {l.user_name}
                    <span className="text-[10px] text-sky-700 block font-semibold">{l.user_role}</span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-indigo-700">{l.action}</td>
                  <td className="px-4 py-3.5 text-slate-700 font-medium">{l.entity_type}</td>
                  <td className="px-4 py-3.5 font-mono text-slate-500">#{l.entity_id || 'N/A'}</td>
                  <td className="px-4 py-3.5">
                    <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded text-[11px] font-semibold">
                      {l.previous_value || 'N/A'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[11px] font-semibold">
                      {l.new_value || 'N/A'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AuditLogsPage;
