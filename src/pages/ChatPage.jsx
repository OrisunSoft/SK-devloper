import React, { useState, useEffect, useRef } from 'react';
import { Send, Users, Paperclip, Smile, AtSign, FileText, Image as ImageIcon, MessageSquare, Search, X } from 'lucide-react';
import Layout from '../components/Layout';
import { useApp } from '../context/AppContext';

const EMOJIS = ['👍', '✅', '🙏', '👋', '🔥', '⚠️', '📋', '💰', '🏢', '👷', '😊', '🎉'];

export default function ChatPage() {
  const { user, data, apiCall, toast } = useApp();
  const [channel, setChannel] = useState('group:all');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionRole, setMentionRole] = useState('all');
  const [memberSearch, setMemberSearch] = useState('');
  const [attachment, setAttachment] = useState(null);
  const bottomRef = useRef(null);

  const chatMembers = (data.users || []).filter((u) => ['superadmin', 'admin', 'manager', 'supervisor'].includes(u.role) && u.status === 'Active');

  const groups = [
    { id: 'group:all', name: 'All Team Group', sub: 'Super Admin, Admins, Managers & Supervisors' },
    { id: 'group:admins', name: 'Admins & Managers Group', sub: 'Management Coordination' },
    { id: 'group:supervisors', name: 'Supervisors Field Group', sub: 'Daily Site Operations' },
  ];

  const getDmId = (otherId) => `dm:${[user.id, otherId].sort().join('_')}`;

  const fetchMessages = async () => {
    try {
      const token = localStorage.getItem('sk_token');
      const res = await fetch(`/api/chat/messages?channel=${encodeURIComponent(channel)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) setMessages(await res.json());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchMessages();
    const timer = setInterval(fetchMessages, 5000);
    return () => clearInterval(timer);
  }, [channel]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleFileAttach = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiCall('/api/upload-file', 'POST', {
          dataUrl: String(reader.result || ''),
          folder: 'chat',
          fileName: file.name,
        });
        setAttachment({ url: res.url, name: file.name, mimeType: res.mimeType || file.type });
        toast('Attachment ready to send');
      } catch {
        toast('Failed to upload attachment', 'error');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && !attachment) return;
    const mentions = chatMembers.filter((m) => text.includes(`@${m.name}`)).map((m) => m.name);
    await apiCall('/api/chat/messages', 'POST', { channel, text, mentions, attachment });
    setText('');
    setAttachment(null);
    setShowEmoji(false);
    setShowMentions(false);
    await fetchMessages();
  };

  const activeGroup = groups.find((g) => g.id === channel);
  const activeDmMember = chatMembers.find((m) => getDmId(m.id) === channel);

  return (
    <Layout title="Team Chat" subtitle="WhatsApp-style Group & Direct Messaging with @Tags, Emojis & Documents">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-3 h-[72vh] min-h-[480px]">
        {/* Left Sidebar: Groups + Direct Messages */}
        <div className="border-r border-gray-200 dark:border-slate-800 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-gray-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Channels &amp; Direct Chats</p>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
            <div className="p-2 space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase text-blue-600">Groups</p>
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setChannel(g.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs ${channel === g.id ? 'bg-blue-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold truncate">{g.name}</p>
                    <p className={`text-[10px] truncate ${channel === g.id ? 'text-blue-100' : 'text-slate-400'}`}>{g.sub}</p>
                  </div>
                </button>
              ))}
            </div>
            <div className="p-2 space-y-1.5">
              <p className="px-2 text-[10px] font-bold uppercase text-emerald-600">Direct Messages ({chatMembers.filter((m) => m.id !== user.id).length})</p>
              <div className="relative px-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search person by name or role..."
                  className="w-full pl-8 pr-6 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {memberSearch && (
                  <button type="button" onClick={() => setMemberSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              {chatMembers
                .filter((m) => m.id !== user.id)
                .filter((m) => {
                  const q = memberSearch.trim().toLowerCase();
                  if (!q) return true;
                  return String(m.name || '').toLowerCase().includes(q) || String(m.role || '').toLowerCase().includes(q) || String(m.email || '').toLowerCase().includes(q);
                })
                .map((m) => {
                const dmChannel = getDmId(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setChannel(dmChannel)}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs ${channel === dmChannel ? 'bg-emerald-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 ${channel === dmChannel ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'}`}>
                      {(m.name || 'U').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold truncate">{m.name}</p>
                      <p className={`text-[10px] capitalize truncate ${channel === dmChannel ? 'text-emerald-100' : 'text-slate-400'}`}>{m.role}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Chat Area */}
        <div className="md:col-span-2 flex flex-col overflow-hidden bg-slate-50/70 dark:bg-slate-950/40">
          <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-5 h-5 text-emerald-600" />
              <div>
                <h3 className="text-sm font-bold">{activeGroup ? activeGroup.name : activeDmMember ? activeDmMember.name : 'Team Chat'}</h3>
                <p className="text-[11px] text-slate-500 capitalize">{activeGroup ? activeGroup.sub : activeDmMember?.role}</p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {messages.length === 0 ? (
              <div className="text-center text-xs text-slate-400 py-12">No messages yet. Start the conversation!</div>
            ) : messages.map((m) => {
              const isMe = m.senderId === user.id;
              const isImg = m.attachment?.mimeType?.startsWith('image/');
              return (
                <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs shadow-xs ${isMe ? 'bg-emerald-600 text-white rounded-br-none' : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-bl-none'}`}>
                    {!isMe && (
                      <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 mb-0.5 capitalize">
                        {m.senderName} ({m.senderRole})
                      </p>
                    )}
                    {m.attachment && (
                      <div className="mb-1.5">
                        {isImg ? (
                          <a href={m.attachment.url} target="_blank" rel="noreferrer">
                            <img src={m.attachment.url} alt={m.attachment.name} className="max-h-48 rounded-lg border border-white/20" />
                          </a>
                        ) : (
                          <a href={m.attachment.url} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg underline font-semibold ${isMe ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-blue-700'}`}>
                            <FileText className="w-3.5 h-3.5" /> {m.attachment.name}
                          </a>
                        )}
                      </div>
                    )}
                    {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                    <p className={`text-[9px] mt-1 text-right ${isMe ? 'text-emerald-100' : 'text-slate-400'}`}>
                      {String(m.createdAt || '').slice(11, 16)}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Emoji / Mention Popovers */}
          {showEmoji && (
            <div className="px-4 py-2 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 flex flex-wrap gap-2">
              {EMOJIS.map((em) => (
                <button key={em} type="button" onClick={() => setText((t) => t + em)} className="text-lg hover:scale-110 transition-transform">{em}</button>
              ))}
            </div>
          )}
          {showMentions && (() => {
            const mq = mentionQuery.trim().toLowerCase();
            const matches = chatMembers
              .filter((m) => m.id !== user.id)
              .filter((m) => mentionRole === 'all' || m.role === mentionRole)
              .filter((m) => !mq || m.name.toLowerCase().includes(mq) || m.role.toLowerCase().includes(mq))
              .slice(0, 6);
            return (
              <div className="mx-3 mb-2 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 shadow-xl overflow-hidden max-w-sm">
                <div className="p-2.5 border-b border-gray-100 dark:border-slate-800 space-y-2 bg-slate-50 dark:bg-slate-800/70">
                  <div className="flex items-center justify-between gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={mentionQuery}
                        onChange={(e) => setMentionQuery(e.target.value)}
                        placeholder="Search member to @tag..."
                        className="w-full pl-8 pr-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => { setShowMentions(false); setMentionQuery(''); }}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[['all', 'All'], ['superadmin', 'Super Admin'], ['admin', 'Admin'], ['manager', 'Manager'], ['supervisor', 'Supervisor']].map(([rk, rl]) => (
                      <button
                        key={rk}
                        type="button"
                        onClick={() => setMentionRole(rk)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${mentionRole === rk ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}
                      >
                        {rl}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-slate-800 max-h-52 overflow-y-auto">
                  {matches.length === 0 ? (
                    <p className="p-3 text-center text-[11px] text-slate-400">No matching members</p>
                  ) : matches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setText((t) => {
                          const replaced = t.replace(/@[^\s@]*$/, '');
                          return `${replaced}@${m.name} `;
                        });
                        setShowMentions(false);
                        setMentionQuery('');
                      }}
                      className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                          {(m.name || 'U').slice(0, 2).toUpperCase()}
                        </span>
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">{m.name}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold capitalize text-slate-600 dark:text-slate-300 shrink-0">
                        {m.role}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {attachment && (
            <div className="px-4 py-1.5 bg-blue-50 dark:bg-slate-800 border-t border-blue-100 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
                {attachment.mimeType?.startsWith('image/') ? <ImageIcon className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                Attached: {attachment.name}
              </span>
              <button type="button" onClick={() => setAttachment(null)} className="text-rose-600 font-bold">Remove</button>
            </div>
          )}

          <form onSubmit={handleSend} className="p-3 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 flex items-center gap-2">
            <button type="button" onClick={() => setShowEmoji((v) => !v)} className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Emoji">
              <Smile className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setShowMentions((v) => !v)} className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Tag @Member">
              <AtSign className="w-4 h-4" />
            </button>
            <label className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Send Image / Document">
              <Paperclip className="w-4 h-4" />
              <input type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" onChange={handleFileAttach} className="hidden" />
            </label>
            <input
              value={text}
              onChange={(e) => {
                const val = e.target.value;
                setText(val);
                const m = val.match(/@([^\s@]*)$/);
                if (m) {
                  setMentionQuery(m[1]);
                  setShowMentions(true);
                }
              }}
              placeholder="Type a message, use @ to tag someone..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button type="submit" className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white" aria-label="Send">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
