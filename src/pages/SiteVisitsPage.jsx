import React, { useState } from 'react';
import { Download, Camera, CheckCircle2, MapPin, Eye, Plus, Upload } from 'lucide-react';
import Layout from '../components/Layout';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp, exportCSV } from '../context/AppContext';

export default function SiteVisitsPage({ managerMode = false }) {
  const { user, data, apiCall, toast } = useApp();
  const [siteFilter, setSiteFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitModal, setVisitModal] = useState(null); // site object
  const [visitStep, setVisitStep] = useState(1);
  const [visitNotes, setVisitNotes] = useState('');
  const [visitQueries, setVisitQueries] = useState(0);
  const [visitPhotos, setVisitPhotos] = useState([]);
  const [addVisitOpen, setAddVisitOpen] = useState(false);
  const [adminVisitForm, setAdminVisitForm] = useState({
    siteName: '',
    managerName: '',
    visitDate: new Date().toISOString().split('T')[0],
    workQueriesCount: 0,
    notes: '',
    status: 'Approved',
    photoUrl: '',
  });

  if (managerMode) {
    const mySites = data.sites.filter((s) => (user.assignedSites || []).includes(s.name));
    const myVisits = data.siteVisits.filter((v) => v.managerEmail === user.email);
    const visitedNames = new Set(myVisits.map((v) => v.siteName));

    const handleSubmitVisit = async () => {
      await apiCall('/api/site-visits', 'POST', {
        siteName: visitModal.name,
        managerName: user.name,
        managerEmail: user.email,
        visitDate: new Date().toISOString().split('T')[0],
        status: 'Pending',
        notes: visitNotes || 'Routine site inspection completed.',
        workQueriesCount: Number(visitQueries),
        photosCount: visitPhotos.length || 1,
        photos: visitPhotos,
      });
      setVisitModal(null);
      setVisitStep(1);
      setVisitNotes('');
      setVisitPhotos([]);
      toast('Site Visit Report submitted!');
    };

    return (
      <Layout title="My Assigned Sites" subtitle="Conduct 3-Step Site Visit Reports">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <KpiCard title="Assigned Sites" value={mySites.length} color="blue" />
          <KpiCard title="Visited Sites" value={visitedNames.size} color="green" />
          <KpiCard title="Total Visits" value={myVisits.length} color="purple" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mySites.map((s) => {
            const count = myVisits.filter((v) => v.siteName === s.name).length;
            return (
              <div key={s.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-sm">{s.name}</h3>
                    <p className="text-xs text-slate-500">{s.location}</p>
                  </div>
                  <StatusBadge status={count > 0 ? 'Approved' : 'Pending'} />
                </div>
                <p className="text-xs text-slate-500">Visits Logged: <strong>{count}</strong></p>
                <button
                  onClick={() => { setVisitModal(s); setVisitStep(1); }}
                  className="w-full py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                >
                  Start Visit
                </button>
              </div>
            );
          })}
        </div>

        <Modal open={Boolean(visitModal)} onClose={() => setVisitModal(null)} title={`Site Visit Report — ${visitModal?.name}`} subtitle={`Step ${visitStep} of 3`}>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
              {['1. Photos', '2. Work Queries', '3. Review & Submit'].map((lbl, idx) => (
                <div key={lbl} className={`p-2 rounded-lg text-center ${visitStep === idx + 1 ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
                  {lbl}
                </div>
              ))}
            </div>
            {visitStep === 1 && (
              <div className="p-6 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl text-center space-y-3">
                <Camera className="w-8 h-8 mx-auto text-blue-500" />
                <p className="text-xs text-slate-500">Capture or attach site inspection photos (Camera / Gallery)</p>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer hover:bg-blue-700">
                  <Upload className="w-3.5 h-3.5" /> Attach Site Photo ({visitPhotos.length})
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = async () => {
                        try {
                          const res = await apiCall('/api/upload-image', 'POST', { dataUrl: String(reader.result || ''), folder: 'general', fileName: `visit-${Date.now()}` });
                          setVisitPhotos((prev) => [...prev, res.url]);
                        } catch {
                          setVisitPhotos((prev) => [...prev, String(reader.result || '')]);
                        }
                        toast('Photo attached!');
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
            )}
            {visitStep === 2 && (
              <div className="space-y-3">
                <label className="block text-xs font-semibold">Work Queries Observed</label>
                <input type="number" min={0} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" value={visitQueries} onChange={(e) => setVisitQueries(e.target.value)} />
                <label className="block text-xs font-semibold">Inspection Notes</label>
                <textarea rows={3} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" value={visitNotes} onChange={(e) => setVisitNotes(e.target.value)} placeholder="Staff grooming, attendance, client feedback..." />
              </div>
            )}
            {visitStep === 3 && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs space-y-1.5">
                <p><strong>Site:</strong> {visitModal?.name}</p>
                <p><strong>Manager:</strong> {user.name}</p>
                <p><strong>Work Queries:</strong> {visitQueries}</p>
                <p><strong>Notes:</strong> {visitNotes || 'Routine site inspection completed.'}</p>
              </div>
            )}
            <div className="flex justify-between">
              <button disabled={visitStep === 1} onClick={() => setVisitStep((s) => s - 1)} className="px-4 py-2 rounded-xl border text-xs font-semibold disabled:opacity-40">Previous</button>
              {visitStep < 3 ? (
                <button onClick={() => setVisitStep((s) => s + 1)} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">Next</button>
              ) : (
                <button onClick={handleSubmitVisit} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">Submit Visit Report</button>
              )}
            </div>
          </div>
        </Modal>
      </Layout>
    );
  }

  // Super Admin Site Visits Review
  const filtered = data.siteVisits.filter((v) => {
    if (siteFilter !== 'All' && v.siteName !== siteFilter) return false;
    if (statusFilter !== 'All' && v.status !== statusFilter) return false;
    return true;
  });

  return (
    <Layout title="Site Visits Review" subtitle="Review & Export Manager Site Visits">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiCard title="Total Visits" value={data.siteVisits.length} color="blue" />
        <KpiCard title="Approved" value={data.siteVisits.filter((v) => v.status === 'Approved').length} color="green" />
        <KpiCard title="Pending" value={data.siteVisits.filter((v) => v.status === 'Pending').length} color="amber" />
        <KpiCard title="Active Managers" value={data.users.filter((u) => u.role === 'manager').length} color="purple" />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 mb-4 flex flex-wrap justify-between gap-3">
        <div className="flex gap-2">
          <select className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)}>
            <option>All</option>
            {data.sites.map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
          <select className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option>All</option><option>Approved</option><option>Pending</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setAdminVisitForm((prev) => ({
                ...prev,
                siteName: prev.siteName || data.sites[0]?.name || '',
                managerName: prev.managerName || user.name,
              }));
              setAddVisitOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
          >
            <Plus className="w-3.5 h-3.5" /> Add Site Visit
          </button>
          <button onClick={() => exportCSV('site_visits.csv', filtered)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
            No site visits logged yet. Click &ldquo;+ Add Site Visit&rdquo; to record an inspection.
          </div>
        ) : filtered.map((v) => (
          <div key={v.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex flex-wrap justify-between items-center gap-3 text-xs">
            <div>
              <p className="font-bold text-sm">{v.siteName} <span className="text-slate-400">({v.visitDate})</span></p>
              <p className="text-slate-500">Manager: {v.managerName} • Photos: {v.photosCount || 0} • Queries: {v.workQueriesCount || 0}</p>
              <p className="mt-1">{v.notes}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={v.status} />
              {v.status === 'Pending' && (
                <button onClick={() => apiCall(`/api/site-visits/${v.id}`, 'PUT', { status: 'Approved' })} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold">
                  Approve
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={addVisitOpen} onClose={() => setAddVisitOpen(false)} title="Add Site Visit Report">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiCall('/api/site-visits', 'POST', {
              ...adminVisitForm,
              managerEmail: user.email,
              workQueriesCount: Number(adminVisitForm.workQueriesCount || 0),
              photosCount: adminVisitForm.photoUrl ? 1 : 0,
              photos: adminVisitForm.photoUrl ? [adminVisitForm.photoUrl] : [],
            });
            setAddVisitOpen(false);
            toast('Site visit recorded!');
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-semibold mb-1">Select Site *</label>
            <select
              required
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              value={adminVisitForm.siteName}
              onChange={(e) => setAdminVisitForm({ ...adminVisitForm, siteName: e.target.value })}
            >
              <option value="">Choose Site *</option>
              {data.sites.map((s) => <option key={s.id} value={s.name}>{s.name} ({s.location})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold mb-1">Visited By (Manager / Admin) *</label>
              <input
                required
                placeholder="e.g., Kunal Shendage"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                value={adminVisitForm.managerName}
                onChange={(e) => setAdminVisitForm({ ...adminVisitForm, managerName: e.target.value })}
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Visit Date *</label>
              <input
                required
                type="date"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                value={adminVisitForm.visitDate}
                onChange={(e) => setAdminVisitForm({ ...adminVisitForm, visitDate: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold mb-1">Work Queries Observed</label>
              <input
                type="number"
                min={0}
                placeholder="e.g., 0"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                value={adminVisitForm.workQueriesCount}
                onChange={(e) => setAdminVisitForm({ ...adminVisitForm, workQueriesCount: e.target.value })}
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Status</label>
              <select
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                value={adminVisitForm.status}
                onChange={(e) => setAdminVisitForm({ ...adminVisitForm, status: e.target.value })}
              >
                <option>Approved</option>
                <option>Pending</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Inspection Notes *</label>
            <textarea
              required
              rows={3}
              placeholder="Enter attendance check, uniform grooming, client feedback, or issues..."
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              value={adminVisitForm.notes}
              onChange={(e) => setAdminVisitForm({ ...adminVisitForm, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddVisitOpen(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Save Site Visit</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
