import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Plus, Upload, Download, Printer, IndianRupee, Building2, UserPlus, CheckCircle2, Clock, CreditCard,
} from 'lucide-react';
import Layout from '../components/Layout';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp, formatINR } from '../context/AppContext';

export default function InvoiceSettlementPage() {
  const { data, apiCall, toast } = useApp();
  const [search, setSearch] = useState('');
  const [partyFilter, setPartyFilter] = useState('All');
  const [clientModal, setClientModal] = useState(false);
  const [invModal, setInvModal] = useState(false);
  const [payModalInv, setPayModalInv] = useState(null);
  const [pdfInv, setPdfInv] = useState(null);

  const [extForm, setExtForm] = useState({ name: '', company: '', phone: '', email: '', gstin: '', address: '' });
  const [invForm, setInvForm] = useState({
    partyType: 'site', // 'site' | 'external'
    siteName: data.sites[0]?.name || '',
    clientName: '',
    invoiceNo: `SK-SET-${Math.floor(1000 + Math.random() * 9000)}`,
    servicePeriod: 'December 2026',
    totalAmount: '',
    advancePaid: '0',
    dueDate: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [payForm, setPayForm] = useState({
    amount: '',
    paymentType: 'Part Payment',
    paymentMode: 'Bank Transfer',
    reference: '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5),
    notes: '',
  });

  const invoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data.invoices || []).filter((inv) => {
      if (partyFilter === 'Site' && inv.isExternal) return false;
      if (partyFilter === 'External' && !inv.isExternal) return false;
      if (!q) return true;
      return (
        String(inv.invoiceNo || '').toLowerCase().includes(q) ||
        String(inv.clientName || '').toLowerCase().includes(q) ||
        String(inv.siteName || '').toLowerCase().includes(q)
      );
    });
  }, [data.invoices, search, partyFilter]);

  const totalBilled = (data.invoices || []).reduce((s, i) => s + Number(i.totalAmount || i.netTaxableValue || 0), 0);
  const totalPaid = (data.invoices || []).reduce((s, i) => s + Number(i.paidAmount || (i.status === 'Paid' ? i.totalAmount : 0) || 0), 0);
  const totalDue = Math.max(0, totalBilled - totalPaid);

  const handleAddExternalClient = async (e) => {
    e.preventDefault();
    await apiCall('/api/external-clients', 'POST', extForm);
    setClientModal(false);
    setExtForm({ name: '', company: '', phone: '', email: '', gstin: '', address: '' });
    toast('External client added!');
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    const total = Number(invForm.totalAmount || 0);
    const adv = Number(invForm.advancePaid || 0);
    if (adv > total) {
      toast('Advance paid cannot exceed the Total Invoice Amount', 'error');
      return;
    }
    const siteObj = data.sites.find((s) => s.name === invForm.siteName);
    const partyName = invForm.partyType === 'external'
      ? invForm.clientName
      : (invForm.clientName || siteObj?.clientName || invForm.siteName);

    await apiCall('/api/invoices', 'POST', {
      invoiceNo: invForm.invoiceNo,
      invoiceType: 'Tax',
      siteName: invForm.partyType === 'external' ? 'External' : invForm.siteName,
      clientName: partyName,
      isExternal: invForm.partyType === 'external',
      servicePeriod: invForm.servicePeriod,
      netTaxableValue: total,
      totalAmount: total,
      paidAmount: adv,
      balanceDue: Math.max(0, total - adv),
      status: adv >= total && total > 0 ? 'Paid' : adv > 0 ? 'Partial' : 'Pending',
      dueDate: invForm.dueDate,
      notes: invForm.notes,
      payments: adv > 0 ? [{ id: `pay-adv-${Date.now()}`, amount: adv, paymentType: 'Advance', paymentMode: 'Bank Transfer', date: new Date().toISOString().split('T')[0] }] : [],
    });
    setInvModal(false);
    toast('Invoice created!');
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payModalInv) return;
    const total = Number(payModalInv.totalAmount || payModalInv.netTaxableValue || 0);
    const paid = Number(payModalInv.paidAmount || 0);
    const remaining = Math.max(0, total - paid);
    const amt = Number(payForm.amount || 0);
    if (amt <= 0) {
      toast('Payment amount must be greater than 0', 'error');
      return;
    }
    if (amt > remaining) {
      toast(`Cannot receive more than remaining balance due (${formatINR(remaining)})`, 'error');
      return;
    }
    await apiCall(`/api/invoices/${payModalInv.id}/payments`, 'POST', payForm);
    setPayModalInv(null);
    setPayForm({
      amount: '',
      paymentType: 'Part Payment',
      paymentMode: 'Bank Transfer',
      reference: '',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().slice(0, 5),
      notes: '',
    });
    toast('Payment / Settlement recorded!');
  };

  const handleImportExcel = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet);
        if (!rows.length) { toast('Excel sheet is empty', 'error'); return; }
        await apiCall('/api/invoices/import', 'POST', { rows });
        toast(`Imported ${rows.length} invoice row(s) from Excel!`);
      } catch (err) {
        toast(`Excel import failed: ${err.message}`, 'error');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleExportExcel = () => {
    const rows = invoices.map((i) => ({
      InvoiceNo: i.invoiceNo,
      PartyName: i.clientName || i.siteName,
      Site: i.siteName,
      Type: i.isExternal ? 'External Client' : 'Site Invoice',
      Period: i.servicePeriod || '',
      TotalAmount: Number(i.totalAmount || i.netTaxableValue || 0),
      PaidAmount: Number(i.paidAmount || 0),
      BalanceDue: Number(i.balanceDue ?? Math.max(0, Number(i.totalAmount || 0) - Number(i.paidAmount || 0))),
      Status: i.status,
      DueDate: i.dueDate || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Invoices_Settlement');
    XLSX.writeFile(wb, 'SK_Invoices_Settlement.xlsx');
    toast('Excel exported!');
  };

  const printInvoicePdf = (inv) => {
    const win = window.open('', '_blank', 'width=900,height=750');
    if (!win) { window.print(); return; }
    const total = Number(inv.totalAmount || inv.netTaxableValue || 0);
    const paid = Number(inv.paidAmount || (inv.status === 'Paid' ? total : 0) || 0);
    const due = Math.max(0, total - paid);
    const paymentsRows = (inv.payments || []).map((p) => `<tr><td>${p.date}</td><td>${p.paymentType}</td><td>${p.paymentMode}</td><td>${p.reference || '—'}</td><td style="text-align:right">₹${Number(p.amount).toLocaleString('en-IN')}</td></tr>`).join('');
    win.document.write(`<!doctype html><html><head><title>Invoice ${inv.invoiceNo}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#0f172a;font-size:12px}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}.hdr{display:flex;justify-content:space-between;border-bottom:3px solid #1d4ed8;padding-bottom:12px}</style></head><body><div class="hdr"><div><h2 style="margin:0;color:#1e3a8a">S.K. ENTERPRISES</h2><p style="margin:4px 0 0">Invoice &amp; Settlement Statement</p></div><div style="text-align:right"><strong>Invoice #: ${inv.invoiceNo}</strong><br/>Status: ${inv.status}<br/>Due Date: ${inv.dueDate || '—'}</div></div><div style="margin-top:14px"><strong>Party Name:</strong> ${inv.clientName || inv.siteName}<br/><strong>Site:</strong> ${inv.siteName} • <strong>Period:</strong> ${inv.servicePeriod || '—'}</div><table><thead><tr><th>Total Billed</th><th>Paid / Advance</th><th>Balance Due</th></tr></thead><tbody><tr><td>₹${total.toLocaleString('en-IN')}</td><td>₹${paid.toLocaleString('en-IN')}</td><td><strong>₹${due.toLocaleString('en-IN')}</strong></td></tr></tbody></table>${paymentsRows ? `<h4>Payment History</h4><table><thead><tr><th>Date</th><th>Type</th><th>Mode</th><th>Reference</th><th style="text-align:right">Amount</th></tr></thead><tbody>${paymentsRows}</tbody></table>` : ''}<script>setTimeout(()=>window.print(),300)</script></body></html>`);
    win.document.close();
  };

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs';

  return (
    <Layout title="Invoice & Settlement" subtitle="Site Invoices, External Clients, Part Payments, Advances & Excel/PDF">
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard title="Total Billed" value={formatINR(totalBilled)} icon={IndianRupee} color="blue" />
          <KpiCard title="Total Settled / Paid" value={formatINR(totalPaid)} icon={CheckCircle2} color="emerald" />
          <KpiCard title="Balance Receivable" value={formatINR(totalDue)} icon={Clock} color="amber" />
          <KpiCard title="External Clients" value={(data.externalClients || []).length} icon={Building2} color="purple" />
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice #, party name, site..."
              className="px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs w-64"
            />
            <select value={partyFilter} onChange={(e) => setPartyFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold">
              <option value="All">All Parties</option>
              <option value="Site">Existing Sites</option>
              <option value="External">External Clients</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
              <Upload className="w-3.5 h-3.5" /> Import Excel
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleImportExcel} className="hidden" />
            </label>
            <button type="button" onClick={handleExportExcel} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-700 text-xs font-semibold">
              <Download className="w-3.5 h-3.5" /> Export Excel
            </button>
            <button type="button" onClick={() => setClientModal(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-300 bg-blue-50 text-blue-700 text-xs font-semibold">
              <UserPlus className="w-3.5 h-3.5" /> External Client
            </button>
            <button type="button" onClick={() => setInvModal(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
              <Plus className="w-4 h-4" /> Create Invoice
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2.5">Invoice #</th>
                <th className="px-3 py-2.5">Party Name</th>
                <th className="px-3 py-2.5">Site / Type</th>
                <th className="px-3 py-2.5">Total Amount</th>
                <th className="px-3 py-2.5">Paid / Advance</th>
                <th className="px-3 py-2.5">Balance Due</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {invoices.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-slate-400">No invoices yet. Create an invoice or import an Excel sheet.</td></tr>
              ) : invoices.map((inv) => {
                const total = Number(inv.totalAmount || inv.netTaxableValue || 0);
                const paid = Number(inv.paidAmount || (inv.status === 'Paid' ? total : 0) || 0);
                const due = Math.max(0, total - paid);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 font-bold">{inv.invoiceNo}</td>
                    <td className="px-3 py-2.5 font-semibold">{inv.clientName || inv.siteName}</td>
                    <td className="px-3 py-2.5">{inv.siteName} <span className="text-[10px] text-slate-400">{inv.isExternal ? '(External)' : ''}</span></td>
                    <td className="px-3 py-2.5 font-semibold">{formatINR(total)}</td>
                    <td className="px-3 py-2.5 text-emerald-600 font-semibold">{formatINR(paid)}</td>
                    <td className="px-3 py-2.5 text-amber-600 font-bold">{formatINR(due)}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={inv.status} /></td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" onClick={() => setPayModalInv(inv)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold">
                          <CreditCard className="w-3 h-3" /> Pay / Settle
                        </button>
                        <button type="button" onClick={() => setPdfInv(inv)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold">
                          <Printer className="w-3 h-3" /> PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add External Client Modal */}
      <Modal open={clientModal} onClose={() => setClientModal(false)} title="Add External Client">
        <form onSubmit={handleAddExternalClient} className="space-y-3 text-xs">
          <input required placeholder="Party / Company Name *" className={inputCls} value={extForm.company} onChange={(e) => setExtForm({ ...extForm, company: e.target.value })} />
          <div className="grid grid-cols-2 gap-2.5">
            <input required placeholder="Contact Person *" className={inputCls} value={extForm.name} onChange={(e) => setExtForm({ ...extForm, name: e.target.value })} />
            <input required placeholder="Phone *" className={inputCls} value={extForm.phone} onChange={(e) => setExtForm({ ...extForm, phone: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input type="email" placeholder="Email" className={inputCls} value={extForm.email} onChange={(e) => setExtForm({ ...extForm, email: e.target.value })} />
            <input placeholder="GSTIN" className={inputCls} value={extForm.gstin} onChange={(e) => setExtForm({ ...extForm, gstin: e.target.value })} />
          </div>
          <textarea rows={2} placeholder="Billing Address" className={inputCls} value={extForm.address} onChange={(e) => setExtForm({ ...extForm, address: e.target.value })} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setClientModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Save External Client</button>
          </div>
        </form>
      </Modal>

      {/* Create Invoice Modal */}
      <Modal open={invModal} onClose={() => setInvModal(false)} title="Create Site / External Invoice">
        <form onSubmit={handleCreateInvoice} className="space-y-3 text-xs">
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-[11px]">
            <strong>Instructions:</strong> Choose <em>Existing Site</em> (auto-fills client) or <em>External Client</em> (add one first via &ldquo;External Client&rdquo;), enter the Invoice Number, Total Billed Amount, any Advance already received, and Due Date.
          </div>
          <div className="flex gap-2">
            {[['site', 'Existing Site'], ['external', 'External Client']].map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setInvForm({ ...invForm, partyType: k })} className={`flex-1 py-2 rounded-xl font-semibold ${invForm.partyType === k ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
                {lbl}
              </button>
            ))}
          </div>
          {invForm.partyType === 'site' ? (
            <div>
              <label className="block font-semibold mb-1">Select Existing Site *</label>
              <select className={inputCls} value={invForm.siteName} onChange={(e) => setInvForm({ ...invForm, siteName: e.target.value })}>
                {data.sites.map((s) => <option key={s.id} value={s.name}>{s.name} ({s.clientName})</option>)}
              </select>
            </div>
          ) : (
            <div>
              <label className="block font-semibold mb-1">Select External Client *</label>
              <select required className={inputCls} value={invForm.clientName} onChange={(e) => setInvForm({ ...invForm, clientName: e.target.value })}>
                <option value="">Select External Client *</option>
                {(data.externalClients || []).map((c) => <option key={c.id} value={c.company}>{c.company} ({c.name})</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold mb-1">Invoice Number *</label>
              <input required placeholder="e.g., SK-SET-1001" className={inputCls} value={invForm.invoiceNo} onChange={(e) => setInvForm({ ...invForm, invoiceNo: e.target.value })} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Billing Period</label>
              <input placeholder="e.g., December 2026" className={inputCls} value={invForm.servicePeriod} onChange={(e) => setInvForm({ ...invForm, servicePeriod: e.target.value })} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Total Invoice Amount (₹) *</label>
              <input required type="number" min={1} placeholder="e.g., 150000" className={inputCls} value={invForm.totalAmount} onChange={(e) => setInvForm({ ...invForm, totalAmount: e.target.value })} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Advance Received (₹)</label>
              <input type="number" min={0} placeholder="e.g., 25000 (or 0)" className={inputCls} value={invForm.advancePaid} onChange={(e) => setInvForm({ ...invForm, advancePaid: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Payment Due Date *</label>
            <input required type="date" className={inputCls} value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setInvModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Create Invoice</button>
          </div>
        </form>
      </Modal>

      {/* Record Part Payment / Advance / Settlement */}
      <Modal open={Boolean(payModalInv)} onClose={() => setPayModalInv(null)} title={`Record Payment — ${payModalInv?.invoiceNo}`}>
        {payModalInv && (() => {
          const totalAmt = Number(payModalInv.totalAmount || payModalInv.netTaxableValue || 0);
          const paidAmt = Number(payModalInv.paidAmount || 0);
          const remainingDue = Math.max(0, totalAmt - paidAmt);
          return (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex flex-wrap justify-between gap-2">
              <span>Party: <strong>{payModalInv.clientName || payModalInv.siteName}</strong></span>
              <span>Balance Due (Max Allowed): <strong className="text-amber-600">{formatINR(remainingDue)}</strong></span>
            </div>
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Amount (₹) * <span className="text-[10px] text-slate-400">(Max ₹{remainingDue.toLocaleString('en-IN')})</span></label>
                  <input required type="number" min={1} max={remainingDue} placeholder={`e.g., ${remainingDue}`} className={inputCls} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Payment Type *</label>
                  <select className={inputCls} value={payForm.paymentType} onChange={(e) => setPayForm({ ...payForm, paymentType: e.target.value })}>
                    <option>Part Payment</option><option>Advance</option><option>Full Settlement</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Payment Date *</label>
                  <input required type="date" className={inputCls} value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Payment Time *</label>
                  <input required type="time" className={inputCls} value={payForm.time} onChange={(e) => setPayForm({ ...payForm, time: e.target.value })} />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Payment Mode</label>
                  <select className={inputCls} value={payForm.paymentMode} onChange={(e) => setPayForm({ ...payForm, paymentMode: e.target.value })}>
                    <option>Bank Transfer</option><option>UPI</option><option>Cheque</option><option>Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Ref / UTR / Cheque No</label>
                  <input placeholder="e.g., UTR12345678" className={inputCls} value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPayModalInv(null)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
                <button type="submit" disabled={remainingDue <= 0} className="px-4 py-2 rounded-xl bg-emerald-600 disabled:opacity-40 text-white font-semibold">Save Payment</button>
              </div>
            </form>
            {(payModalInv.payments || []).length > 0 && (
              <div>
                <p className="font-bold mb-1">Payment History</p>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {payModalInv.payments.map((p) => (
                    <div key={p.id} className="p-2 rounded bg-emerald-50 dark:bg-emerald-900/20 flex justify-between">
                      <span>{p.date} {p.time ? `at ${p.time}` : ''} • {p.paymentType} ({p.paymentMode})</span>
                      <strong>{formatINR(p.amount)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          );
        })()}
      </Modal>

      {/* PDF Preview Modal */}
      <Modal open={Boolean(pdfInv)} onClose={() => setPdfInv(null)} title={`Invoice PDF Preview — ${pdfInv?.invoiceNo}`}>
        {pdfInv && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 bg-white text-slate-900 space-y-2">
              <div className="flex justify-between border-b pb-2">
                <div><h3 className="font-extrabold text-sm text-blue-900">S.K. ENTERPRISES</h3><p className="text-[11px] text-slate-500">Invoice &amp; Settlement</p></div>
                <div className="text-right"><strong>{pdfInv.invoiceNo}</strong><p>{pdfInv.dueDate}</p></div>
              </div>
              <p><strong>Party Name:</strong> {pdfInv.clientName || pdfInv.siteName}</p>
              <p><strong>Total Amount:</strong> {formatINR(pdfInv.totalAmount || pdfInv.netTaxableValue || 0)}</p>
              <p><strong>Paid / Advance:</strong> {formatINR(pdfInv.paidAmount || 0)}</p>
              <p><strong>Balance Due:</strong> {formatINR(Math.max(0, Number(pdfInv.totalAmount || 0) - Number(pdfInv.paidAmount || 0)))}</p>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => printInvoicePdf(pdfInv)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">
                <Printer className="w-4 h-4" /> Print / Download PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
