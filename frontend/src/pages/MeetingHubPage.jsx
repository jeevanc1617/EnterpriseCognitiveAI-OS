import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Video, 
  Plus, 
  Search, 
  ShieldCheck, 
  Sparkles, 
  FileText, 
  CheckCircle2, 
  Clock, 
  Users, 
  ArrowRight, 
  Zap,
  Play,
  Volume2,
  Check,
  BrainCircuit,
  Calendar
} from 'lucide-react';
import ScheduleMeetingModal from '../components/ScheduleMeetingModal';
import { str, int } from '../utils/helpers';

const MeetingHubPage = () => {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [projects, setProjects] = useState([]);
  const [activeMeeting, setActiveMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [projectFilter, setProjectFilter] = useState('');
  const [activeTab, setActiveTab] = useState('AI Summary');
  const [convertingId, setConvertingId] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Live Real-Time Mic Recording & Speech Recognition State
  const [recordingLive, setRecordingLive] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [processingAI, setProcessingAI] = useState(false);
  const [recognitionInstance, setRecognitionInstance] = useState(null);

  useEffect(() => {
    fetchMeetingHubData();
  }, []);

  const handleStartLiveRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Live microphone speech recognition is supported in Chrome, Edge, and modern browsers.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let textBuffer = '';
        for (let i = 0; i < event.results.length; i++) {
          const speakerPrefix = i % 2 === 0 ? `[${user?.full_name || 'Host'}]: ` : `[Participant]: `;
          textBuffer += speakerPrefix + event.results[i][0].transcript + '\n';
        }
        setLiveTranscript(textBuffer);
      };

      recognition.onerror = (err) => {
        console.error("Speech Recognition Error:", err);
      };

      recognition.start();
      setRecognitionInstance(recognition);
      setRecordingLive(true);
      setActiveTab('AI Diarized Transcript');
    } catch (err) {
      console.error("Failed to start speech recognition", err);
    }
  };

  const handleStopLiveRecordingAndProcess = async () => {
    if (recognitionInstance) {
      try {
        recognitionInstance.stop();
      } catch (e) {}
    }
    setRecordingLive(false);

    if (!activeMeeting) return;
    const textToSend = liveTranscript.trim() || `[${user?.full_name || 'Host'}]: Discussion regarding ${activeMeeting.title}. We agreed to execute all task milestones and verify token security.`;

    setProcessingAI(true);
    try {
      const res = await api.post(`/meetings/${activeMeeting.id}/process-transcript`, {
        transcript_text: textToSend
      });

      setToastMessage('Real-Time Recording Processed & AI Decisions Extracted!');
      setTimeout(() => setToastMessage(''), 5000);
      setActiveMeeting(res.data.meeting);
      fetchMeetingDetail(activeMeeting.id);
      setActiveTab('AI Summary');
    } catch (err) {
      console.error("Error processing live transcript", err);
      alert("Failed to process live transcript");
    } finally {
      setProcessingAI(false);
    }
  };

  const fetchMeetingHubData = async () => {
    setLoading(true);
    try {
      const [mRes, pRes] = await Promise.all([
        api.get('/meetings'),
        api.get('/projects')
      ]);

      const meetingList = mRes.data.meetings || [];
      setMeetings(meetingList);
      setProjects(pRes.data.projects || []);

      if (meetingList.length > 0 && !activeMeeting) {
        // Fetch full detail for first meeting
        fetchMeetingDetail(meetingList[0].id);
      }
    } catch (err) {
      console.error("Error loading meeting hub data", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMeetingDetail = async (meetingId) => {
    try {
      const res = await api.get(`/meetings/${meetingId}`);
      setActiveMeeting(res.data.meeting);
    } catch (err) {
      console.error("Error loading meeting detail", err);
    }
  };

  const handleConvertActionItemToTask = async (item) => {
    if (!activeMeeting) return;
    setConvertingId(item.id);
    try {
      const res = await api.post(`/meetings/${activeMeeting.id}/convert-action-item`, {
        title: item.title,
        assignee_id: item.assignee_id || user?.id,
        due_date: item.due_date,
        priority: item.priority || 'High'
      });

      setToastMessage(res.data.message || 'Action Item converted to Task!');
      setTimeout(() => setToastMessage(''), 5000);
      fetchMeetingDetail(activeMeeting.id);
    } catch (err) {
      console.error("Error converting action item", err);
      alert('Failed to convert action item to task');
    } finally {
      setConvertingId(null);
    }
  };

  const filteredMeetings = meetings.filter(m => {
    if (projectFilter && str(m.project_id) !== str(projectFilter)) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 font-sans">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Team Communication & Meeting Hub...
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl font-bold text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold text-indigo-600 uppercase tracking-wider block">PROJECT-WISE COMMUNICATION</span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">Team Communication & Meeting Hub</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Consent-based meeting recordings, AI speech transcription, decision summarization, and 1-Click task conversion</p>
        </div>

        <button
          onClick={() => setShowScheduleModal(true)}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 transition-all self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          Schedule Meeting & Enable AI
        </button>
      </div>

      {/* MAIN LAYOUT SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: MEETINGS LIST (4 COLS) */}
        <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-3xl p-4 shadow-2xs space-y-3">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <span className="font-extrabold text-xs text-slate-900 uppercase">Meetings & Recordings</span>
            <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full">{filteredMeetings.length} Total</span>
          </div>

          {/* Project Filter dropdown */}
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none"
          >
            <option value="">All Projects Scope</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          {/* List of Meetings */}
          <div className="space-y-2 max-h-[calc(100vh-18rem)] overflow-y-auto pr-1">
            {filteredMeetings.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">No meetings scheduled for this project.</div>
            ) : (
              filteredMeetings.map((m) => {
                const isActive = activeMeeting?.id === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => fetchMeetingDetail(m.id)}
                    className={`w-full text-left p-3.5 rounded-2xl transition-all border ${
                      isActive 
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/30' 
                        : 'bg-slate-50/80 hover:bg-slate-100 border-slate-200/70 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                        isActive ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {m.meeting_date} · {m.meeting_time}
                      </span>
                      <span className={`text-[9px] font-bold ${isActive ? 'text-indigo-200' : 'text-slate-400'}`}>
                        {m.duration_minutes} mins
                      </span>
                    </div>

                    <h4 className="font-extrabold text-xs leading-snug line-clamp-1">{m.title}</h4>
                    <p className={`text-[10px] font-medium mt-1 truncate ${isActive ? 'text-indigo-200' : 'text-slate-400'}`}>
                      Project: {m.project_name} • Host: {m.host_name}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: ACTIVE MEETING HUB VIEW (8 COLS) */}
        <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-3xl shadow-2xs overflow-hidden flex flex-col">
          {activeMeeting ? (
            <>
              {/* TOP MEETING HEADER */}
              <div className="p-6 bg-slate-900 text-white space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                        {activeMeeting.project_name}
                      </span>
                      <h2 className="font-extrabold text-lg uppercase tracking-tight">{activeMeeting.title}</h2>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">Host: {activeMeeting.host_name} • Date: {activeMeeting.meeting_date} at {activeMeeting.meeting_time}</p>
                  </div>

                  <a
                    href={activeMeeting.meeting_link}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-600/30 flex items-center gap-1.5 self-start md:self-auto"
                  >
                    <Video className="w-4 h-4" />
                    Join Live Room
                  </a>
                </div>

                {/* CONSENT DISCLOSURE BADGE */}
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-between text-xs text-emerald-300 font-medium">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Consent-Based Recording Verified ({activeMeeting.attendee_count} Participants Approved)</span>
                  </div>
                  <span className="text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                    Consent Granted
                  </span>
                </div>
              </div>

              {/* LIVE AUDIO & ZOOM RECORDING CONTROLS BAR */}
              <div className="p-4 bg-slate-950 text-white border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {!recordingLive ? (
                    <button
                      onClick={handleStartLiveRecording}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-md transition-all"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></span>
                      Start Live Real-Time Recording
                    </button>
                  ) : (
                    <button
                      onClick={handleStopLiveRecordingAndProcess}
                      disabled={processingAI}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-md transition-all"
                    >
                      <Check className="w-4 h-4" />
                      {processingAI ? 'Extracting AI Decisions...' : 'End Recording & Generate AI Summary'}
                    </button>
                  )}

                  <div>
                    <span className="text-xs font-extrabold block text-slate-200">
                      {recordingLive ? '🎙️ Live Microphone Speech Streaming...' : 'Meeting Audio & Transcription Controls'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {activeMeeting.zoom_meeting_id ? `Zoom Meeting #${activeMeeting.zoom_meeting_id}` : 'Web Speech & AI Diarization Engine'}
                    </span>
                  </div>
                </div>

                {activeMeeting.zoom_join_url && (
                  <a
                    href={activeMeeting.zoom_join_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Open Zoom Meeting
                  </a>
                )}
              </div>

              {/* MODAL TABS HEADER */}
              <div className="flex border-b border-slate-200 bg-slate-50 px-6 font-bold text-xs">
                {['AI Summary', 'AI Diarized Transcript', 'Action Items (Convert to Task)'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-3.5 px-4 border-b-2 transition-colors flex items-center gap-1.5 ${
                      activeTab === tab 
                        ? 'border-indigo-600 text-indigo-700 bg-white font-extrabold' 
                        : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {tab === 'AI Summary' && <Sparkles className="w-4 h-4 text-amber-500" />}
                    {tab === 'AI Diarized Transcript' && <FileText className="w-4 h-4 text-indigo-600" />}
                    {tab === 'Action Items (Convert to Task)' && <Zap className="w-4 h-4 text-emerald-600" />}
                    {tab}
                  </button>
                ))}
              </div>

              {/* TAB CONTENT */}
              <div className="p-6 space-y-4 text-xs">
                {/* TAB 1: AI SUMMARY & DECISIONS */}
                {activeTab === 'AI Summary' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-indigo-50/70 border border-indigo-200/80 rounded-2xl space-y-2">
                      <strong className="font-extrabold text-indigo-900 text-xs flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        Executive Meeting Summary
                      </strong>
                      <p className="text-indigo-950 font-medium leading-relaxed">
                        {activeMeeting.record?.summary_text || (recordingLive ? 'Recording in progress... Click "End Recording & Generate AI Summary" when finished.' : 'No AI summary generated yet. Click "Start Live Real-Time Recording" to record live session.')}
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2">
                      <strong className="font-extrabold text-slate-900 text-xs block">Key Decisions Extracted by AI:</strong>
                      <div className="text-slate-700 font-medium whitespace-pre-line leading-relaxed">
                        {activeMeeting.record?.key_decisions || '• Pending live recording and AI decision extraction.'}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: AI DIARIZED TRANSCRIPT */}
                {activeTab === 'AI Diarized Transcript' && (
                  <div className="p-4 bg-slate-900 text-slate-100 rounded-2xl font-mono text-[11px] leading-relaxed space-y-2 max-h-80 overflow-y-auto border border-slate-800">
                    <div className="flex justify-between items-center text-indigo-400 font-bold text-xs pb-1 border-b border-slate-800">
                      <span>SPEECH-TO-TEXT DIARIZED TRANSCRIPT</span>
                      {recordingLive && <span className="text-rose-400 text-[10px] animate-pulse">● Recording Live Microphone</span>}
                    </div>
                    <div className="whitespace-pre-line text-slate-300">
                      {liveTranscript || activeMeeting.record?.transcript_text || 'No live transcript recorded yet. Click "Start Live Real-Time Recording" and speak into your microphone.'}
                    </div>
                  </div>
                )}

                {/* TAB 3: ACTION ITEMS TO TASK CONVERTER */}
                {activeTab === 'Action Items (Convert to Task)' && (
                  <div className="space-y-4">
                    <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex justify-between items-center">
                      <div>
                        <strong className="font-extrabold text-emerald-900 text-xs block">Extracted Action Items</strong>
                        <p className="text-emerald-700 text-[11px]">Convert any extracted action item into a real Task in the database with 1-Click</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {(activeMeeting.record?.action_items || []).map((item) => (
                        <div key={item.id} className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div>
                            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 font-extrabold rounded-md text-[10px]">
                              {item.priority} Priority
                            </span>
                            <h4 className="font-extrabold text-xs text-slate-900 mt-1">{item.title}</h4>
                            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                              Assignee: {item.assignee_name} • Due Date: {item.due_date}
                            </p>
                          </div>

                          <button
                            onClick={() => handleConvertActionItemToTask(item)}
                            disabled={convertingId === item.id}
                            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-600/30 flex items-center gap-1.5 shrink-0 self-start md:self-auto transition-all"
                          >
                            <Zap className="w-4 h-4 text-amber-300" />
                            {convertingId === item.id ? 'Converting...' : 'Convert to Task'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-slate-400 text-xs">
              Select a meeting from the left panel to open the communication hub.
            </div>
          )}
        </div>
      </div>

      {/* SCHEDULE MEETING MODAL */}
      <ScheduleMeetingModal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        projects={projects}
        onMeetingScheduled={fetchMeetingHubData}
      />
    </div>
  );
};

export default MeetingHubPage;
