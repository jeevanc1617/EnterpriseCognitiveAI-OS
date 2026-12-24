import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Bot, Sparkles, ShieldCheck, User, MessageSquare } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const AIChatDrawer = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (user && messages.length === 0) {
      setMessages([
        {
          sender: 'ai',
          text: `Hello ${user.full_name}! I am your AI Workflow Assistant connected directly to live enterprise project telemetry. How can I assist you today?`
        }
      ]);
    }
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen) return null;

  const handleSend = async (textToSend) => {
    const queryText = textToSend || input;
    if (!queryText.trim()) return;

    const userMsg = { sender: 'user', text: queryText };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', { message: queryText });
      const aiMsg = { sender: 'ai', text: res.data.response };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      const errorMsg = { sender: 'ai', text: "Sorry, I encountered an error processing your query. Please try again." };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  // Pre-built Quick Prompt Chips tailored by Role
  const rolePrompts = {
    Employee: [
      "What are my pending tasks?",
      "Which task is due next?",
      "Which of my tasks are at risk?",
      "What is my current workload?"
    ],
    Manager: [
      "Which projects are at risk?",
      "Who is overloaded?",
      "Why is this task delayed?",
      "What solution can I take?",
      "Which employee can handle this task?"
    ],
    Admin: [
      "Organization-level statistics",
      "User information",
      "Department statistics",
      "System activity"
    ]
  };

  const activePrompts = rolePrompts[user?.role] || rolePrompts.Employee;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-96 bg-white border-l border-slate-200 shadow-2xl z-50 flex flex-col justify-between overflow-hidden">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-indigo-900 to-slate-900 text-white flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
            <Bot className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="font-bold text-sm leading-none">AI Workflow Assistant</h3>
            <span className="text-[10px] text-indigo-200 font-semibold">{user?.role} Scope • Live Connected</span>
          </div>
        </div>
        <button onClick={onClose} className="text-indigo-200 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs shadow-xs leading-relaxed whitespace-pre-wrap ${
              m.sender === 'user' 
                ? 'bg-indigo-600 text-white font-medium rounded-br-none' 
                : 'bg-white border border-slate-200 text-slate-900 font-medium rounded-bl-none'
            }`}>
              {m.sender === 'ai' && (
                <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-700 uppercase tracking-wider mb-1">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  Enterprise AI Engine
                </div>
              )}
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-2xl p-3 text-xs text-slate-500 flex items-center gap-2">
              <div className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              Querying live database telemetry...
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Prompt Chips */}
      <div className="p-3 bg-white border-t border-slate-200 space-y-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Suggested Queries</span>
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
          {activePrompts.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(prompt)}
              className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 transition-colors text-left"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2 pt-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
            placeholder={`Ask AI (${user?.role} Queries)...`}
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl font-bold transition-all shadow-md"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default AIChatDrawer;
