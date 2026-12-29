import React, { useState } from 'react';
import { MapPin, Plus, Trash2, Upload } from 'lucide-react';
import { Modal } from './UI';
import EmployeeOnboardingWizard from './EmployeeOnboardingWizard';
import { useApp } from '../context/AppContext';

const ALL_SERVICES = [
  'Housekeeping', 'Security', 'Waste Management', 'Parking Management',
  'Consumables', 'Technician', 'Other',
];

const DEPLOYMENT_ROLES = [
  'Housekeeping', 'Security', 'Waste Management', 'Parking Management',
  'Consumables', 'Technician', 'Supervisor', 'Other',
];

export default function CreateNewModal({ open, onClose }) {
  const { user, data, apiCall, toast } = useApp();

  const roleTabs =
    user?.role === 'superadmin' || user?.role === 'admin'
      ? ['Employee', 'Client', 'Site', 'Admin', 'Manager', 'Supervisor']
      : user?.role === 'manager'
      ? ['Employee', 'Supervisor']
      : ['Employee'];

  const [tab, setTab] = useState(roleTabs[0]);

  const [clientForm, setClientForm] = useState({
    name: '', company: '', email: '', phone: '', city: '', expectedValue: '', industry: '', address: '', contactPerson: '',
  });

  const [siteForm, setSiteForm] = useState({
    name: '', location: '', clientName: '', areaSqft: '', contractValue: '', contractEndDate: '',
    lat: '18.5204', lng: '73.8567', radius: '200',
    services: ['Housekeeping'],
    shifts: [{ name: 'General Shift', start: '09:00', end: '18:00' }],
    deployment: {
      Housekeeping: 4, Security: 2, 'Waste Management': 1, 'Parking Management': 0,
      Consumables: 0, Technician: 1, Supervisor: 1, Other: 0,
    },
  });

  const [userForm, setUserForm] = useState({
    name: '', email: '', password: '', department: 'Operations', assignedSites: [],
    joinDate: new Date().toISOString().split('T')[0], phone: '', photo: '', status: 'Active',
  });

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white';
  const labelCls = 'block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1';

  const handleSaveClient = async (e) => {
    e.preventDefault();
    await apiCall('/api/crm/clients', 'POST', { ...clientForm, expectedValue: Number(clientForm.expectedValue || 0), status: 'Active' });
    setClientForm({ name: '', company: '', email: '', phone: '', city: '', expectedValue: '', industry: '', address: '', contactPerson: '' });
    toast('Client created!');
    onClose();
  };

  const handleSaveSite = async (e) => {
    e.preventDefault();
    await apiCall('/api/sites', 'POST', {
      ...siteForm,
      areaSqft: Number(siteForm.areaSqft || 0),
      contractValue: Number(siteForm.contractValue || 0),
      managerReq: 1,
      supervisorReq: Number(siteForm.deployment?.Supervisor || 1),
      status: 'Active',
    });
    toast('Site created!');
    onClose();
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    await apiCall('/api/users', 'POST', { ...userForm, role: tab.toLowerCase() });
    setUserForm({ name: '', email: '', password: '', department: 'Operations', assignedSites: [], joinDate: new Date().toISOString().split('T')[0], phone: '', photo: '', status: 'Active' });
    toast(`${tab} created!`);
    onClose();
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast('Geolocation not supported in this browser', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSiteForm((f) => ({
          ...f,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        toast('Location coordinates updated!');
      },
      () => toast('Could not fetch current location', 'error')
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Create New" subtitle="Create Employee, Client, Site, Admin, Manager or Supervisor" maxWidth="max-w-4xl">
      <div className="flex flex-wrap gap-2 mb-5 pb-3 border-b border-gray-200 dark:border-slate-800">
        {roleTabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              tab === t ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Employee' && <EmployeeOnboardingWizard onComplete={onClose} />}

      {tab === 'Client' && (
        <form onSubmit={handleSaveClient} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className={labelCls}>Name *</label><input required className={inputCls} value={clientForm.name} onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })} /></div>
          <div><label className={labelCls}>Company *</label><input required className={inputCls} value={clientForm.company} onChange={(e) => setClientForm({ ...clientForm, company: e.target.value })} /></div>
          <div><label className={labelCls}>Email</label><input type="email" className={inputCls} value={clientForm.email} onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })} /></div>
          <div><label className={labelCls}>Phone</label><input className={inputCls} value={clientForm.phone} onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })} /></div>
          <div><label className={labelCls}>City</label><input className={inputCls} value={clientForm.city} onChange={(e) => setClientForm({ ...clientForm, city: e.target.value })} /></div>
          <div><label className={labelCls}>Expected Value (₹)</label><input type="number" className={inputCls} value={clientForm.expectedValue} onChange={(e) => setClientForm({ ...clientForm, expectedValue: e.target.value })} /></div>
          <div><label className={labelCls}>Industry</label><input className={inputCls} value={clientForm.industry} onChange={(e) => setClientForm({ ...clientForm, industry: e.target.value })} /></div>
          <div><label className={labelCls}>Contact Person</label><input className={inputCls} value={clientForm.contactPerson} onChange={(e) => setClientForm({ ...clientForm, contactPerson: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className={labelCls}>Address</label><textarea rows={2} className={inputCls} value={clientForm.address} onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">Save Client</button>
          </div>
        </form>
      )}

      {tab === 'Site' && (
        <form onSubmit={handleSaveSite} className="space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div><label className={labelCls}>Site Name *</label><input required className={inputCls} value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} /></div>
            <div><label className={labelCls}>Location *</label><input required className={inputCls} value={siteForm.location} onChange={(e) => setSiteForm({ ...siteForm, location: e.target.value })} /></div>
            <div>
              <label className={labelCls}>Client</label>
              <select className={inputCls} value={siteForm.clientName} onChange={(e) => setSiteForm({ ...siteForm, clientName: e.target.value })}>
                <option value="">Select Client</option>
                {data.crmClients.map((c) => <option key={c.id} value={c.company}>{c.company}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>Area (sqft)</label><input type="number" className={inputCls} value={siteForm.areaSqft} onChange={(e) => setSiteForm({ ...siteForm, areaSqft: e.target.value })} /></div>
            <div><label className={labelCls}>Contract Value (₹)</label><input type="number" className={inputCls} value={siteForm.contractValue} onChange={(e) => setSiteForm({ ...siteForm, contractValue: e.target.value })} /></div>
            <div><label className={labelCls}>Contract End Date</label><input type="date" className={inputCls} value={siteForm.contractEndDate} onChange={(e) => setSiteForm({ ...siteForm, contractEndDate: e.target.value })} /></div>
          </div>

          {/* Geofence */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">Geofence Coordinates</span>
              <button type="button" onClick={useCurrentLocation} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 font-semibold">
                <MapPin className="w-3.5 h-3.5" /> Use current location
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div><label className={labelCls}>Latitude</label><input className={inputCls} value={siteForm.lat} onChange={(e) => setSiteForm({ ...siteForm, lat: e.target.value })} /></div>
              <div><label className={labelCls}>Longitude</label><input className={inputCls} value={siteForm.lng} onChange={(e) => setSiteForm({ ...siteForm, lng: e.target.value })} /></div>
              <div><label className={labelCls}>Radius (m)</label><input type="number" className={inputCls} value={siteForm.radius} onChange={(e) => setSiteForm({ ...siteForm, radius: e.target.value })} /></div>
            </div>
          </div>

          {/* Services */}
          <div>
            <label className={labelCls}>Services</label>
            <div className="flex flex-wrap gap-2">
              {ALL_SERVICES.map((srv) => (
                <label key={srv} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteForm.services.includes(srv)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...siteForm.services, srv]
                        : siteForm.services.filter((x) => x !== srv);
                      setSiteForm({ ...siteForm, services: next });
                    }}
                  />
                  <span>{srv}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Shift Timings */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className={labelCls}>Shift Timings</label>
              <button
                type="button"
                onClick={() => setSiteForm({ ...siteForm, shifts: [...siteForm.shifts, { name: 'Night Shift', start: '22:00', end: '06:00' }] })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Shift
              </button>
            </div>
            {siteForm.shifts.map((sh, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input placeholder="Shift Name" className={`${inputCls} col-span-5`} value={sh.name} onChange={(e) => { const next = [...siteForm.shifts]; next[idx].name = e.target.value; setSiteForm({ ...siteForm, shifts: next }); }} />
                <input type="time" className={`${inputCls} col-span-3`} value={sh.start} onChange={(e) => { const next = [...siteForm.shifts]; next[idx].start = e.target.value; setSiteForm({ ...siteForm, shifts: next }); }} />
                <input type="time" className={`${inputCls} col-span-3`} value={sh.end} onChange={(e) => { const next = [...siteForm.shifts]; next[idx].end = e.target.value; setSiteForm({ ...siteForm, shifts: next }); }} />
                <button type="button" onClick={() => setSiteForm({ ...siteForm, shifts: siteForm.shifts.filter((_, i) => i !== idx) })} className="col-span-1 text-red-500 flex justify-center"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>

          {/* Staff Deployment (8 roles) */}
          <div>
            <label className={labelCls}>Staff Deployment</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DEPLOYMENT_ROLES.map((r) => (
                <div key={r} className="p-2 rounded-lg border border-gray-200 dark:border-slate-700">
                  <p className="text-[11px] font-semibold mb-1 truncate">{r}</p>
                  <input
                    type="number"
                    min={0}
                    className={inputCls}
                    value={siteForm.deployment[r] ?? 0}
                    onChange={(e) => setSiteForm({ ...siteForm, deployment: { ...siteForm.deployment, [r]: Number(e.target.value) } })}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-200 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 font-semibold">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold">Create Site</button>
          </div>
        </form>
      )}

      {(tab === 'Admin' || tab === 'Manager' || tab === 'Supervisor') && (
        <form onSubmit={handleSaveUser} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div><label className={labelCls}>Full Name *</label><input required className={inputCls} value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} /></div>
          <div><label className={labelCls}>Email *</label><input type="email" required className={inputCls} value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} /></div>
          <div><label className={labelCls}>Password *</label><input type="password" required className={inputCls} value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} /></div>
          <div><label className={labelCls}>Department</label><input className={inputCls} value={userForm.department} onChange={(e) => setUserForm({ ...userForm, department: e.target.value })} /></div>
          <div><label className={labelCls}>Phone</label><input className={inputCls} value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} /></div>
          <div><label className={labelCls}>Join Date</label><input type="date" className={inputCls} value={userForm.joinDate} onChange={(e) => setUserForm({ ...userForm, joinDate: e.target.value })} /></div>
          <div>
            <label className={labelCls}>Status</label>
            <select className={inputCls} value={userForm.status} onChange={(e) => setUserForm({ ...userForm, status: e.target.value })}>
              <option>Active</option><option>Inactive</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Profile Photo</label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 cursor-pointer">
              <Upload className="w-4 h-4 text-blue-600" />
              <span>{userForm.photo ? 'Photo selected' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setUserForm({ ...userForm, photo: reader.result });
                  reader.readAsDataURL(file);
                }}
              />
            </label>
          </div>
          {(tab === 'Manager' || tab === 'Supervisor') && (
            <div className="sm:col-span-2">
              <label className={labelCls}>Assigned Sites</label>
              <div className="flex flex-wrap gap-2">
                {data.sites.map((s) => (
                  <label key={s.id} className="inline-flex items-center gap-1.5 text-xs bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={userForm.assignedSites.includes(s.name)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...userForm.assignedSites, s.name]
                          : userForm.assignedSites.filter((x) => x !== s.name);
                        setUserForm({ ...userForm, assignedSites: next });
                      }}
                    />
                    <span>{s.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 font-semibold">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold">Create {tab}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
