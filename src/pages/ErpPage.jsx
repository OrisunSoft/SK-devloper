import React, { useState } from 'react';
import { Plus, Search, Trash2, Eye } from 'lucide-react';
import Layout from '../components/Layout';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp, formatINR } from '../context/AppContext';

export default function ErpPage() {
  const { user, data, apiCall, toast } = useApp();
  const isSupervisor = user.role === 'supervisor';
  const mySite = user.assignedSites?.[0] || 'PERNE';

  const [tab, setTab] = useState(isSupervisor ? 'Inv' : 'Sites');
  const [search, setSearch] = useState('');
  const [itemModal, setItemModal] = useState(false);
  const [machineModal, setMachineModal] = useState(false);
  const [updateModal, setUpdateModal] = useState(false);
  const [viewMachine, setViewMachine] = useState(null);

  const [itemForm, setItemForm] = useState({
    name: '', sku: '', department: 'Housekeeping', category: 'Chemicals',
    siteName: isSupervisor ? mySite : 'PERNE', assignedManager: 'Demo Manager',
    quantity: 10, reorderLevel: 5, price: 0, costPrice: 0, supplier: '', description: '',
  });
  const [machForm, setMachForm] = useState({
    name: '', cost: '', purchaseDate: new Date().toISOString().split('T')[0], quantity: 1,
    status: 'Operational', siteName: isSupervisor ? mySite : 'PERNE', manufacturer: '', model: '',
    serialNumber: '', department: 'Housekeeping', assignedTo: '', description: '',
  });
  const [updForm, setUpdForm] = useState({
    machineName: data.machines[0]?.name || '', model: data.machines[0]?.model || '',
    siteName: mySite, status: 'Operational', description: '',
  });

  const scopedInv = isSupervisor
    ? data.inventory.filter((i) => String(i.siteName || '').toLowerCase() === String(mySite).toLowerCase())
    : data.inventory;
  const scopedMach = isSupervisor
    ? data.machines.filter((m) => String(m.siteName || '').toLowerCase() === String(mySite).toLowerCase())
    : data.machines;
  const lowStock = scopedInv.filter((i) => Number(i.quantity) <= Number(i.reorderLevel)).length;
  const totalValue = scopedInv.reduce((s, i) => s + Number(i.quantity) * Number(i.price), 0);

  const handleAddItem = async (e) => {
    e.preventDefault();
    await apiCall('/api/inventory', 'POST', {
      ...itemForm,
      quantity: Number(itemForm.quantity),
      reorderLevel: Number(itemForm.reorderLevel),
      price: Number(itemForm.price),
      costPrice: Number(itemForm.costPrice),
    });
    setItemModal(false);
    toast('Inventory item added!');
  };

  const handleAddMachine = async (e) => {
    e.preventDefault();
    await apiCall('/api/machines', 'POST', { ...machForm, cost: Number(machForm.cost || 0), quantity: Number(machForm.quantity || 1) });
    setMachineModal(false);
    toast('Machine added!');
  };

  const handleAddUpdate = async (e) => {
    e.preventDefault();
    await apiCall('/api/machine-updates', 'POST', {
      ...updForm,
      updatedBy: user.name,
      date: new Date().toISOString().split('T')[0],
    });
    setUpdateModal(false);
    toast('Machine site update posted!');
  };

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm';

  return (
    <Layout title={isSupervisor ? `Inventory & Machines — ${mySite}` : 'Machine Inventory / ERP'} subtitle="Sites, Stock Levels & Equipment Tracking">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiCard title="Total Items" value={scopedInv.length} color="blue" />
        <KpiCard title="Low Stock" value={lowStock} color="red" />
        <KpiCard title="Total Value" value={formatINR(totalValue)} color="green" />
        <KpiCard title="Machines" value={scopedMach.length} color="purple" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex gap-2">
          {(isSupervisor ? ['Inv', 'Mach', 'Upd'] : ['Sites', 'Inventory', 'Machines']).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-xs font-semibold ${tab === t ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {(tab === 'Inventory' || tab === 'Inv') && (
            <button onClick={() => setItemModal(true)} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
              <Plus className="w-4 h-4" /> Add Item
            </button>
          )}
          {(tab === 'Machines' || tab === 'Mach') && (
            <button onClick={() => setMachineModal(true)} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
              <Plus className="w-4 h-4" /> Add Machine
            </button>
          )}
          {tab === 'Upd' && (
            <button onClick={() => setUpdateModal(true)} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
              <Plus className="w-4 h-4" /> Add Update
            </button>
          )}
        </div>
      </div>

      {tab === 'Sites' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.sites.map((s) => {
            const sInv = data.inventory.filter((i) => i.siteName === s.name);
            const sMach = data.machines.filter((m) => m.siteName === s.name);
            const sVal = sInv.reduce((a, b) => a + b.quantity * b.price, 0);
            return (
              <div key={s.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4">
                <h3 className="font-bold text-sm">{s.name}</h3>
                <p className="text-xs text-slate-500 mb-3">{s.location}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded bg-slate-50 dark:bg-slate-800">Items: <strong>{sInv.length}</strong></div>
                  <div className="p-2 rounded bg-slate-50 dark:bg-slate-800">Machines: <strong>{sMach.length}</strong></div>
                  <div className="p-2 rounded bg-slate-50 dark:bg-slate-800 col-span-2">Total Value: <strong>{formatINR(sVal)}</strong></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(tab === 'Inventory' || tab === 'Inv') && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2.5">SKU</th>
                <th className="px-3 py-2.5">Item Name</th>
                <th className="px-3 py-2.5">Department</th>
                <th className="px-3 py-2.5">Site</th>
                <th className="px-3 py-2.5">Qty</th>
                <th className="px-3 py-2.5">Price</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {scopedInv.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2.5 font-mono">{item.sku}</td>
                  <td className="px-3 py-2.5 font-bold">{item.name}</td>
                  <td className="px-3 py-2.5">{item.department}</td>
                  <td className="px-3 py-2.5">{item.siteName}</td>
                  <td className="px-3 py-2.5 font-bold">{item.quantity}</td>
                  <td className="px-3 py-2.5">{formatINR(item.price)}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={item.quantity <= item.reorderLevel ? 'Overdue' : 'Active'} /></td>
                  <td className="px-3 py-2.5">
                    <button onClick={() => apiCall(`/api/inventory/${item.id}`, 'DELETE')} className="text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(tab === 'Machines' || tab === 'Mach') && (
        <div className="space-y-3">
          <div className="relative max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search machines..." className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Machine</th>
                  <th className="px-3 py-2.5">Model</th>
                  <th className="px-3 py-2.5">Location</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Cost</th>
                  <th className="px-3 py-2.5">Purchase Date</th>
                  <th className="px-3 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {scopedMach.filter((m) => m.name.toLowerCase().includes(search.toLowerCase())).map((m) => (
                  <tr key={m.id}>
                    <td className="px-3 py-2.5 font-bold">{m.name}</td>
                    <td className="px-3 py-2.5">{m.model}</td>
                    <td className="px-3 py-2.5">{m.siteName}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={m.status} /></td>
                    <td className="px-3 py-2.5">{formatINR(m.cost)}</td>
                    <td className="px-3 py-2.5">{m.purchaseDate}</td>
                    <td className="px-3 py-2.5 flex gap-2">
                      <button onClick={() => setViewMachine(m)} className="text-blue-600"><Eye className="w-3.5 h-3.5" /></button>
                      <button onClick={() => apiCall(`/api/machines/${m.id}`, 'DELETE')} className="text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'Upd' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Machine Name</th>
                <th className="px-3 py-2.5">Model</th>
                <th className="px-3 py-2.5">Site</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Description</th>
                <th className="px-3 py-2.5">Updated By</th>
                <th className="px-3 py-2.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {data.machineUpdates.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-2.5 font-bold">{u.machineName}</td>
                  <td className="px-3 py-2.5">{u.model}</td>
                  <td className="px-3 py-2.5">{u.siteName}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={u.status} /></td>
                  <td className="px-3 py-2.5">{u.description}</td>
                  <td className="px-3 py-2.5">{u.updatedBy}</td>
                  <td className="px-3 py-2.5">{u.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      <Modal open={itemModal} onClose={() => setItemModal(false)} title="Add New Item" maxWidth="max-w-2xl">
        <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input required placeholder="Item Name *" className={inputCls} value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} />
          <input required placeholder="SKU *" className={inputCls} value={itemForm.sku} onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value })} />
          <input required placeholder="Department *" className={inputCls} value={itemForm.department} onChange={(e) => setItemForm({ ...itemForm, department: e.target.value })} />
          <input required placeholder="Category *" className={inputCls} value={itemForm.category} onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })} />
          <select className={inputCls} value={itemForm.siteName} onChange={(e) => setItemForm({ ...itemForm, siteName: e.target.value })}>
            {data.sites.map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
          <input placeholder="Assigned Manager" className={inputCls} value={itemForm.assignedManager} onChange={(e) => setItemForm({ ...itemForm, assignedManager: e.target.value })} />
          <input required type="number" placeholder="Quantity *" className={inputCls} value={itemForm.quantity} onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })} />
          <input required type="number" placeholder="Reorder Level *" className={inputCls} value={itemForm.reorderLevel} onChange={(e) => setItemForm({ ...itemForm, reorderLevel: e.target.value })} />
          <input required type="number" placeholder="Price (₹) *" className={inputCls} value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} />
          <input required type="number" placeholder="Cost Price (₹) *" className={inputCls} value={itemForm.costPrice} onChange={(e) => setItemForm({ ...itemForm, costPrice: e.target.value })} />
          <input required placeholder="Supplier *" className={inputCls} value={itemForm.supplier} onChange={(e) => setItemForm({ ...itemForm, supplier: e.target.value })} />
          <textarea rows={2} placeholder="Description" className={`${inputCls} sm:col-span-2`} value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setItemModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Add Item</button>
          </div>
        </form>
      </Modal>

      <Modal open={machineModal} onClose={() => setMachineModal(false)} title="Add Machine" maxWidth="max-w-2xl">
        <form onSubmit={handleAddMachine} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input required placeholder="Machine Name *" className={inputCls} value={machForm.name} onChange={(e) => setMachForm({ ...machForm, name: e.target.value })} />
          <input required type="number" placeholder="Cost (₹) *" className={inputCls} value={machForm.cost} onChange={(e) => setMachForm({ ...machForm, cost: e.target.value })} />
          <input required type="date" className={inputCls} value={machForm.purchaseDate} onChange={(e) => setMachForm({ ...machForm, purchaseDate: e.target.value })} />
          <input required type="number" placeholder="Quantity *" className={inputCls} value={machForm.quantity} onChange={(e) => setMachForm({ ...machForm, quantity: e.target.value })} />
          <select className={inputCls} value={machForm.status} onChange={(e) => setMachForm({ ...machForm, status: e.target.value })}>
            <option>Operational</option><option>Maintenance</option><option>Out of Service</option>
          </select>
          <select className={inputCls} value={machForm.siteName} onChange={(e) => setMachForm({ ...machForm, siteName: e.target.value })}>
            {data.sites.map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
          <input placeholder="Manufacturer" className={inputCls} value={machForm.manufacturer} onChange={(e) => setMachForm({ ...machForm, manufacturer: e.target.value })} />
          <input placeholder="Model" className={inputCls} value={machForm.model} onChange={(e) => setMachForm({ ...machForm, model: e.target.value })} />
          <input placeholder="Serial Number" className={inputCls} value={machForm.serialNumber} onChange={(e) => setMachForm({ ...machForm, serialNumber: e.target.value })} />
          <input placeholder="Department" className={inputCls} value={machForm.department} onChange={(e) => setMachForm({ ...machForm, department: e.target.value })} />
          <input placeholder="Assigned To" className={inputCls} value={machForm.assignedTo} onChange={(e) => setMachForm({ ...machForm, assignedTo: e.target.value })} />
          <textarea rows={2} placeholder="Description" className={`${inputCls} sm:col-span-2`} value={machForm.description} onChange={(e) => setMachForm({ ...machForm, description: e.target.value })} />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setMachineModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Add Machine</button>
          </div>
        </form>
      </Modal>

      <Modal open={updateModal} onClose={() => setUpdateModal(false)} title="Find Machine for Update">
        <form onSubmit={handleAddUpdate} className="space-y-3">
          <select className={inputCls} value={updForm.machineName} onChange={(e) => setUpdForm({ ...updForm, machineName: e.target.value })}>
            {scopedMach.map((m) => <option key={m.id}>{m.name}</option>)}
          </select>
          <select className={inputCls} value={updForm.status} onChange={(e) => setUpdForm({ ...updForm, status: e.target.value })}>
            <option>Operational</option><option>Maintenance</option>
          </select>
          <textarea required rows={3} placeholder="Update Description" className={inputCls} value={updForm.description} onChange={(e) => setUpdForm({ ...updForm, description: e.target.value })} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUpdateModal(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">Post Update</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(viewMachine)} onClose={() => setViewMachine(null)} title="Machine Details">
        {viewMachine && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <p><strong>Name:</strong> {viewMachine.name}</p>
            <p><strong>Model:</strong> {viewMachine.model}</p>
            <p><strong>Manufacturer:</strong> {viewMachine.manufacturer}</p>
            <p><strong>Serial:</strong> {viewMachine.serialNumber}</p>
            <p><strong>Site:</strong> {viewMachine.siteName}</p>
            <p><strong>Status:</strong> {viewMachine.status}</p>
            <p><strong>Cost:</strong> {formatINR(viewMachine.cost)}</p>
            <p><strong>Purchase Date:</strong> {viewMachine.purchaseDate}</p>
            <p className="col-span-2"><strong>Description:</strong> {viewMachine.description}</p>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
