import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, Video, ShieldCheck, Users, Sparkles } from 'lucide-react';
import api from '../services/api';

const ScheduleMeetingModal = ({ isOpen, onClose, projects, onMeetingScheduled }) => {
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [meetingDate, setMeetingDate] = useState('2026-08-30');
  const [meetingTime, setMeetingTime] = useState('10:00 AM');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [consentRecordingEnabled, setConsentRecordingEnabled] = useState(true);
  const [agenda, setAgenda] = useState('');
  const [usersList, setUsersList] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchFormData();
    }
  }, [isOpen]);

  const fetchFormData = async () => {
    try {
      const uRes = await api.get('/users');
      setUsersList((uRes.data.users || []).filter(u => u.is_active));
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  const toggleUserSelection = (userId) => {
    if (selectedUserIds.includes(userId)) {
      setSelectedUserIds(selectedUserIds.filter(id => id !== userId));
    } else {
      setSelectedUserIds([...selectedUserIds, userId]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Meeting Title is required');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload = {
        title: title.trim(),
        project_id: projectId ? parseInt(projectId) : null,
        meeting_date: meetingDate,
        meeting_time: meetingTime,
        duration_minutes: parseInt(durationMinutes),
        consent_recording_enabled: consentRecordingEnabled,
        agenda: agenda.trim(),
        attendee_ids: selectedUserIds
      };

      await api.post('/meetings', payload);
      setTitle('');
      setAgenda('');
      setSelectedUserIds([]);
      onClose();
      if (onMeetingScheduled) onMeetingScheduled();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to schedule meeting');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base text-slate-900">Schedule Team Meeting & Record Hub</h2>
              <p className="text-xs text-slate-500 font-medium">Consent-based AI transcription & action extraction</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 font-semibold text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">Meeting Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sprint 4 Architecture & PostgreSQL Schema Alignment"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Project Scope</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              >
                <option value="">General Channel Scope</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Duration (Minutes)</label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              >
                <option value={15}>15 Minutes</option>
                <option value={30}>30 Minutes</option>
                <option value={45}>45 Minutes</option>
                <option value={60}>60 Minutes</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Meeting Date</label>
              <input
                type="date"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Start Time</label>
              <input
                type="text"
                value={meetingTime}
                onChange={(e) => setMeetingTime(e.target.value)}
                placeholder="10:00 AM"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* CONSENT RECORDING CHECKBOX */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex items-start gap-3">
            <input
              type="checkbox"
              id="consentRecording"
              checked={consentRecordingEnabled}
              onChange={(e) => setConsentRecordingEnabled(e.target.checked)}
              className="mt-0.5 w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <label htmlFor="consentRecording" className="cursor-pointer">
              <strong className="text-emerald-900 font-bold block flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Consent-Based Recording & AI Processing Enabled
              </strong>
              <span className="text-[11px] text-emerald-700 block mt-0.5">
                Automatically prompts participants for recording consent upon joining. Enables AI speech-to-text transcription and action item extraction.
              </span>
            </label>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Agenda & Goals</label>
            <textarea
              rows={2}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder="Outline topics to discuss..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* ATTENDEE SELECTION */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">Invite Attendees ({selectedUserIds.length} selected)</label>
            <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-2xl p-2 bg-slate-50/50 space-y-1">
              {usersList.map((u) => {
                const isSelected = selectedUserIds.includes(u.id);
                return (
                  <div
                    key={u.id}
                    onClick={() => toggleUserSelection(u.id)}
                    className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors ${
                      isSelected ? 'bg-indigo-50 border border-indigo-200' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-bold text-slate-900">{u.full_name} ({u.role})</span>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                      {isSelected ? 'Invited' : '+ Add'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* FOOTER */}
          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              {loading ? 'Scheduling...' : 'Schedule & Enable AI Recording'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ScheduleMeetingModal;
