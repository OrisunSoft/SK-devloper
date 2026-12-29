import React, { useState } from 'react';
import {
  Plus, Search, Eye, Trash2, Edit2, Bell, Calendar, Clock,
  LayoutGrid, List, Phone, Mail, MessageSquare, CheckCircle2, ArrowRight,
} from 'lucide-react';
import Layout from '../components/Layout';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp, formatINR } from '../context/AppContext';

const KANBAN_STAGES = [
  { key: 'New', label: 'New Leads', color: 'border-t-blue-500', badge: 'bg-blue-100 text-blue-700' },
  { key: 'Ongoing', label: 'Ongoing / Rescheduled', color: 'border-t-amber-500', badge: 'bg-amber-100 text-amber-700' },
  { key: 'Negotiation', label: 'Negotiation', color: 'border-t-purple-500', badge: 'bg-purple-100 text-purple-700' },
  { key: 'Converted', label: 'Converted', color: 'border-t-emerald-500', badge: 'bg-emerald-100 text-emerald-700' },
  { key: 'Lost', label: 'Lost', color: 'border-t-red-500', badge: 'bg-red-100 text-red-700' },
];

export default function CrmPage() {
  const { user, data, apiCall, toast } = useApp();
  const [tab, setTab] = useState('Leads');
  const [leadView, setLeadView] = useState('kanban'); // 'kanban' | 'list'
  const [search, setSearch] = useState('');

  // Modals & editing state
  const [clientModal, setClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [viewClient, setViewClient] = useState(null);

  const [leadModal, setLeadModal] = useState(false);
  const [editingLead, setEditingLead] = useState(null);

  const [commModal, setCommModal] = useState(false);
  const [editingComm, setEditingComm] = useState(null);

  const [cForm, setCForm] = useState({
    name: '', company: '', email: '', phone: '', city: '', expectedValue: '', industry: '', address: '', status: 'Active',
  });
  const [lForm, setLForm] = useState({
    name: '', company: '', email: '', phone: '', value: '', stage: 'New', source: 'Website', assignedTo: '',
    followUpDate: '', followUpTime: '', alertEnabled: false, notes: '',
  });
  const [mForm, setMForm] = useState({
    clientName: data.crmClients[0]?.company || '', type: 'meeting', subject: '', notes: '',
    date: new Date().toISOString().split('T')[0], followUpRequired: false, followUpDate: '',
  });

  // Map legacy stage names cleanly onto our 5 Kanban columns
  const normalizeStage = (stage) => {
    if (stage === 'Site Survey' || stage === 'Proposal Sent' || stage === 'Ongoing') return 'Ongoing';
    if (stage === 'Won' || stage === 'Converted') return 'Converted';
    if (KANBAN_STAGES.some((s) => s.key === stage)) return stage;
    return 'New';
  };

  const totalClientVal = data.crmClients.reduce((s, c) => s + Number(c.expectedValue || 0), 0);
  const totalPipelineVal = data.crmLeads.reduce((s, l) => s + Number(l.value || 0), 0);
  const alertLeadsCount = data.crmLeads.filter((l) => l.alertEnabled || normalizeStage(l.stage) === 'Ongoing').length;

  const openNewClient = () => {
    setEditingClient(null);
    setCForm({ name: '', company: '', email: '', phone: '', city: '', expectedValue: '', industry: '', address: '', status: 'Active' });
    setClientModal(true);
  };

  const openEditClient = (c) => {
    setEditingClient(c);
    setCForm({ ...c, expectedValue: c.expectedValue || '' });
    setClientModal(true);
  };

  const openNewLead = (defaultStage = 'New') => {
    setEditingLead(null);
    setLForm({
      name: '', company: '', email: '', phone: '', value: '', stage: defaultStage, source: 'Direct',
      followUpDate: '', followUpTime: '', alertEnabled: defaultStage === 'Ongoing', notes: '',
    });
    setLeadModal(true);
  };

  const openEditLead = (l) => {
    setEditingLead(l);
    setLForm({
      ...l,
      stage: normalizeStage(l.stage),
      value: l.value || '',
      followUpDate: l.followUpDate || '',
      followUpTime: l.followUpTime || '',
      alertEnabled: Boolean(l.alertEnabled),
      notes: l.notes || '',
    });
    setLeadModal(true);
  };

  const openNewComm = () => {
    setEditingComm(null);
    setMForm({ clientName: data.crmClients[0]?.company || '', type: 'Meeting', subject: '', notes: '', date: new Date().toISOString().split('T')[0] });
    setCommModal(true);
  };

  const openEditComm = (m) => {
    setEditingComm(m);
    setMForm({ ...m });
    setCommModal(true);
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    const payload = { ...cForm, expectedValue: Number(cForm.expectedValue || 0) };
    if (editingClient) {
      await apiCall(`/api/crm/clients/${editingClient.id}`, 'PUT', payload);
      toast('Client updated!');
    } else {
      await apiCall('/api/crm/clients', 'POST', payload);
      toast('Client added!');
    }
    setClientModal(false);
  };

  const handleSaveLead = async (e) => {
    e.preventDefault();
    const payload = { ...lForm, value: Number(lForm.value || 0) };
    if (editingLead) {
      await apiCall(`/api/crm/leads/${editingLead.id}`, 'PUT', payload);
      toast('Lead updated!');
    } else {
      await apiCall('/api/crm/leads', 'POST', payload);
      toast('Lead created!');
    }
    setLeadModal(false);
  };

  const handleSaveComm = async (e) => {
    e.preventDefault();
    const payload = { ...mForm, loggedBy: user.name };
    if (editingComm) {
      await apiCall(`/api/crm/comms/${editingComm.id}`, 'PUT', payload);
      toast('Communication updated!');
    } else {
      await apiCall('/api/crm/comms', 'POST', payload);
      toast('Communication logged!');
    }
    setCommModal(false);
  };

  const handleConvertLeadToClient = async (lead) => {
    await apiCall(`/api/crm/leads/${lead.id}`, 'PUT', { stage: 'Converted' });
    await apiCall('/api/crm/clients', 'POST', {
      name: lead.name,
      company: lead.company,
      email: lead.email || '',
      phone: lead.phone || '',
      city: 'Pune',
      expectedValue: Number(lead.value || 0),
      industry: 'Facility Management',
      status: 'Active',
    });
    toast(`${lead.company} converted to Client!`);
  };

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm';
  const labelCls = 'block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1';

  return (
    <Layout title="CRM Management" subtitle="Clients, Kanban Leads Pipeline, Reschedule Alerts & Communications">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiCard title="Total Clients" value={data.crmClients.length} subtitle={formatINR(totalClientVal)} color="blue" />
        <KpiCard title="Pipeline Leads" value={data.crmLeads.length} subtitle={formatINR(totalPipelineVal)} color="purple" />
        <KpiCard title="Follow-ups / Alerts" value={alertLeadsCount} subtitle="Ongoing & Rescheduled" color="amber" />
        <KpiCard title="Communications" value={data.crmComms.length} subtitle="Logged interactions" color="green" />
      </div>

      {/* Tab Bar & Primary Action */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'Leads', label: 'Leads Pipeline' },
            { key: 'Clients', label: 'Clients' },
            { key: 'Comm', label: 'Communications' },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                tab === t.key ? 'bg-blue-600 text-white shadow-xs' : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {tab === 'Leads' && (
            <div className="inline-flex rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <button onClick={() => setLeadView('kanban')} className={`px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 ${leadView === 'kanban' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>
                <LayoutGrid className="w-3.5 h-3.5" /> Kanban
              </button>
              <button onClick={() => setLeadView('list')} className={`px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 ${leadView === 'list' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>
                <List className="w-3.5 h-3.5" /> List
              </button>
            </div>
          )}
          <button
            onClick={() => (tab === 'Clients' ? openNewClient() : tab === 'Leads' ? openNewLead('New') : openNewComm())}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Add {tab === 'Comm' ? 'Comm' : tab === 'Clients' ? 'Client' : 'Lead'}
          </button>
        </div>
      </div>

      {/* TAB: LEADS (KANBAN + LIST + PIPELINE CHART) */}
      {tab === 'Leads' && (
        <div className="space-y-4">
          {/* Pipeline Distribution Chart Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-2.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-500">Pipeline Stage Distribution</span>
              <span className="font-bold text-slate-700 dark:text-slate-200">Total: {formatINR(totalPipelineVal)}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              {KANBAN_STAGES.map((st) => {
                const stLeads = data.crmLeads.filter((l) => normalizeStage(l.stage) === st.key);
                const stVal = stLeads.reduce((a, b) => a + Number(b.value || 0), 0);
                return (
                  <div key={st.key} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold truncate">{st.key}</span>
                      <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${st.badge}`}>{stLeads.length}</span>
                    </div>
                    <p className="font-bold text-slate-800 dark:text-white mt-1">{formatINR(stVal)}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {leadView === 'kanban' ? (
            <div className="flex lg:grid lg:grid-cols-5 gap-3 overflow-x-auto pb-3 snap-x snap-mandatory">
              {KANBAN_STAGES.map((st) => {
                const stLeads = data.crmLeads.filter((l) => normalizeStage(l.stage) === st.key);
                return (
                  <div
                    key={st.key}
                    className={`w-[82vw] max-w-[300px] shrink-0 snap-start lg:w-auto lg:max-w-none bg-slate-100/80 dark:bg-slate-900/80 rounded-xl border border-gray-200 dark:border-slate-800 border-t-4 ${st.color} p-3 flex flex-col gap-2.5 min-h-[280px]`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className="text-xs font-bold text-slate-800 dark:text-white truncate">{st.label}</h3>
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${st.badge}`}>{stLeads.length}</span>
                      </div>
                      <button onClick={() => openNewLead(st.key)} className="p-1 rounded hover:bg-white dark:hover:bg-slate-800 text-slate-500 shrink-0" title={`Add to ${st.label}`}>
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      {stLeads.length === 0 ? (
                        <p className="text-[11px] text-slate-400 text-center py-6">No leads</p>
                      ) : (
                        stLeads.map((l) => (
                          <div key={l.id} className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-3 shadow-xs space-y-2 text-xs">
                            <div className="flex justify-between items-start gap-1">
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white truncate">{l.company}</p>
                                <p className="text-[11px] text-slate-500 truncate">{l.name}</p>
                              </div>
                              {l.alertEnabled && (
                                <span title="Follow-up Alert Active" className="p-1 rounded-full bg-amber-100 text-amber-600 shrink-0">
                                  <Bell className="w-3 h-3" />
                                </span>
                              )}
                            </div>

                            <p className="font-bold text-emerald-600">{formatINR(l.value)}</p>

                            {(l.followUpDate || l.followUpTime) && (
                              <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 text-[10px] flex items-center gap-1.5">
                                <Calendar className="w-3 h-3 shrink-0" />
                                <span className="truncate">{l.followUpDate || 'TBD'} {l.followUpTime ? `• ${l.followUpTime}` : ''}</span>
                              </div>
                            )}

                            <div className="flex items-center justify-between pt-1.5 border-t border-gray-100 dark:border-slate-700 gap-1">
                              <select
                                value={normalizeStage(l.stage)}
                                onChange={(e) => apiCall(`/api/crm/leads/${l.id}`, 'PUT', { stage: e.target.value })}
                                className="px-1.5 py-1 rounded border border-gray-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-[10px] font-semibold flex-1 min-w-0"
                              >
                                {KANBAN_STAGES.map((opt) => <option key={opt.key} value={opt.key}>{opt.key}</option>)}
                              </select>
                              <button onClick={() => openEditLead(l)} className="p-1 rounded text-blue-600 hover:bg-blue-50 shrink-0" title="Edit / Reschedule"><Edit2 className="w-3.5 h-3.5" /></button>
                              <button onClick={() => apiCall(`/api/crm/leads/${l.id}`, 'DELETE')} className="p-1 rounded text-red-500 hover:bg-red-50 shrink-0" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>

                            {st.key !== 'Converted' && (
                              <button
                                onClick={() => handleConvertLeadToClient(l)}
                                className="w-full py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-[10px] inline-flex items-center justify-center gap-1"
                              >
                                <CheckCircle2 className="w-3 h-3" /> Convert to Client
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
                  <tr><th className="px-3 py-2.5">Company / Contact</th><th className="px-3 py-2.5">Value</th><th className="px-3 py-2.5">Stage</th><th className="px-3 py-2.5">Reschedule / Alert</th><th className="px-3 py-2.5">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                  {data.crmLeads.map((l) => (
                    <tr key={l.id}>
                      <td className="px-3 py-2.5 font-bold">{l.company}<p className="font-normal text-slate-400">{l.name} • {l.phone}</p></td>
                      <td className="px-3 py-2.5 font-semibold text-emerald-600">{formatINR(l.value)}</td>
                      <td className="px-3 py-2.5"><StatusBadge status={normalizeStage(l.stage)} /></td>
                      <td className="px-3 py-2.5">{l.followUpDate ? `${l.followUpDate} ${l.followUpTime || ''}` : '-'} {l.alertEnabled && <Bell className="w-3 h-3 inline text-amber-500 ml-1" />}</td>
                      <td className="px-3 py-2.5 flex gap-2">
                        <button onClick={() => openEditLead(l)} className="text-blue-600"><Edit2 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => apiCall(`/api/crm/leads/${l.id}`, 'DELETE')} className="text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: CLIENTS */}
      {tab === 'Clients' && (
        <div className="space-y-3">
          <div className="relative max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search clients..." className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
                <tr><th className="px-3 py-2.5">Client</th><th className="px-3 py-2.5">Company</th><th className="px-3 py-2.5">Value</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Contact</th><th className="px-3 py-2.5">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {data.crmClients.filter((c) => c.company.toLowerCase().includes(search.toLowerCase()) || c.name.toLowerCase().includes(search.toLowerCase())).map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2.5 font-bold">{c.name}</td>
                    <td className="px-3 py-2.5">{c.company}</td>
                    <td className="px-3 py-2.5 font-semibold">{formatINR(c.expectedValue)}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={c.status} /></td>
                    <td className="px-3 py-2.5">{c.phone} • {c.email}</td>
                    <td className="px-3 py-2.5 flex gap-2">
                      <button onClick={() => setViewClient(c)} className="text-slate-600" title="View"><Eye className="w-3.5 h-3.5" /></button>
                      <button onClick={() => openEditClient(c)} className="text-blue-600" title="Edit"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => apiCall(`/api/crm/clients/${c.id}`, 'DELETE')} className="text-red-500" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: COMMUNICATIONS */}
      {tab === 'Comm' && (
        <div className="space-y-3">
          {data.crmComms.map((m) => (
            <div key={m.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex flex-wrap justify-between items-start gap-3 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px]">{m.type}</span>
                  <span className="font-bold text-sm">{m.subject}</span>
                  <span className="text-slate-400">• {m.date}</span>
                </div>
                <p className="text-blue-600 font-semibold mt-1">{m.clientName}</p>
                <p className="text-slate-500 mt-1">{m.notes}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openEditComm(m)} className="p-1.5 rounded-lg bg-blue-50 text-blue-600" title="Edit"><Edit2 className="w-3.5 h-3.5" /></button>
                <button onClick={() => apiCall(`/api/crm/comms/${m.id}`, 'DELETE')} className="p-1.5 rounded-lg bg-red-50 text-red-600" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ADD / EDIT CLIENT MODAL */}
      <Modal open={clientModal} onClose={() => setClientModal(false)} title={editingClient ? `Edit Client — ${editingClient.company}` : 'Add Client'}>
        <form onSubmit={handleSaveClient} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div><label className={labelCls}>Name *</label><input required className={inputCls} value={cForm.name} onChange={(e) => setCForm({ ...cForm, name: e.target.value })} /></div>
          <div><label className={labelCls}>Company *</label><input required className={inputCls} value={cForm.company} onChange={(e) => setCForm({ ...cForm, company: e.target.value })} /></div>
          <div><label className={labelCls}>Email</label><input type="email" className={inputCls} value={cForm.email} onChange={(e) => setCForm({ ...cForm, email: e.target.value })} /></div>
          <div><label className={labelCls}>Phone</label><input className={inputCls} value={cForm.phone} onChange={(e) => setCForm({ ...cForm, phone: e.target.value })} /></div>
          <div><label className={labelCls}>Expected Value (₹)</label><input type="number" className={inputCls} value={cForm.expectedValue} onChange={(e) => setCForm({ ...cForm, expectedValue: e.target.value })} /></div>
          <div><label className={labelCls}>City</label><input className={inputCls} value={cForm.city} onChange={(e) => setCForm({ ...cForm, city: e.target.value })} /></div>
          <div><label className={labelCls}>Status</label><select className={inputCls} value={cForm.status} onChange={(e) => setCForm({ ...cForm, status: e.target.value })}><option>Active</option><option>Inactive</option></select></div>
          <div><label className={labelCls}>Industry</label><input className={inputCls} value={cForm.industry} onChange={(e) => setCForm({ ...cForm, industry: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setClientModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">{editingClient ? 'Save Changes' : 'Save Client'}</button>
          </div>
        </form>
      </Modal>

      {/* ADD / EDIT LEAD (WITH RESCHEDULE DATE, TIME & ALERT) */}
      <Modal open={leadModal} onClose={() => setLeadModal(false)} title={editingLead ? `Edit Lead — ${editingLead.company}` : 'Add New Lead'}>
        <form onSubmit={handleSaveLead} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div><label className={labelCls}>Lead Name *</label><input required className={inputCls} value={lForm.name} onChange={(e) => setLForm({ ...lForm, name: e.target.value })} /></div>
          <div><label className={labelCls}>Company *</label><input required className={inputCls} value={lForm.company} onChange={(e) => setLForm({ ...lForm, company: e.target.value })} /></div>
          <div><label className={labelCls}>Email *</label><input type="email" required className={inputCls} value={lForm.email} onChange={(e) => setLForm({ ...lForm, email: e.target.value })} /></div>
          <div><label className={labelCls}>Phone *</label><input required className={inputCls} value={lForm.phone} onChange={(e) => setLForm({ ...lForm, phone: e.target.value })} /></div>
          <div><label className={labelCls}>Value (₹) *</label><input required type="number" placeholder="3000000" className={inputCls} value={lForm.value} onChange={(e) => setLForm({ ...lForm, value: e.target.value })} /></div>
          <div><label className={labelCls}>Assign To *</label><input required placeholder="Assignee name" className={inputCls} value={lForm.assignedTo || ''} onChange={(e) => setLForm({ ...lForm, assignedTo: e.target.value })} /></div>
          <div>
            <label className={labelCls}>Pipeline Stage</label>
            <select className={inputCls} value={lForm.stage} onChange={(e) => setLForm({ ...lForm, stage: e.target.value })}>
              {KANBAN_STAGES.map((st) => <option key={st.key} value={st.key}>{st.label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Source *</label>
            <select className={inputCls} value={lForm.source} onChange={(e) => setLForm({ ...lForm, source: e.target.value })}>
              <option>Website</option><option>Referral</option><option>Cold Call</option><option>Social Media</option><option>Email Campaign</option><option>Trade Show</option>
            </select>
          </div>

          {/* Reschedule / Follow-up Date, Time & Alert */}
          <div className="sm:col-span-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 space-y-2.5">
            <p className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Reschedule / Follow-up Schedule</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label className={labelCls}>Follow-up Date</label><input type="date" className={inputCls} value={lForm.followUpDate} onChange={(e) => setLForm({ ...lForm, followUpDate: e.target.value })} /></div>
              <div><label className={labelCls}>Follow-up Time</label><input type="time" className={inputCls} value={lForm.followUpTime} onChange={(e) => setLForm({ ...lForm, followUpTime: e.target.value })} /></div>
            </div>
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input type="checkbox" checked={lForm.alertEnabled} onChange={(e) => setLForm({ ...lForm, alertEnabled: e.target.checked })} className="rounded text-amber-600" />
              <Bell className="w-3.5 h-3.5 text-amber-600" />
              <span>Enable Follow-up Alert Reminder</span>
            </label>
          </div>

          <div className="sm:col-span-2"><label className={labelCls}>Notes</label><textarea rows={2} className={inputCls} value={lForm.notes} onChange={(e) => setLForm({ ...lForm, notes: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setLeadModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">{editingLead ? 'Save Changes' : 'Save Lead'}</button>
          </div>
        </form>
      </Modal>

      {/* ADD / EDIT COMMUNICATION MODAL */}
      <Modal open={commModal} onClose={() => setCommModal(false)} title={editingComm ? 'Edit Communication' : 'Log Communication'}>
        <form onSubmit={handleSaveComm} className="space-y-3 text-xs">
          <div>
            <label className={labelCls}>Client</label>
            <select className={inputCls} value={mForm.clientName} onChange={(e) => setMForm({ ...mForm, clientName: e.target.value })}>
              {data.crmClients.map((c) => <option key={c.id}>{c.company}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Type *</label><select className={inputCls} value={mForm.type} onChange={(e) => setMForm({ ...mForm, type: e.target.value })}><option value="call">call</option><option value="email">email</option><option value="meeting">meeting</option><option value="demo">demo</option></select></div>
            <div><label className={labelCls}>Date *</label><input required type="date" className={inputCls} value={mForm.date} onChange={(e) => setMForm({ ...mForm, date: e.target.value })} /></div>
          </div>
          <div><label className={labelCls}>Subject *</label><input required className={inputCls} value={mForm.subject} onChange={(e) => setMForm({ ...mForm, subject: e.target.value })} /></div>
          <div><label className={labelCls}>Notes *</label><textarea required rows={3} className={inputCls} value={mForm.notes} onChange={(e) => setMForm({ ...mForm, notes: e.target.value })} /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input type="checkbox" checked={Boolean(mForm.followUpRequired)} onChange={(e) => setMForm({ ...mForm, followUpRequired: e.target.checked })} />
              <span>Follow-up Required</span>
            </label>
            {mForm.followUpRequired && (
              <div><label className={labelCls}>Follow-up Date</label><input type="date" className={inputCls} value={mForm.followUpDate || ''} onChange={(e) => setMForm({ ...mForm, followUpDate: e.target.value })} /></div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCommModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">{editingComm ? 'Save Changes' : 'Log Comm'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(viewClient)} onClose={() => setViewClient(null)} title="View Client">
        {viewClient && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <p><strong>Name:</strong> {viewClient.name}</p>
            <p><strong>Company:</strong> {viewClient.company}</p>
            <p><strong>Email:</strong> {viewClient.email}</p>
            <p><strong>Phone:</strong> {viewClient.phone}</p>
            <p><strong>City:</strong> {viewClient.city}</p>
            <p><strong>Expected Value:</strong> {formatINR(viewClient.expectedValue)}</p>
            <p className="col-span-2"><strong>Address:</strong> {viewClient.address}</p>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
