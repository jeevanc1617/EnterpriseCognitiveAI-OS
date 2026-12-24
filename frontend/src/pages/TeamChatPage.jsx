import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  MessageSquare, 
  Send, 
  Plus, 
  Search, 
  Hash, 
  UserPlus, 
  Sparkles, 
  ShieldCheck,
  CheckCheck,
  Bot
} from 'lucide-react';
import CreateTeamModal from '../components/CreateTeamModal';

const TeamChatPage = () => {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [activeTeam, setActiveTeam] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [showCreateTeamModal, setShowCreateTeamModal] = useState(false);
  const [searchTeam, setSearchTeam] = useState('');

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (user?.id) {
      fetchTeams();
    }
  }, [user?.id]);

  useEffect(() => {
    if (!activeTeam?.id || !user?.id) return;
    fetchMessages(activeTeam.id);

    // Auto-polling for new messages in active team channel every 3 seconds
    const interval = setInterval(() => {
      fetchMessages(activeTeam.id, true);
    }, 3000);

    return () => clearInterval(interval);
  }, [activeTeam?.id, user?.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchTeams = async () => {
    setLoadingTeams(true);
    try {
      const res = await api.get('/teams');
      const teamList = res.data.teams || [];
      setTeams(teamList);
      if (teamList.length > 0 && !activeTeam) {
        setActiveTeam(teamList[0]);
      }
    } catch (err) {
      console.error("Error loading teams", err);
    } finally {
      setLoadingTeams(false);
    }
  };

  const fetchMessages = async (teamId, isBackground = false) => {
    try {
      const res = await api.get(`/teams/${teamId}/messages`);
      const fetchedMsgs = res.data.messages || [];
      setMessages(fetchedMsgs);
    } catch (err) {
      if (!isBackground) {
        console.error("Error fetching team messages", err);
      }
    }
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || !activeTeam || sendingMsg) return;

    const msgText = newMessage.trim();
    setNewMessage('');
    setSendingMsg(true);

    try {
      const res = await api.post(`/teams/${activeTeam.id}/messages`, { message: msgText });
      if (res.data && res.data.chat_message) {
        setMessages(prev => [...prev, res.data.chat_message]);
      }
    } catch (err) {
      console.error("Error sending message", err);
    } finally {
      setSendingMsg(false);
    }
  };

  const filteredTeams = teams.filter(t =>
    t.name.toLowerCase().includes(searchTeam.toLowerCase()) ||
    (t.project_name || '').toLowerCase().includes(searchTeam.toLowerCase())
  );

  const canManageChannels = user?.role === 'Admin' || user?.role === 'Manager';

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col md:flex-row gap-4 font-sans overflow-hidden">
      {/* LEFT PANEL: TEAM CHANNELS LIST */}
      <div className="w-full md:w-80 bg-white border border-slate-200/80 rounded-3xl p-4 shadow-2xs flex flex-col shrink-0">
        {/* HEADER */}
        <div className="flex justify-between items-center mb-3">
          <div>
            <span className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block">PROJECT COMMUNICATION</span>
            <h2 className="text-base font-extrabold text-slate-900">Team Chat Channels</h2>
          </div>
          {canManageChannels && (
            <button
              onClick={() => setShowCreateTeamModal(true)}
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 shadow-md shadow-indigo-600/30 transition-all"
              title="Create Project Team Channel"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* SEARCH INPUT */}
        <div className="relative mb-3">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTeam}
            onChange={(e) => setSearchTeam(e.target.value)}
            placeholder="Search project channels..."
            className="w-full bg-slate-100/80 border-0 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* TEAM CHANNELS SCROLLABLE LIST */}
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {loadingTeams ? (
            <div className="p-4 text-center text-xs text-slate-400">Loading project channels...</div>
          ) : filteredTeams.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No project channels found.
              {canManageChannels && (
                <button onClick={() => setShowCreateTeamModal(true)} className="block mx-auto mt-2 text-indigo-600 font-bold hover:underline">
                  + Create Project Channel
                </button>
              )}
            </div>
          ) : (
            filteredTeams.map((t) => {
              const isActive = activeTeam?.id === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTeam(t)}
                  className={`w-full text-left p-3 rounded-2xl transition-all flex items-center justify-between ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-bold'
                      : 'bg-slate-50/70 hover:bg-slate-100 text-slate-800 border border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <div className={`p-2 rounded-xl shrink-0 ${isActive ? 'bg-indigo-500 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
                      <Hash className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs truncate leading-tight">{t.name}</div>
                      <div className={`text-[10px] font-medium truncate ${isActive ? 'text-indigo-200' : 'text-slate-400'}`}>
                        {t.member_count} members · {t.project_name || t.department_name || 'Project Team'}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT MAIN PANEL: ACTIVE TEAM CHAT WINDOW */}
      <div className="flex-1 bg-white border border-slate-200/80 rounded-3xl shadow-2xs flex flex-col overflow-hidden">
        {activeTeam ? (
          <>
            {/* TEAM CHAT HEADER */}
            <div className="px-6 py-3.5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl">
                  <Hash className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2 flex-wrap">
                    {activeTeam.name}
                    {activeTeam.project_name && (
                      <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                        Project: {activeTeam.project_name}
                      </span>
                    )}
                    <span className="text-[10px] font-extrabold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                      {activeTeam.member_count} Members
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">{activeTeam.description}</p>
                </div>
              </div>

              {/* TEAM MEMBER ROSTER AVATARS */}
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2 overflow-hidden">
                  {activeTeam.members?.slice(0, 5).map((m, idx) => (
                    <div
                      key={m.id || idx}
                      title={`${m.full_name} (${m.role})`}
                      className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center border border-indigo-200"
                    >
                      {m.full_name ? m.full_name[0].toUpperCase() : 'U'}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* CHAT MESSAGES THREAD */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50/40">
              {messages.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">
                  <MessageSquare className="w-8 h-8 text-indigo-300 mx-auto mb-2 opacity-50" />
                  No messages in #{activeTeam.name} yet. Send a message to start team conversation!
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.sender_id === user?.id;
                  const senderInitial = msg.sender_name ? msg.sender_name[0].toUpperCase() : 'U';

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                    >
                      {/* Avatar */}
                      <div className={`w-8 h-8 rounded-full font-black text-xs flex items-center justify-center shrink-0 border ${
                        isMe ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-200 text-slate-700 border-slate-300'
                      }`}>
                        {senderInitial}
                      </div>

                      {/* Message Content Bubble */}
                      <div className={`max-w-md ${isMe ? 'items-end text-right' : 'items-start text-left'}`}>
                        <div className="flex items-center gap-2 mb-1 px-1">
                          <span className="font-bold text-xs text-slate-900">{msg.sender_name}</span>
                          <span className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-md ${
                            msg.sender_role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                            msg.sender_role === 'Manager' ? 'bg-indigo-100 text-indigo-700' :
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {msg.sender_role}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>

                        <div className={`p-3 rounded-2xl text-xs font-medium leading-relaxed shadow-2xs ${
                          isMe
                            ? 'bg-indigo-600 text-white rounded-tr-none'
                            : 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-none'
                        }`}>
                          {msg.message}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* BOTTOM INPUT BAR */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-100 bg-white flex items-center gap-3">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={`Type a message in #${activeTeam.name}...`}
                className="flex-1 bg-slate-100/80 border-0 rounded-2xl px-4 py-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium"
              />
              <button
                type="submit"
                disabled={!newMessage.trim() || sendingMsg}
                className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-2xl shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-8 text-center text-slate-400 text-xs">
            Select a team channel from the left panel to open chat.
          </div>
        )}
      </div>

      {/* CREATE TEAM MODAL FOR ADMIN */}
      <CreateTeamModal
        isOpen={showCreateTeamModal}
        onClose={() => setShowCreateTeamModal(false)}
        onTeamCreated={fetchTeams}
      />
    </div>
  );
};

export default TeamChatPage;
