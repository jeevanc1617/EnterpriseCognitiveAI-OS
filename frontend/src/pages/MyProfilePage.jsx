import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  Award, 
  Clock, 
  Calendar, 
  CheckCircle2, 
  Lock, 
  Plus, 
  Edit, 
  Trash2, 
  Sparkles,
  Check
} from 'lucide-react';
import { str } from '../utils/helpers';

const MyProfilePage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('Overview');
  const [saving, setSaving] = useState(false);

  // Overview Data
  const [phone, setPhone] = useState(user?.phone || '+1 (555) 019-2834');

  // Skills Data
  const [skillsList, setSkillsList] = useState([]);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProficiency, setNewSkillProficiency] = useState('Intermediate');
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);

  // Availability Data
  const [weeklyCapacity, setWeeklyCapacity] = useState(user?.weekly_capacity || 40);
  const [workingDays, setWorkingDays] = useState(user?.working_days || 'Mon-Fri');
  const [availabilityStatus, setAvailabilityStatus] = useState(user?.availability || 'Available');
  const [unavailableDates, setUnavailableDates] = useState([
    { id: 1, date: '2026-08-25', reason: 'Vacation Leave', status: 'Unavailable' }
  ]);
  const [newLeaveDate, setNewLeaveDate] = useState('');
  const [newLeaveReason, setNewLeaveReason] = useState('');

  useEffect(() => {
    if (user) {
      setPhone(user.phone || '+1 (555) 019-2834');
      setWeeklyCapacity(user.weekly_capacity || 40);
      setWorkingDays(user.working_days || 'Mon-Fri');
      setAvailabilityStatus(user.availability || 'Available');

      let parsedSkills = [];
      try {
        parsedSkills = typeof user.skills_proficiency === 'string' 
          ? JSON.parse(user.skills_proficiency) 
          : (user.skills_proficiency || []);
      } catch (e) {
        parsedSkills = (user.skills || 'Python, React').split(',').map(s => ({ skill: s.trim(), proficiency: 'Intermediate' }));
      }
      setSkillsList(parsedSkills.length > 0 ? parsedSkills : [
        { skill: 'Python', proficiency: 'Advanced' },
        { skill: 'React', proficiency: 'Intermediate' },
        { skill: 'SQL', proficiency: 'Advanced' }
      ]);
    }
  }, [user]);

  const handleSaveOverview = async () => {
    setSaving(true);
    try {
      await api.put('/users/profile', { phone });
      alert("Profile overview updated successfully!");
    } catch (err) {
      alert("Failed to update profile overview");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSkills = async (updatedSkills) => {
    setSaving(true);
    try {
      const skillsTags = updatedSkills.map(s => s.skill).join(', ');
      await api.put('/users/profile', {
        skills: skillsTags,
        skills_proficiency: JSON.stringify(updatedSkills)
      });
      setSkillsList(updatedSkills);
      alert("Skills updated successfully! AI task assignment engine updated.");
    } catch (err) {
      alert("Failed to update skills");
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkillSubmit = (e) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    const updated = [...skillsList, { skill: newSkillName.trim(), proficiency: newSkillProficiency }];
    handleSaveSkills(updated);
    setNewSkillName('');
    setIsAddSkillOpen(false);
  };

  const handleRemoveSkill = (skillToDelete) => {
    const updated = skillsList.filter(s => s.skill !== skillToDelete);
    handleSaveSkills(updated);
  };

  const handleSaveAvailability = async () => {
    setSaving(true);
    try {
      await api.put('/users/profile', {
        weekly_capacity: weeklyCapacity,
        availability: availabilityStatus,
        working_days: workingDays
      });
      alert("Availability & capacity updated!");
    } catch (err) {
      alert("Failed to update availability");
    } finally {
      setSaving(false);
    }
  };

  const handleAddLeaveDate = (e) => {
    e.preventDefault();
    if (!newLeaveDate) return;
    setUnavailableDates([
      ...unavailableDates,
      { id: Date.now(), date: newLeaveDate, reason: newLeaveReason || 'Leave', status: 'Unavailable' }
    ]);
    setNewLeaveDate('');
    setNewLeaveReason('');
  };

  const handleRemoveLeaveDate = (id) => {
    setUnavailableDates(unavailableDates.filter(d => d.id !== id));
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* HEADER BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 border-2 border-indigo-400/40 flex items-center justify-center font-extrabold text-2xl text-white shadow-lg">
            {user?.full_name?.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight">{user?.full_name}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-500/20 border border-sky-400/40 text-sky-200">
                {user?.emp_id || `EMP001`}
              </span>
            </div>
            <p className="text-xs text-indigo-200 mt-1">
              {user?.job_title || 'Software Developer'} • {user?.department_name || 'Engineering'}
            </p>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('Overview')}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-md border border-indigo-400/40"
        >
          Edit Profile
        </button>
      </div>

      {/* MY PROFILE TABS HEADER */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 shadow-xs flex font-bold text-xs">
        {['Overview', 'Skills', 'Availability'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-3 text-center rounded-xl transition-all ${
              activeTab === tab 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* TAB CONTENTS */}
      <div className="space-y-6">
        {/* TAB 1: OVERVIEW TAB */}
        {activeTab === 'Overview' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">Personal & Organization Overview</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  disabled
                  value={user?.full_name || ''}
                  className="w-full bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-700 font-bold cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Employee ID</span>
                  <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3 text-slate-400" /> Read-only
                  </span>
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.emp_id || 'EMP001'}
                  className="w-full bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-700 font-mono font-bold cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="text"
                  disabled
                  value={user?.email || ''}
                  className="w-full bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-700 font-semibold cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number (Editable)</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Department</span>
                  <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3 text-slate-400" /> Read-only
                  </span>
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.department_name || 'Engineering'}
                  className="w-full bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-xs text-indigo-700 font-bold cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Designation</span>
                  <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3 text-slate-400" /> Read-only
                  </span>
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.job_title || 'Software Developer'}
                  className="w-full bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-700 font-bold cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Assigned Manager</span>
                  <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3 text-slate-400" /> Read-only
                  </span>
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.manager_name || 'Rahul Sharma'}
                  className="w-full bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-xs text-indigo-700 font-bold cursor-not-allowed"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={handleSaveOverview}
                disabled={saving}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" /> Save Profile Details
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: SKILLS TAB */}
        {activeTab === 'Skills' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-indigo-600" /> Technical Skills & Competencies
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Skill updates directly feed into the AI task-assignment engine</p>
              </div>

              <button
                onClick={() => setIsAddSkillOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-md flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> + Add Skill
              </button>
            </div>

            {/* SKILLS TABLE */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Skill Tag</th>
                    <th className="px-4 py-3">Proficiency Level</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {skillsList.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-slate-900">{item.skill}</td>
                      <td className="px-4 py-3.5">
                        <span className="px-3 py-1 bg-indigo-50 text-indigo-700 font-bold rounded-full text-[11px] border border-indigo-200">
                          {item.proficiency}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          onClick={() => handleRemoveSkill(item.skill)}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-semibold text-[11px] border border-rose-200"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline mr-1" /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ADD SKILL INLINE MODAL / FORM */}
            {isAddSkillOpen && (
              <form onSubmit={handleAddSkillSubmit} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 text-xs">
                <h4 className="font-bold text-slate-900 text-sm">Add New Skill Competency</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Skill Name *</label>
                    <input
                      type="text"
                      required
                      value={newSkillName}
                      onChange={(e) => setNewSkillName(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-semibold"
                      placeholder="e.g. Machine Learning"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Proficiency Level</label>
                    <select
                      value={newSkillProficiency}
                      onChange={(e) => setNewSkillProficiency(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                      <option value="Expert">Expert</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddSkillOpen(false)}
                    className="px-3 py-1.5 text-slate-500 font-bold hover:text-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-xs"
                  >
                    Save Skill
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 3: AVAILABILITY TAB */}
        {activeTab === 'Availability' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600" /> Weekly Availability & Capacity
            </h2>

            {/* WEEKLY AVAILABILITY TABLE */}
            <div className="space-y-3">
              <h3 className="font-bold text-xs uppercase text-slate-500">Weekly Standard Schedule</h3>
              <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Day</th>
                    <th className="px-4 py-3">Start Time</th>
                    <th className="px-4 py-3">End Time</th>
                    <th className="px-4 py-3">Available</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => (
                    <tr key={day}>
                      <td className="px-4 py-3 font-bold text-slate-900">{day}</td>
                      <td className="px-4 py-3 text-slate-600 font-mono">9:00 AM</td>
                      <td className="px-4 py-3 text-slate-600 font-mono">6:00 PM</td>
                      <td className="px-4 py-3">
                        <Check className="w-4 h-4 text-emerald-600 font-extrabold" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* WEEKLY CAPACITY */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div>
                <strong className="text-slate-900 text-sm block font-extrabold">Weekly Capacity Hours</strong>
                <span className="text-xs text-slate-500">Standard full-time workload capacity allocation</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={weeklyCapacity}
                  onChange={(e) => setWeeklyCapacity(parseInt(e.target.value) || 40)}
                  className="w-24 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-600 text-center"
                />
                <span className="text-xs font-bold text-slate-700">hours/week</span>
              </div>
            </div>

            {/* UNAVAILABLE DATES TABLE */}
            <div className="space-y-3">
              <h3 className="font-bold text-xs uppercase text-slate-500">Unavailable / Leave Dates</h3>
              <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {unavailableDates.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">{item.date}</td>
                      <td className="px-4 py-3 text-slate-600 font-semibold">{item.reason}</td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 bg-rose-50 text-rose-700 font-bold rounded-full text-[10px] border border-rose-200">
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleRemoveLeaveDate(item.id)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* ADD LEAVE FORM */}
              <form onSubmit={handleAddLeaveDate} className="flex items-center gap-3 pt-2">
                <input
                  type="date"
                  required
                  value={newLeaveDate}
                  onChange={(e) => setNewLeaveDate(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                />
                <input
                  type="text"
                  value={newLeaveReason}
                  onChange={(e) => setNewLeaveReason(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-semibold"
                  placeholder="Reason (e.g. Leave, Conference)"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-xs"
                >
                  + Add Date
                </button>
              </form>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={handleSaveAvailability}
                disabled={saving}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" /> Save Availability Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyProfilePage;
