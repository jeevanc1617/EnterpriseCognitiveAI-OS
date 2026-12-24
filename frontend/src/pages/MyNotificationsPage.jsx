import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  Bell, 
  CheckCheck, 
  ShieldAlert, 
  Sparkles, 
  CheckCircle2, 
  Mail, 
  Smartphone, 
  Zap,
  Info,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MyNotificationsPage = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    fetchMyNotifications();
  }, []);

  const fetchMyNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error("Error fetching notifications", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAIRiskScanDispatch = async () => {
    setScanning(true);
    try {
      const res = await api.post('/notifications/ai-scan-dispatch');
      setToastMessage(res.data.message || 'AI Risk Scan complete! Multi-channel alerts dispatched.');
      setTimeout(() => setToastMessage(''), 5000);
      fetchMyNotifications();
    } catch (err) {
      console.error(err);
      alert('Failed to trigger AI Risk Scan');
    } finally {
      setScanning(false);
    }
  };

  const markAsRead = async (notifId) => {
    try {
      await api.patch(`/notifications/${notifId}/read`);
      setNotifications(notifications.map(n => n.id === notifId ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 font-sans">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Risk-Based Notifications Feed...
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl font-bold text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold text-indigo-600 uppercase tracking-wider block">MULTI-CHANNEL ALERT SYSTEM</span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">Risk-Based Smart Notifications</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Automated AI risk alerts routed via Dashboard (0-50%) and Email + SMS (51-100%)</p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          {(user?.role === 'Admin' || user?.role === 'Manager') && (
            <button
              onClick={handleAIRiskScanDispatch}
              disabled={scanning}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              {scanning ? 'Scanning AI Risks...' : 'Trigger AI Risk Scan & Alert Dispatch'}
            </button>
          )}

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all"
            >
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          )}
        </div>
      </div>

      {/* DELIVERY CHANNEL SUMMARY CHIPS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-center gap-3">
          <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <strong className="text-xs font-bold text-slate-900 block">Low Risk (0–50%)</strong>
            <span className="text-[11px] text-emerald-700 font-medium">Dashboard Notification Only</span>
          </div>
        </div>

        <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl flex items-center gap-3">
          <div className="p-2 bg-amber-100 text-amber-700 rounded-xl">
            <Mail className="w-4 h-4" />
          </div>
          <div>
            <strong className="text-xs font-bold text-slate-900 block">Medium/High Risk (51–100%)</strong>
            <span className="text-[11px] text-amber-700 font-medium">Dashboard + Email Alert Sent</span>
          </div>
        </div>

        <div className="p-3.5 bg-rose-50/80 border border-rose-200 rounded-2xl flex items-center gap-3">
          <div className="p-2 bg-rose-100 text-rose-700 rounded-xl">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <strong className="text-xs font-bold text-slate-900 block">Critical Risk Alerts</strong>
            <span className="text-[11px] text-rose-700 font-medium">SMS Sent to Registered Phone Number</span>
          </div>
        </div>
      </div>

      {/* NOTIFICATIONS FEED LIST */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-2xs space-y-4">
        {notifications.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">You have no notifications in your alert feed.</div>
        ) : (
          <div className="divide-y divide-slate-100 space-y-3">
            {notifications.map((notif) => {
              const isUnread = !notif.is_read;
              const isHighRisk = notif.risk_score > 0.5 || notif.type === 'danger' || notif.risk_level === 'High';

              return (
                <div 
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  className={`pt-3.5 first:pt-0 p-4 rounded-2xl transition-all cursor-pointer border ${
                    isUnread ? 'bg-indigo-50/50 border-indigo-200/80 shadow-2xs' : 'bg-slate-50/40 border-slate-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                        isHighRisk ? 'bg-rose-100 text-rose-700' : 'bg-indigo-100 text-indigo-700'
                      }`}>
                        {isHighRisk ? <ShieldAlert className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            notif.risk_level === 'High' || notif.risk_score >= 0.7 ? 'bg-rose-600 text-white' :
                            notif.risk_level === 'Medium' || notif.risk_score >= 0.5 ? 'bg-amber-500 text-white' :
                            'bg-emerald-600 text-white'
                          }`}>
                            {notif.risk_level || (notif.risk_score > 0.5 ? 'High' : 'Low')} Risk ({Math.round((notif.risk_score || 0) * 100)}%)
                          </span>

                          <span className="text-[10px] font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
                            Channel: {notif.delivery_channel || 'Dashboard Only'}
                          </span>

                          {notif.is_email_sent && (
                            <span className="text-[10px] font-extrabold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md flex items-center gap-1">
                              <Mail className="w-3 h-3" /> Email Sent ({notif.user_email || 'User Email'})
                            </span>
                          )}

                          {notif.is_sms_sent && (
                            <span className="text-[10px] font-extrabold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-md flex items-center gap-1">
                              <Smartphone className="w-3 h-3" /> SMS Alert Dispatched ({notif.user_phone || '+1 555-019-2834'})
                            </span>
                          )}
                        </div>

                        <p className="font-bold text-xs text-slate-900 leading-snug">{notif.message}</p>
                        <span className="text-[10px] text-slate-400 font-mono block">
                          {notif.created_at ? new Date(notif.created_at).toLocaleString() : 'Recently'}
                        </span>
                      </div>
                    </div>

                    {isUnread && (
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 shrink-0 mt-2"></span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyNotificationsPage;
