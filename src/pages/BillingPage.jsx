import React, { useState } from 'react';
import {
  Plus, Download, Search, Printer, RefreshCw, List, LayoutGrid,
  IndianRupee, AlertTriangle, TrendingUp, Receipt, Wrench, CheckCircle2,
  CreditCard, Eye, Trash2, Calendar,
} from 'lucide-react';
import Layout from '../components/Layout';
import { StatusBadge, Modal } from '../components/UI';
import { useApp, formatINR, exportCSV } from '../context/AppContext';

function numberToWords(num) {
  const n = Math.round(Number(num || 0));
  if (n === 0) return 'INR ZERO RUPEES ONLY';
  return `INR ${n.toLocaleString('en-IN')} RUPEES ONLY`;
}

export default function BillingPage() {
  const { data, apiCall, toast, refreshData } = useApp();
  const [tab, setTab] = useState('Invoices');
  const [invoiceView, setInvoiceView] = useState('list');
  const [invoiceSubTab, setInvoiceSubTab] = useState('Tax');
  const [invoiceSearch, setInvoiceSearch] = useState('');

  const [expenseSubTab, setExpenseSubTab] = useState('Expenses');
  const [expenseSiteSearch, setExpenseSiteSearch] = useState('');
  const [monthlyModalSite, setMonthlyModalSite] = useState(null);
  const [monthlyYear, setMonthlyYear] = useState(2026);
  const [viewSiteExpModal, setViewSiteExpModal] = useState(null);

  const [paySubTab, setPaySubTab] = useState('Summary');

  const [ledgerView, setLedgerView] = useState('list');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [taxModal, setTaxModal] = useState(false);
  const [perfModal, setPerfModal] = useState(false);
  const [expModal, setExpModal] = useState(false);
  const [viewInvoice, setViewInvoice] = useState(null);
  const [viewLedgerSite, setViewLedgerSite] = useState(null);

  // Tax Invoice Form
  const [taxForm, setTaxForm] = useState({
    siteName: '',
    clientName: '',
    invoiceNo: `SK-2627-${Math.floor(100 + Math.random() * 900)}`,
    address: '',
    date: new Date().toISOString().split('T')[0],
    panNo: 'ALKPK7734N',
    stNo: '27ALKPK7734NL2E',
    serviceCategory: 'Manpower',
    esicNo: '33000457830001001',
    gst: '27ALKPK7734NL2E',
    lwfNo: 'PUN60715PROV',
    pfNo: 'PUPUN1012226',
    periodFrom: new Date().toISOString().split('T')[0],
    periodTo: new Date().toISOString().split('T')[0],
    serviceLocation: 'Maharashtra',
    terms: 'We declare that this invoice shows the actual price of the goods & service described and that all particulars are true and correct.',
    items: [{ description: 'Garbage Disposal Charges', designation: 'Housekeeping', qty: 1, days: 1, hours: 1, rate: 7500 }],
  });

  // Performance Invoice Form
  const [perfForm, setPerfForm] = useState({
    companyName: 'S K Enterprises',
    companyGstin: '27ALKPK7734N1ZE',
    companyAddress: 'Office No 505, 5th Floor, Global Square\nDeccan College Road, Yerwada, Pune',
    companyEmail: 's.k.enterprises7583@gmail.com',
    consigneeName: '',
    consigneeAddress: '',
    consigneeGstin: '',
    consigneeState: 'Maharashtra',
    consigneeCode: '27',
    buyerName: '',
    buyerAddress: '',
    buyerGstin: '',
    buyerState: 'Maharashtra',
    buyerCode: '27',
    voucherNo: `FY2026-27-PI-${Math.floor(100 + Math.random() * 900)}`,
    buyerRef: '',
    dated: new Date().toISOString().split('T')[0],
    dispatchedThrough: '',
    paymentMethod: 'Bank Transfer',
    termsOfPayment: '',
    destination: '',
    otherRefs: '',
    termsOfDelivery: '',
    accountHolder: 'S K ENTERPRISES',
    bankName: 'BANK OF MAHARASHTRA',
    accountNumber: 'CA 60168661338',
    branchIfsc: 'KALYANI NAGAR & MAHB0001233',
    terms: 'E. & O.E',
    items: [{ description: 'Facility Management Services', qty: 1, unit: 'No', rate: 10000 }],
  });

  // Expense Form
  const [expForm, setExpForm] = useState({
    siteName: data.sites[0]?.name || 'PERNE',
    type: 'Operational',
    category: 'Housekeeping',
    description: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    vendor: '',
    paymentMethod: 'Bank Transfer',
    customFields: [],
  });
  const [cfName, setCfName] = useState('');
  const [cfVal, setCfVal] = useState('');

  // Computed KPIs
  const paidInvoices = data.invoices.filter((i) => i.status === 'Paid');
  const pendingInvoices = data.invoices.filter((i) => i.status === 'Pending');
  const overdueInvoices = data.invoices.filter((i) => i.status === 'Overdue');
  const revenue = paidInvoices.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
  const pendingTotal = pendingInvoices.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
  const overdueTotal = overdueInvoices.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
  const approvedExpenses = data.expenses.filter((e) => e.approvalStatus !== 'Pending');
  const totalExpenses = approvedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netProfit = revenue - totalExpenses;
  const avgExpense = approvedExpenses.length ? Math.round(totalExpenses / approvedExpenses.length) : 0;
  const maintPending = data.expenses.filter((e) => e.approvalStatus === 'Pending').length;
  const maintApprovedVal = data.expenses.filter((e) => e.type === 'Maintenance' && e.approvalStatus === 'Approved').reduce((s, e) => s + Number(e.amount || 0), 0);

  const perfInvoices = data.invoices.filter((i) => i.invoiceType === 'Performance');
  const taxInvoices = data.invoices.filter((i) => i.invoiceType === 'Tax');
  const visibleInvoices = (invoiceSubTab === 'Performance' ? perfInvoices : taxInvoices).filter(
    (i) =>
      i.invoiceNo.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
      i.siteName.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
      i.clientName.toLowerCase().includes(invoiceSearch.toLowerCase())
  );

  // Tax Invoice Calculations
  const taxNet = taxForm.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.days || 1) * Number(it.hours || 1) * Number(it.rate || 0), 0);
  const taxSgst = Math.round(taxNet * 0.09);
  const taxCgst = Math.round(taxNet * 0.09);
  const taxGrandTotal = taxNet + taxSgst + taxCgst;

  // Performance Invoice Calculations
  const perfTotal = perfForm.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.rate || 0), 0);

  const handleSelectTaxSite = (siteName) => {
    const site = data.sites.find((s) => s.name === siteName);
    setTaxForm((f) => ({
      ...f,
      siteName,
      clientName: site?.clientName || '',
      address: site?.location || '',
    }));
  };

  const handleCreateTaxInvoice = async (e) => {
    e.preventDefault();
    await apiCall('/api/invoices', 'POST', {
      invoiceNo: taxForm.invoiceNo,
      invoiceType: 'Tax',
      siteName: taxForm.siteName || 'PERNE',
      clientName: taxForm.clientName || 'Client',
      servicePeriod: `${taxForm.periodFrom} to ${taxForm.periodTo}`,
      sacCode: '999424',
      netTaxableValue: taxNet,
      sgst: taxSgst,
      cgst: taxCgst,
      totalAmount: taxGrandTotal,
      status: 'Pending',
      dueDate: taxForm.date,
      paymentMethod: 'Bank Transfer',
      items: taxForm.items,
    });
    setTaxModal(false);
    toast('Tax Invoice created successfully!');
  };

  const handleCreatePerfInvoice = async (e) => {
    e.preventDefault();
    await apiCall('/api/invoices', 'POST', {
      invoiceNo: perfForm.voucherNo,
      invoiceType: 'Performance',
      siteName: perfForm.buyerName || 'PERNE',
      clientName: perfForm.buyerName,
      servicePeriod: perfForm.dated,
      sacCode: '999424',
      netTaxableValue: perfTotal,
      sgst: 0,
      cgst: 0,
      totalAmount: perfTotal,
      status: 'Pending',
      dueDate: perfForm.dated,
      paymentMethod: perfForm.paymentMethod,
      items: perfForm.items,
    });
    setPerfModal(false);
    toast('Performance Invoice created successfully!');
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    await apiCall('/api/expenses', 'POST', {
      ...expForm,
      amount: Number(expForm.amount || 0),
      approvalStatus: expForm.type === 'Maintenance' ? 'Pending' : 'Approved',
    });
    setExpModal(false);
    setExpForm({ ...expForm, description: '', amount: '', vendor: '', customFields: [] });
    toast('Expense added!');
  };

  // Site Balances 16-column calculation
  const siteBalances = data.sites.map((s) => {
    const sInvs = data.invoices.filter((i) => i.siteName === s.name);
    const labourBill = sInvs.reduce((a, b) => a + Number(b.netTaxableValue || 0), 0);
    const gst = sInvs.reduce((a, b) => a + Number(b.sgst || 0) + Number(b.cgst || 0), 0);
    const billValue = sInvs.reduce((a, b) => a + Number(b.totalAmount || 0), 0);
    const paidSalaries = data.salaryStructures.filter((sal) => sal.siteName === s.name).reduce((a, b) => a + Number(b.gross || 0), 0);
    const pfEsicPt = data.salaryStructures.filter((sal) => sal.siteName === s.name).reduce((a, b) => a + Number(b.pf || 0) + Number(b.esic || 0) + Number(b.professionTax || 0), 0);
    const siteExp = data.expenses.filter((e) => e.siteName === s.name && e.approvalStatus !== 'Pending').reduce((a, b) => a + Number(b.amount || 0), 0);
    const grossExpenses = paidSalaries + pfEsicPt + siteExp;
    const balance = billValue - grossExpenses;
    const lessMgmt = Math.round(billValue * 0.05);
    const siteProfit = balance - lessMgmt;
    return {
      siteName: s.name,
      labourBill,
      mngFees: 0,
      machineRent: 0,
      gst,
      billValue,
      paidSalaries,
      holdSalaries: 0,
      pfEsicPt,
      paidToVendor: siteExp,
      vouchers: 0,
      other: 0,
      grossExpenses,
      balance,
      lessMgmt,
      netProfit: siteProfit,
    };
  });

  // Payment methods distribution
  const methodTotals = {};
  paidInvoices.forEach((i) => {
    const m = i.paymentMethod || 'Bank Transfer';
    methodTotals[m] = (methodTotals[m] || 0) + Number(i.totalAmount || 0);
  });

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm';
  const labelCls = 'block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1';

  return (
    <Layout title="Billing & Finance" subtitle="Invoices, Expenses, Payment Summary & Site Balances">
      {/* Top 4 KPIs (2x2 on tablet/desktop, matching live app) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500">Revenue</p>
            <p className="text-2xl font-bold mt-1">{formatINR(revenue)}</p>
            <p className="text-xs text-slate-400 mt-0.5">{paidInvoices.length} paid</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center"><IndianRupee className="w-5 h-5" /></div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500">Pending</p>
            <p className="text-2xl font-bold mt-1">{formatINR(pendingTotal)}</p>
            <p className="text-xs text-slate-400 mt-0.5">{pendingInvoices.length} pending</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-600 flex items-center justify-center"><AlertTriangle className="w-5 h-5" /></div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500">Overdue</p>
            <p className="text-2xl font-bold mt-1">{formatINR(overdueTotal)}</p>
            <p className="text-xs text-slate-400 mt-0.5">{overdueInvoices.length} overdue</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/30 text-red-600 flex items-center justify-center"><AlertTriangle className="w-5 h-5" /></div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500">Net Profit</p>
            <p className="text-2xl font-bold mt-1">{formatINR(netProfit)}</p>
            <p className="text-xs text-slate-400 mt-0.5">Revenue - Expenses</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 flex items-center justify-center"><TrendingUp className="w-5 h-5" /></div>
        </div>
      </div>

      {/* Main Tab Bar (combobox on mobile, 4 tabs on desktop) */}
      <div className="mb-5">
        <select
          className="sm:hidden w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold"
          value={tab}
          onChange={(e) => setTab(e.target.value)}
        >
          {['Invoices', 'Expenses', 'Payment Summary', 'Ledger & Balance'].map((t) => <option key={t}>{t}</option>)}
        </select>
        <div className="hidden sm:flex gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-gray-200 dark:border-slate-800 w-fit">
          {['Invoices', 'Expenses', 'Payment Summary', 'Ledger & Balance'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${tab === t ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: INVOICES */}
      {tab === 'Invoices' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold">Invoice Management</h2>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                <button onClick={() => setInvoiceView('list')} className={`p-1.5 ${invoiceView === 'list' ? 'bg-blue-600 text-white' : 'text-slate-500'}`} title="List View"><List className="w-4 h-4" /></button>
                <button onClick={() => setInvoiceView('card')} className={`p-1.5 ${invoiceView === 'card' ? 'bg-blue-600 text-white' : 'text-slate-500'}`} title="Card View"><LayoutGrid className="w-4 h-4" /></button>
              </div>
              <button onClick={() => { refreshData(); toast('Invoices refreshed'); }} className="p-1.5 rounded-lg border border-gray-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100" title="Refresh"><RefreshCw className="w-4 h-4" /></button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={invoiceSearch} onChange={(e) => setInvoiceSearch(e.target.value)} placeholder="Search invoices..." className="pl-8 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
              </div>
              <button onClick={() => setPerfModal(true)} className="px-3.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">
                <span className="hidden sm:inline">Performance Invoice</span>
                <span className="sm:hidden">Sales</span>
              </button>
              <button onClick={() => setTaxModal(true)} className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
                <span className="hidden sm:inline">Tax Invoice</span>
                <span className="sm:hidden">Tax</span>
              </button>
            </div>
          </div>

          <div className="flex gap-2 border-b border-gray-200 dark:border-slate-800 pb-3">
            <button onClick={() => setInvoiceSubTab('Performance')} className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${invoiceSubTab === 'Performance' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800'}`}>
              <span>Performance</span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px]">{perfInvoices.length}</span>
            </button>
            <button onClick={() => setInvoiceSubTab('Tax')} className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${invoiceSubTab === 'Tax' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800'}`}>
              <span>Tax</span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px]">{taxInvoices.length}</span>
            </button>
          </div>

          {visibleInvoices.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Eye className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-bold">No {invoiceSubTab.toLowerCase()} invoices found</p>
              <p className="text-xs text-slate-500">Create your first invoice</p>
              <button onClick={() => (invoiceSubTab === 'Performance' ? setPerfModal(true) : setTaxModal(true))} className="mt-2 inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
                <Plus className="w-4 h-4" /> Create Invoice
              </button>
            </div>
          ) : invoiceView === 'list' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Invoice No</th>
                    <th className="px-3 py-2.5">Site / Client</th>
                    <th className="px-3 py-2.5">Period</th>
                    <th className="px-3 py-2.5">Taxable</th>
                    <th className="px-3 py-2.5">GST (18%)</th>
                    <th className="px-3 py-2.5">Total</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                  {visibleInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-3 py-2.5 font-mono font-bold">{inv.invoiceNo}</td>
                      <td className="px-3 py-2.5"><p className="font-bold">{inv.siteName}</p><p className="text-slate-400">{inv.clientName}</p></td>
                      <td className="px-3 py-2.5">{inv.servicePeriod}</td>
                      <td className="px-3 py-2.5">{formatINR(inv.netTaxableValue)}</td>
                      <td className="px-3 py-2.5">{formatINR(Number(inv.sgst || 0) + Number(inv.cgst || 0))}</td>
                      <td className="px-3 py-2.5 font-bold">{formatINR(inv.totalAmount)}</td>
                      <td className="px-3 py-2.5"><StatusBadge status={inv.status} /></td>
                      <td className="px-3 py-2.5 flex gap-1.5">
                        <button onClick={() => setViewInvoice(inv)} className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold inline-flex items-center gap-1"><Printer className="w-3 h-3" /> Print</button>
                        {inv.status !== 'Paid' && (
                          <button onClick={() => apiCall(`/api/invoices/${inv.id}`, 'PUT', { status: 'Paid', paidDate: new Date().toISOString().split('T')[0] })} className="px-2 py-1 rounded bg-emerald-600 text-white font-semibold">Mark Paid</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleInvoices.map((inv) => (
                <div key={inv.id} className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2 text-xs">
                  <div className="flex justify-between items-start">
                    <div><p className="font-mono font-bold text-sm">{inv.invoiceNo}</p><p className="text-slate-500">{inv.siteName} • {inv.clientName}</p></div>
                    <StatusBadge status={inv.status} />
                  </div>
                  <p className="font-bold text-base">{formatINR(inv.totalAmount)}</p>
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => setViewInvoice(inv)} className="flex-1 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold">Print</button>
                    {inv.status !== 'Paid' && (
                      <button onClick={() => apiCall(`/api/invoices/${inv.id}`, 'PUT', { status: 'Paid', paidDate: new Date().toISOString().split('T')[0] })} className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold">Mark Paid</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXPENSES */}
      {tab === 'Expenses' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between">
              <div><p className="text-xs text-slate-500">Total</p><p className="text-lg font-bold">{formatINR(totalExpenses)}</p></div>
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center"><IndianRupee className="w-4 h-4" /></div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between">
              <div><p className="text-xs text-slate-500">Average</p><p className="text-lg font-bold">{formatINR(avgExpense)}</p></div>
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><TrendingUp className="w-4 h-4" /></div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between">
              <div><p className="text-xs text-slate-500">Transactions</p><p className="text-lg font-bold">{approvedExpenses.length}</p></div>
              <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center"><Receipt className="w-4 h-4" /></div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between">
              <div><p className="text-xs text-slate-500">Maint. Pending</p><p className="text-lg font-bold">{maintPending}</p></div>
              <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center"><Wrench className="w-4 h-4" /></div>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex items-center justify-between">
              <div><p className="text-xs text-slate-500">Maint. Approved</p><p className="text-lg font-bold">{formatINR(maintApprovedVal)}</p></div>
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-4 h-4" /></div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div className="flex gap-2">
                <button onClick={() => setExpenseSubTab('Expenses')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${expenseSubTab === 'Expenses' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800'}`}>Expenses</button>
                <button onClick={() => setExpenseSubTab('Pending')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${expenseSubTab === 'Pending' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800'}`}>Pending ({maintPending})</button>
              </div>
              <button onClick={() => setExpModal(true)} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">
                <Plus className="w-4 h-4" /> Add Expense
              </button>
            </div>

            {expenseSubTab === 'Expenses' ? (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input value={expenseSiteSearch} onChange={(e) => setExpenseSiteSearch(e.target.value)} placeholder="Search sites..." className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
                  </div>
                  <button onClick={() => refreshData()} className="p-2 rounded-lg border border-gray-200 dark:border-slate-700"><RefreshCw className="w-4 h-4" /></button>
                </div>

                {/* Site Expense Cards */}
                <div className="space-y-2.5">
                  {data.sites
                    .filter((s) => s.name.toLowerCase().includes(expenseSiteSearch.toLowerCase()))
                    .map((s) => {
                      const sExps = data.expenses.filter((e) => e.siteName === s.name && e.approvalStatus !== 'Pending');
                      const sTotal = sExps.reduce((a, b) => a + Number(b.amount || 0), 0);
                      return (
                        <div key={s.id} className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-sm">{s.name}</h3>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${s.status === 'Active' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>{s.status}</span>
                            </div>
                            <p className="text-xs text-slate-500">{s.clientName || 'No Client'}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-4">
                            <div className="text-right text-xs">
                              <p className="text-slate-400">Transactions: <strong className="text-slate-700 dark:text-slate-200">{sExps.length}</strong></p>
                              <p className="text-emerald-600 font-bold text-sm">{formatINR(sTotal)}</p>
                            </div>
                            <div className="flex gap-1.5 text-xs">
                              <button onClick={() => setMonthlyModalSite(s)} className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Monthly</button>
                              <button onClick={() => setViewSiteExpModal(s)} className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> View</button>
                              <button onClick={() => { setExpForm({ ...expForm, siteName: s.name }); setExpModal(true); }} className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">+ Add</button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500">Pending Maintenance Approvals — Approved requests are added as expenses.</p>
                {data.expenses.filter((e) => e.approvalStatus === 'Pending').length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">No pending maintenance requests</p>
                ) : (
                  data.expenses.filter((e) => e.approvalStatus === 'Pending').map((e) => (
                    <div key={e.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex flex-wrap justify-between items-center gap-2 text-xs">
                      <div>
                        <p className="font-bold">{e.siteName} — {e.category}</p>
                        <p className="text-slate-500">{e.description} • Vendor: {e.vendor} • {formatINR(e.amount)}</p>
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => apiCall(`/api/expenses/${e.id}`, 'PUT', { approvalStatus: 'Approved' })} className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold">Approve</button>
                        <button onClick={() => apiCall(`/api/expenses/${e.id}`, 'PUT', { approvalStatus: 'Rejected' })} className="px-3 py-1 rounded bg-red-600 text-white font-semibold">Reject</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENT SUMMARY */}
      {tab === 'Payment Summary' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="text-base font-bold">Financial Summary</h2>
            <button onClick={() => exportCSV('financial_summary.csv', data.invoices)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold"><Download className="w-3.5 h-3.5" /> Export</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'Summary', label: 'Summary' },
              { key: 'Paid Invoices', label: `Paid Invoices (${paidInvoices.length})` },
              { key: 'Expenses', label: `Expenses (${approvedExpenses.length})` },
            ].map((st) => (
              <button key={st.key} onClick={() => setPaySubTab(st.key)} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${paySubTab === st.key ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
                {st.label}
              </button>
            ))}
          </div>

          {paySubTab === 'Summary' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-start">
                  <div>
                    <p className="text-xs text-slate-500">Total Revenue</p>
                    <p className="text-lg font-bold text-emerald-600 mt-1">{formatINR(revenue)}</p>
                    <p className="text-[11px] text-slate-400">{paidInvoices.length} paid invoices</p>
                  </div>
                  <IndianRupee className="w-5 h-5 text-emerald-500" />
                </div>
                <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-start">
                  <div>
                    <p className="text-xs text-slate-500">Total Expenses</p>
                    <p className="text-lg font-bold text-red-600 mt-1">{formatINR(totalExpenses)}</p>
                    <p className="text-[11px] text-slate-400">{approvedExpenses.length} recorded</p>
                  </div>
                  <Receipt className="w-5 h-5 text-red-500" />
                </div>
                <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-start">
                  <div>
                    <p className="text-xs text-slate-500">Net Profit</p>
                    <p className="text-lg font-bold text-blue-600 mt-1">{formatINR(netProfit)}</p>
                    <p className="text-[11px] text-slate-400">{revenue ? ((netProfit / revenue) * 100).toFixed(1) : '0.0'}% margin</p>
                  </div>
                  <TrendingUp className="w-5 h-5 text-blue-500" />
                </div>
                <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-start">
                  <div>
                    <p className="text-xs text-slate-500">Payment Methods</p>
                    <p className="text-lg font-bold text-purple-600 mt-1">{Object.keys(methodTotals).length}</p>
                    <p className="text-[11px] text-slate-400">Active channels</p>
                  </div>
                  <CreditCard className="w-5 h-5 text-purple-500" />
                </div>
              </div>

              {/* Payment Methods Distribution */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Payment Methods Distribution</h3>
                {Object.keys(methodTotals).length === 0 ? (
                  <p className="text-xs text-slate-400">No payment data</p>
                ) : (
                  Object.entries(methodTotals).map(([m, val]) => (
                    <div key={m} className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold"><span>{m}</span><span>{formatINR(val)}</span></div>
                      <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-blue-600" style={{ width: `${Math.min(100, (val / Math.max(revenue, 1)) * 100)}%` }} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {(paySubTab === 'Summary' || paySubTab === 'Paid Invoices') && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                {paySubTab === 'Paid Invoices' ? `All Paid Tax Invoices (${paidInvoices.length})` : 'Recent Paid Tax Invoices'}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800 uppercase"><tr><th className="px-3 py-2">Invoice No</th><th className="px-3 py-2">Client</th><th className="px-3 py-2">Service</th><th className="px-3 py-2">Date</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Payment Method</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Action</th></tr></thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                    {paidInvoices.map((i) => (
                      <tr key={i.id}><td className="px-3 py-2 font-mono font-bold">{i.invoiceNo}</td><td className="px-3 py-2">{i.clientName}</td><td className="px-3 py-2">{i.servicePeriod}</td><td className="px-3 py-2">{i.paidDate || i.dueDate}</td><td className="px-3 py-2 font-bold">{formatINR(i.totalAmount)}</td><td className="px-3 py-2">{i.paymentMethod}</td><td className="px-3 py-2"><StatusBadge status={i.status} /></td><td className="px-3 py-2"><button type="button" onClick={() => setViewInvoice(i)} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 text-blue-600 font-semibold"><Eye className="w-3 h-3" /> View</button></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(paySubTab === 'Summary' || paySubTab === 'Expenses') && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                {paySubTab === 'Expenses' ? `All Expenses (${approvedExpenses.length})` : 'Recent Expenses'}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800 uppercase"><tr><th className="px-3 py-2">Category</th><th className="px-3 py-2">Description</th><th className="px-3 py-2">Vendor</th><th className="px-3 py-2">Site</th><th className="px-3 py-2">Date</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Method</th></tr></thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                    {approvedExpenses.map((e) => (
                      <tr key={e.id}><td className="px-3 py-2 font-bold">{e.category}</td><td className="px-3 py-2">{e.description}</td><td className="px-3 py-2">{e.vendor}</td><td className="px-3 py-2">{e.siteName}</td><td className="px-3 py-2">{e.date}</td><td className="px-3 py-2 font-bold">{formatINR(e.amount)}</td><td className="px-3 py-2">{e.paymentMethod}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: LEDGER & BALANCE */}
      {tab === 'Ledger & Balance' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold">Ledger &amp; Site Balances</h2>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                <button onClick={() => setLedgerView('list')} className={`p-1.5 ${ledgerView === 'list' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}><List className="w-4 h-4" /></button>
                <button onClick={() => setLedgerView('card')} className={`p-1.5 ${ledgerView === 'card' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}><LayoutGrid className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => exportCSV('ledger_entries.csv', data.invoices)} className="px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Export Ledger</button>
              <button onClick={() => exportCSV('site_balances.csv', siteBalances)} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Export Balances</button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <input value={ledgerSearch} onChange={(e) => setLedgerSearch(e.target.value)} placeholder="Search ledger entries..." className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <button onClick={() => { setLedgerSearch(''); setFromDate(''); setToDate(''); }} className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold">Clear Filter</button>
          </div>

          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Site Balances Summary</h3>

          {ledgerView === 'list' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
                  <tr>
                    <th className="px-2.5 py-2">SITE NAME</th>
                    <th className="px-2.5 py-2">LABOUR BILL</th>
                    <th className="px-2.5 py-2">MNG FEES</th>
                    <th className="px-2.5 py-2">MACHINE RENT/WATER</th>
                    <th className="px-2.5 py-2">GST</th>
                    <th className="px-2.5 py-2">BILL VALUE</th>
                    <th className="px-2.5 py-2">PAID SALARIES</th>
                    <th className="px-2.5 py-2">PAYBLE/HOLD SALARIES</th>
                    <th className="px-2.5 py-2">PF ESIC PT</th>
                    <th className="px-2.5 py-2">PAID TO VENDOR</th>
                    <th className="px-2.5 py-2">VOUCHERS</th>
                    <th className="px-2.5 py-2">OTHER</th>
                    <th className="px-2.5 py-2">GROSS EXPENSES</th>
                    <th className="px-2.5 py-2">BALANCE</th>
                    <th className="px-2.5 py-2">LESS MANAGEMENT</th>
                    <th className="px-2.5 py-2">NET PROFIT</th>
                    <th className="px-2.5 py-2">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                  {siteBalances
                    .filter((b) => b.siteName.toLowerCase().includes(ledgerSearch.toLowerCase()))
                    .map((b) => (
                      <tr key={b.siteName}>
                        <td className="px-2.5 py-2 font-bold">{b.siteName}</td>
                        <td className="px-2.5 py-2">{formatINR(b.labourBill)}</td>
                        <td className="px-2.5 py-2">-</td>
                        <td className="px-2.5 py-2">-</td>
                        <td className="px-2.5 py-2">{formatINR(b.gst)}</td>
                        <td className="px-2.5 py-2 font-semibold">{formatINR(b.billValue)}</td>
                        <td className="px-2.5 py-2">{formatINR(b.paidSalaries)}</td>
                        <td className="px-2.5 py-2">-</td>
                        <td className="px-2.5 py-2">{formatINR(b.pfEsicPt)}</td>
                        <td className="px-2.5 py-2">{formatINR(b.paidToVendor)}</td>
                        <td className="px-2.5 py-2">-</td>
                        <td className="px-2.5 py-2">-</td>
                        <td className="px-2.5 py-2 font-semibold text-red-600">{formatINR(b.grossExpenses)}</td>
                        <td className="px-2.5 py-2 font-semibold">{formatINR(b.balance)}</td>
                        <td className="px-2.5 py-2">{formatINR(b.lessMgmt)}</td>
                        <td className="px-2.5 py-2 font-bold text-emerald-600">{formatINR(b.netProfit)}</td>
                        <td className="px-2.5 py-2">
                          <button type="button" onClick={() => setViewLedgerSite(b)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
                            <Eye className="w-3 h-3" /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  <tr className="bg-slate-100 dark:bg-slate-800 font-bold">
                    <td className="px-2.5 py-2">TOTAL</td>
                    <td className="px-2.5 py-2">{formatINR(siteBalances.reduce((a, b) => a + b.labourBill, 0))}</td>
                    <td colSpan={3} />
                    <td className="px-2.5 py-2">{formatINR(siteBalances.reduce((a, b) => a + b.billValue, 0))}</td>
                    <td colSpan={6} />
                    <td className="px-2.5 py-2 text-red-600">{formatINR(siteBalances.reduce((a, b) => a + b.grossExpenses, 0))}</td>
                    <td className="px-2.5 py-2">{formatINR(siteBalances.reduce((a, b) => a + b.balance, 0))}</td>
                    <td className="px-2.5 py-2">{formatINR(siteBalances.reduce((a, b) => a + b.lessMgmt, 0))}</td>
                    <td className="px-2.5 py-2 text-emerald-600">{formatINR(siteBalances.reduce((a, b) => a + b.netProfit, 0))}</td>
                    <td />
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {siteBalances
                .filter((b) => b.siteName.toLowerCase().includes(ledgerSearch.toLowerCase()))
                .map((b) => (
                <div key={b.siteName} className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-sm">{b.siteName}</p>
                    <button type="button" onClick={() => setViewLedgerSite(b)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
                      <Eye className="w-3 h-3" /> View
                    </button>
                  </div>
                  <div className="flex justify-between"><span>Bill Value:</span><strong>{formatINR(b.billValue)}</strong></div>
                  <div className="flex justify-between"><span>Gross Expenses:</span><strong className="text-red-600">{formatINR(b.grossExpenses)}</strong></div>
                  <div className="flex justify-between border-t pt-1"><span>Net Profit:</span><strong className="text-emerald-600">{formatINR(b.netProfit)}</strong></div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAX INVOICE MODAL */}
      <Modal open={taxModal} onClose={() => setTaxModal(false)} title="Create Tax Invoice" maxWidth="max-w-4xl">
        <form onSubmit={handleCreateTaxInvoice} className="space-y-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-center space-y-0.5">
            <h3 className="text-base font-extrabold">S.K. ENTERPRISES</h3>
            <p className="text-slate-500">Housekeeping • Parking • Waste Management</p>
            <p className="text-[11px] text-slate-500">Office No.505, 5th Floor, Global Square Building, Deccan College Road, Yerwada, Pune - 411006</p>
            <p className="text-[11px] text-slate-500">+91 9158984091 / +91 7028577271 • s.k.enterprises7583@gmail.com</p>
            <p className="font-bold text-blue-600 pt-1">TAX INVOICE</p>
          </div>

          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-[11px]">
            <strong>How to fill:</strong> 1) Select a Site to auto-fill Client details, 2) Verify Invoice No, GST &amp; Service Period dates, 3) Enter Service Item Qty, Days, Hours &amp; Rate (₹) — SGST (9%) and CGST (9%) calculate automatically.
          </div>

          <div>
            <label className={labelCls}>Select Site (Site Name - Client Name) *</label>
            <select required className={inputCls} value={taxForm.siteName} onChange={(e) => handleSelectTaxSite(e.target.value)}>
              <option value="">Select a site to auto-fill client details</option>
              {data.sites.map((s) => <option key={s.id} value={s.name}>{s.name} — {s.clientName}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label className={labelCls}>Client Name *</label><input required placeholder="e.g., ABC Enterprises Pvt Ltd" className={inputCls} value={taxForm.clientName} onChange={(e) => setTaxForm({ ...taxForm, clientName: e.target.value })} /></div>
            <div><label className={labelCls}>Invoice No *</label><input required placeholder="e.g., SK-2627-101" className={inputCls} value={taxForm.invoiceNo} onChange={(e) => setTaxForm({ ...taxForm, invoiceNo: e.target.value })} /></div>
            <div><label className={labelCls}>Invoice Date *</label><input required type="date" className={inputCls} value={taxForm.date} onChange={(e) => setTaxForm({ ...taxForm, date: e.target.value })} /></div>
            <div><label className={labelCls}>PAN NO</label><input placeholder="e.g., ALKPK7734N" className={inputCls} value={taxForm.panNo} onChange={(e) => setTaxForm({ ...taxForm, panNo: e.target.value })} /></div>
            <div><label className={labelCls}>GSTIN</label><input placeholder="e.g., 27ALKPK7734NL2E" className={inputCls} value={taxForm.gst} onChange={(e) => setTaxForm({ ...taxForm, gst: e.target.value })} /></div>
            <div>
              <label className={labelCls}>Service Tax Category</label>
              <select className={inputCls} value={taxForm.serviceCategory} onChange={(e) => setTaxForm({ ...taxForm, serviceCategory: e.target.value })}>
                <option>Manpower</option><option>Housekeeping</option><option>Parking</option><option>Waste Management</option><option>Security Services</option>
              </select>
            </div>
            <div><label className={labelCls}>Service Period From *</label><input type="date" className={inputCls} value={taxForm.periodFrom} onChange={(e) => setTaxForm({ ...taxForm, periodFrom: e.target.value })} /></div>
            <div><label className={labelCls}>Service Period To *</label><input type="date" className={inputCls} value={taxForm.periodTo} onChange={(e) => setTaxForm({ ...taxForm, periodTo: e.target.value })} /></div>
            <div><label className={labelCls}>Service Location</label><input placeholder="e.g., Pune, Maharashtra" className={inputCls} value={taxForm.serviceLocation} onChange={(e) => setTaxForm({ ...taxForm, serviceLocation: e.target.value })} /></div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-bold">Service Items (SAC Code- 999424)</span>
              <button type="button" onClick={() => setTaxForm({ ...taxForm, items: [...taxForm.items, { description: 'Housekeeping Services', designation: 'Staff', qty: 1, days: 1, hours: 1, rate: 0 }] })} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 font-semibold">+ Add Item</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800"><tr><th className="p-2">Description</th><th className="p-2">Qty</th><th className="p-2">Days</th><th className="p-2">Hours</th><th className="p-2">Rate (₹)</th><th className="p-2">Amount</th></tr></thead>
                <tbody>
                  {taxForm.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-1.5"><input className={inputCls} value={it.description} onChange={(e) => { const next = [...taxForm.items]; next[idx].description = e.target.value; setTaxForm({ ...taxForm, items: next }); }} /></td>
                      <td className="p-1.5"><input type="number" className={inputCls} value={it.qty} onChange={(e) => { const next = [...taxForm.items]; next[idx].qty = e.target.value; setTaxForm({ ...taxForm, items: next }); }} /></td>
                      <td className="p-1.5"><input type="number" className={inputCls} value={it.days} onChange={(e) => { const next = [...taxForm.items]; next[idx].days = e.target.value; setTaxForm({ ...taxForm, items: next }); }} /></td>
                      <td className="p-1.5"><input type="number" className={inputCls} value={it.hours} onChange={(e) => { const next = [...taxForm.items]; next[idx].hours = e.target.value; setTaxForm({ ...taxForm, items: next }); }} /></td>
                      <td className="p-1.5"><input type="number" className={inputCls} value={it.rate} onChange={(e) => { const next = [...taxForm.items]; next[idx].rate = e.target.value; setTaxForm({ ...taxForm, items: next }); }} /></td>
                      <td className="p-1.5 font-bold">{formatINR(Number(it.qty) * Number(it.days) * Number(it.hours) * Number(it.rate))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 space-y-1">
            <div className="flex justify-between"><span>Net Taxable Value</span><span>{formatINR(taxNet)}</span></div>
            <div className="flex justify-between"><span>SGST @9%</span><span>{formatINR(taxSgst)}</span></div>
            <div className="flex justify-between"><span>CGST @9%</span><span>{formatINR(taxCgst)}</span></div>
            <div className="flex justify-between font-bold text-sm pt-1 border-t"><span>Total Amount</span><span>{formatINR(taxGrandTotal)}</span></div>
            <p className="text-[11px] text-slate-500 pt-1">Amount in words: {numberToWords(taxGrandTotal)}</p>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTaxModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold">Create Tax Invoice</button>
          </div>
        </form>
      </Modal>

      {/* PERFORMANCE INVOICE MODAL */}
      <Modal open={perfModal} onClose={() => setPerfModal(false)} title="Create Performance Invoice / Sales Orders" maxWidth="max-w-4xl">
        <form onSubmit={handleCreatePerfInvoice} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>Company Name</label><input className={inputCls} value={perfForm.companyName} onChange={(e) => setPerfForm({ ...perfForm, companyName: e.target.value })} /></div>
            <div><label className={labelCls}>Company GSTIN/UIN</label><input className={inputCls} value={perfForm.companyGstin} onChange={(e) => setPerfForm({ ...perfForm, companyGstin: e.target.value })} /></div>
            <div><label className={labelCls}>Buyer Name *</label><input required className={inputCls} value={perfForm.buyerName} onChange={(e) => setPerfForm({ ...perfForm, buyerName: e.target.value })} /></div>
            <div><label className={labelCls}>Buyer GSTIN/UIN</label><input className={inputCls} value={perfForm.buyerGstin} onChange={(e) => setPerfForm({ ...perfForm, buyerGstin: e.target.value })} /></div>
            <div>
              <div className="flex justify-between"><label className={labelCls}>Consignee Name</label><button type="button" onClick={() => setPerfForm({ ...perfForm, consigneeName: perfForm.buyerName, consigneeAddress: perfForm.buyerAddress, consigneeGstin: perfForm.buyerGstin })} className="text-[11px] text-blue-600 font-semibold">Copy from Buyer</button></div>
              <input className={inputCls} value={perfForm.consigneeName} onChange={(e) => setPerfForm({ ...perfForm, consigneeName: e.target.value })} />
            </div>
            <div><label className={labelCls}>Voucher No. *</label><input required className={inputCls} value={perfForm.voucherNo} onChange={(e) => setPerfForm({ ...perfForm, voucherNo: e.target.value })} /></div>
            <div><label className={labelCls}>Dated *</label><input type="date" required className={inputCls} value={perfForm.dated} onChange={(e) => setPerfForm({ ...perfForm, dated: e.target.value })} /></div>
            <div>
              <label className={labelCls}>Payment Method *</label>
              <select className={inputCls} value={perfForm.paymentMethod} onChange={(e) => setPerfForm({ ...perfForm, paymentMethod: e.target.value })}>
                <option>Cash</option><option>Bank Transfer</option><option>Credit Card</option><option>Debit Card</option><option>Cheque</option><option>UPI</option><option>NEFT</option><option>RTGS</option><option>Online Payment</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-bold">Items</span>
              <button type="button" onClick={() => setPerfForm({ ...perfForm, items: [...perfForm.items, { description: '', qty: 1, unit: 'No', rate: 0 }] })} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 font-semibold">+ Add Item</button>
            </div>
            {perfForm.items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input placeholder="Description of Goods" className={`${inputCls} col-span-5`} value={it.description} onChange={(e) => { const next = [...perfForm.items]; next[idx].description = e.target.value; setPerfForm({ ...perfForm, items: next }); }} />
                <input type="number" placeholder="Qty" className={`${inputCls} col-span-2`} value={it.qty} onChange={(e) => { const next = [...perfForm.items]; next[idx].qty = e.target.value; setPerfForm({ ...perfForm, items: next }); }} />
                <select className={`${inputCls} col-span-2`} value={it.unit} onChange={(e) => { const next = [...perfForm.items]; next[idx].unit = e.target.value; setPerfForm({ ...perfForm, items: next }); }}>
                  {['No', 'Can', 'Kg', 'Pair', 'Ltr', 'Set', 'Piece', 'Box', 'Meter', 'Roll'].map((u) => <option key={u}>{u}</option>)}
                </select>
                <input type="number" placeholder="Rate" className={`${inputCls} col-span-3`} value={it.rate} onChange={(e) => { const next = [...perfForm.items]; next[idx].rate = e.target.value; setPerfForm({ ...perfForm, items: next }); }} />
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between items-center font-bold">
            <span>Total Amount: {formatINR(perfTotal)}</span>
            <span className="text-slate-500 font-normal">{numberToWords(perfTotal)}</span>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPerfModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold">Create &amp; Download PDF</button>
          </div>
        </form>
      </Modal>

      {/* ADD EXPENSE MODAL */}
      <Modal open={expModal} onClose={() => setExpModal(false)} title="Add Expense" subtitle="Fill in the expense details below.">
        <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div><label className={labelCls}>Site *</label><select className={inputCls} value={expForm.siteName} onChange={(e) => setExpForm({ ...expForm, siteName: e.target.value })}>{data.sites.map((s) => <option key={s.id}>{s.name}</option>)}</select></div>
          <div><label className={labelCls}>Type *</label><select className={inputCls} value={expForm.type} onChange={(e) => setExpForm({ ...expForm, type: e.target.value })}><option>Operational</option><option>Maintenance</option><option>Salary</option><option>Utility</option><option>Supplies</option><option>Other</option></select></div>
          <div><label className={labelCls}>Category *</label><select className={inputCls} value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}><option>Housekeeping</option><option>Security</option><option>Parking</option><option>Waste Mgmt</option><option>Maintenance</option><option>Electricity</option><option>Water</option><option>Supplies</option><option>Equipment</option><option>Transport</option><option>Other</option></select></div>
          <div><label className={labelCls}>Amount (₹) *</label><input required type="number" className={inputCls} value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} /></div>
          <div><label className={labelCls}>Date *</label><input required type="date" className={inputCls} value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} /></div>
          <div><label className={labelCls}>Vendor *</label><input required className={inputCls} value={expForm.vendor} onChange={(e) => setExpForm({ ...expForm, vendor: e.target.value })} /></div>
          <div><label className={labelCls}>Payment Method *</label><select className={inputCls} value={expForm.paymentMethod} onChange={(e) => setExpForm({ ...expForm, paymentMethod: e.target.value })}><option>Cash</option><option>Bank Transfer</option><option>Credit Card</option><option>Cheque</option><option>UPI</option></select></div>
          <div className="sm:col-span-2"><label className={labelCls}>Description *</label><textarea required rows={2} className={inputCls} value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} /></div>

          {/* Custom Fields */}
          <div className="sm:col-span-2 space-y-2 pt-2 border-t">
            <label className={labelCls}>Custom Fields</label>
            <div className="flex gap-2">
              <input placeholder="Field name" className={inputCls} value={cfName} onChange={(e) => setCfName(e.target.value)} />
              <input placeholder="Field value" className={inputCls} value={cfVal} onChange={(e) => setCfVal(e.target.value)} />
              <button type="button" onClick={() => { if (cfName) { setExpForm({ ...expForm, customFields: [...expForm.customFields, { name: cfName, value: cfVal }] }); setCfName(''); setCfVal(''); } }} className="px-3 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold">+</button>
            </div>
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setExpModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Add Expense</button>
          </div>
        </form>
      </Modal>

      {/* MONTHLY SUMMARY MODAL */}
      <Modal open={Boolean(monthlyModalSite)} onClose={() => setMonthlyModalSite(null)} title={`Monthly Summary — ${monthlyModalSite?.name}`} subtitle="Tap a month to view details.">
        {monthlyModalSite && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between items-center">
              <button onClick={() => setMonthlyYear((y) => y - 1)} className="px-3 py-1 rounded border font-semibold">Prev</button>
              <span className="font-bold text-sm">{monthlyYear}</span>
              <button onClick={() => setMonthlyYear((y) => y + 1)} className="px-3 py-1 rounded border font-semibold">Next</button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => {
                const mm = String(i + 1).padStart(2, '0');
                const mSum = data.expenses
                  .filter((e) => e.siteName === monthlyModalSite.name && (e.date || '').startsWith(`${monthlyYear}-${mm}`))
                  .reduce((a, b) => a + Number(b.amount || 0), 0);
                return (
                  <div key={m} className="p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-center">
                    <p className="font-bold">{m}</p>
                    <p className={mSum > 0 ? 'text-emerald-600 font-bold' : 'text-slate-400'}>{formatINR(mSum)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>

      {/* VIEW SITE EXPENSES MODAL */}
      <Modal open={Boolean(viewSiteExpModal)} onClose={() => setViewSiteExpModal(null)} title={`Expenses — ${viewSiteExpModal?.name}`}>
        {viewSiteExpModal && (
          <div className="space-y-2 text-xs">
            {data.expenses.filter((e) => e.siteName === viewSiteExpModal.name).length === 0 ? (
              <p className="py-6 text-center text-slate-400">No Expenses</p>
            ) : (
              data.expenses.filter((e) => e.siteName === viewSiteExpModal.name).map((e) => (
                <div key={e.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center">
                  <div><p className="font-bold">{e.category} ({e.date})</p><p className="text-slate-500">{e.description}</p></div>
                  <span className="font-bold">{formatINR(e.amount)}</span>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      {/* VIEW / PRINT INVOICE MODAL */}
      <Modal open={Boolean(viewInvoice)} onClose={() => setViewInvoice(null)} title={`Invoice — ${viewInvoice?.invoiceNo}`}>
        {viewInvoice && (
          <div className="space-y-4 text-xs">
            <div className="text-center border-b pb-3">
              <img src="/sk-logo.jpg" alt="SK Facility Management Services" className="h-9 mx-auto mb-1 object-contain" />
              <p className="font-extrabold text-sm">S.K. ENTERPRISES ({viewInvoice.invoiceType} Invoice)</p>
              <p className="text-slate-500">SAC Code: {viewInvoice.sacCode} • Period: {viewInvoice.servicePeriod}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <p><strong>Site:</strong> {viewInvoice.siteName}</p>
              <p><strong>Client:</strong> {viewInvoice.clientName}</p>
              <p><strong>Status:</strong> {viewInvoice.status}</p>
              <p><strong>Due Date:</strong> {viewInvoice.dueDate}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1">
              <div className="flex justify-between"><span>Net Taxable Value</span><span>{formatINR(viewInvoice.netTaxableValue)}</span></div>
              <div className="flex justify-between"><span>SGST (9%)</span><span>{formatINR(viewInvoice.sgst)}</span></div>
              <div className="flex justify-between"><span>CGST (9%)</span><span>{formatINR(viewInvoice.cgst)}</span></div>
              <div className="flex justify-between font-bold text-sm pt-1 border-t"><span>Total Amount</span><span>{formatINR(viewInvoice.totalAmount)}</span></div>
            </div>
            <div className="flex justify-end no-print">
              <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold inline-flex items-center gap-1.5">
                <Printer className="w-4 h-4" /> Print / Save PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
      {/* Site Ledger Detail Modal */}
      <Modal open={Boolean(viewLedgerSite)} onClose={() => setViewLedgerSite(null)} title={`Site Ledger — ${viewLedgerSite?.siteName}`} maxWidth="max-w-3xl">
        {viewLedgerSite && (() => {
          const siteInvs = data.invoices.filter((i) => i.siteName === viewLedgerSite.siteName);
          const siteExps = data.expenses.filter((e) => e.siteName === viewLedgerSite.siteName);
          return (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20"><p className="text-[10px] text-slate-500">Bill Value</p><p className="font-bold text-sm">{formatINR(viewLedgerSite.billValue)}</p></div>
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20"><p className="text-[10px] text-slate-500">Paid Salaries</p><p className="font-bold text-sm">{formatINR(viewLedgerSite.paidSalaries)}</p></div>
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/20"><p className="text-[10px] text-slate-500">Gross Expenses</p><p className="font-bold text-sm text-rose-600">{formatINR(viewLedgerSite.grossExpenses)}</p></div>
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20"><p className="text-[10px] text-slate-500">Net Profit</p><p className="font-bold text-sm text-emerald-600">{formatINR(viewLedgerSite.netProfit)}</p></div>
              </div>
              <div>
                <h4 className="font-bold mb-1.5">Site Invoices ({siteInvs.length})</h4>
                {siteInvs.length === 0 ? <p className="text-slate-400">No invoices for this site.</p> : (
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {siteInvs.map((inv) => (
                      <div key={inv.id} className="p-2 rounded-lg border border-gray-200 dark:border-slate-700 flex justify-between items-center">
                        <span><strong>{inv.invoiceNo}</strong> • {inv.dueDate} • {inv.status}</span>
                        <strong>{formatINR(inv.totalAmount)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h4 className="font-bold mb-1.5">Site Expenses ({siteExps.length})</h4>
                {siteExps.length === 0 ? <p className="text-slate-400">No expenses recorded for this site.</p> : (
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {siteExps.map((ex) => (
                      <div key={ex.id} className="p-2 rounded-lg border border-gray-200 dark:border-slate-700 flex justify-between items-center">
                        <span><strong>{ex.category}</strong> • {ex.vendor} • {ex.date}</span>
                        <strong className="text-rose-600">{formatINR(ex.amount)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 no-print">
                <button type="button" onClick={() => exportCSV(`ledger_${viewLedgerSite.siteName}.csv`, [viewLedgerSite])} className="px-3.5 py-1.5 rounded-xl border font-semibold">Export CSV</button>
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-blue-600 text-white font-semibold"><Printer className="w-3.5 h-3.5" /> Print Ledger</button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </Layout>
  );
}
