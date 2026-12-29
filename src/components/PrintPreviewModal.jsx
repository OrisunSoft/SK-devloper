import React, { useRef } from 'react';
import { Printer, X, ExternalLink, CheckCircle2, ShieldCheck } from 'lucide-react';

const DOC_LABELS = {
  aadharCard: 'Aadhaar Card',
  panCard: 'PAN Card',
  bankPassbook: 'Bank Passbook',
  policeVerification: 'Police Verification',
  drivingLicense: 'Driving License',
  voterId: 'Voter ID',
  electricityBill: 'Electricity Bill',
  passport: 'Passport',
  otherDoc: 'Other Document',
};

function printElementHtml(el, title = 'Document Print') {
  if (!el) return;
  const win = window.open('', '_blank', 'width=960,height=780');
  if (!win) {
    window.print();
    return;
  }
  const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map((node) => node.outerHTML)
    .join('\n');
  win.document.open();
  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  ${styles}
  <style>
    @page { margin: 12mm; }
    body { background: #ffffff !important; color: #0f172a !important; margin: 0; padding: 16px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .no-print { display: none !important; }
    .print-page-break { page-break-after: always; }
  </style>
</head>
<body>
  ${el.innerHTML}
  <script>
    window.onload = function() {
      setTimeout(function() { window.focus(); window.print(); }, 350);
    };
  </script>
</body>
</html>`);
  win.document.close();
}

export default function PrintPreviewModal({
  open,
  onClose,
  mode, // 'idCard' | 'joiningForm' | 'epfForm' | 'kycDocs'
  employee,
  epfData = null,
  singleDocKey = null, // optional key when previewing a single KYC doc
}) {
  const printRef = useRef(null);
  if (!open || !employee) return null;

  const empSig = employee.signatures?.employee || employee.employeeSignature || '';
  const authSig = employee.signatures?.authorized || employee.authorizedSignature || '';
  const epf = epfData || employee.epfForm11 || {};

  const docEntries = Object.entries(employee.documents || {}).filter(
    ([k, v]) => v?.uploaded && (!singleDocKey || k === singleDocKey)
  );

  const titles = {
    idCard: `ID Card Print Preview — ${employee.name}`,
    joiningForm: `Joining Form Print Preview — ${employee.name}`,
    epfForm: `EPF Form 11 Print Preview — ${employee.name}`,
    kycDocs: `KYC Documents Print Preview — ${employee.name}`,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/70 backdrop-blur-sm">
      <div className="bg-slate-100 dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 shrink-0">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">{titles[mode] || 'Print Preview'}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Preview before printing • Employee ID: {employee.employeeId || 'N/A'}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printElementHtml(printRef.current, titles[mode])}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
            >
              <Printer className="w-4 h-4" /> Print Now
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Sheet Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div ref={printRef} className="bg-white text-slate-900 rounded-xl shadow-md p-5 sm:p-8 mx-auto max-w-3xl border border-slate-200">
            {/* MODE 1: ID CARD (FRONT & BACK) */}
            {mode === 'idCard' && (
              <div className="space-y-6">
                <div className="text-center border-b border-slate-200 pb-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Employee Identity Card (Front & Back)</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch justify-items-center">
                  {/* FRONT */}
                  <div className="w-72 rounded-2xl border-2 border-blue-700 overflow-hidden shadow-md bg-white flex flex-col justify-between">
                    <div>
                      <div className="bg-gradient-to-r from-blue-800 to-blue-600 text-white px-4 py-3 text-center">
                        <div className="bg-white rounded-lg px-2 py-1 inline-block mb-1">
                          <img src="/sk-logo.jpg" alt="SK Facility Management" className="h-6 object-contain" />
                        </div>
                        <p className="text-[10px] font-bold tracking-widest uppercase">Identity Card</p>
                      </div>
                      <div className="p-4 text-center space-y-2">
                        <div className="w-24 h-24 mx-auto rounded-xl border-2 border-blue-600 bg-slate-100 overflow-hidden flex items-center justify-center font-bold text-xl text-blue-700">
                          {employee.photo ? (
                            <img src={employee.photo} alt={employee.name} className="w-full h-full object-cover" />
                          ) : (
                            (employee.name || 'SK').slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-sm text-slate-900 uppercase">{employee.name}</h4>
                          <p className="text-[11px] font-bold text-blue-700 uppercase">{employee.role || 'Staff'} • {employee.department || 'Operations'}</p>
                        </div>
                        <div className="inline-block px-3 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-bold text-blue-800">
                          EMP ID: {employee.employeeId || 'N/A'}
                        </div>
                        <div className="text-left text-[11px] space-y-1 pt-2 border-t border-slate-100">
                          <p><span className="text-slate-500 font-semibold">Site:</span> <span className="font-bold">{employee.siteName || '—'}</span></p>
                          <p><span className="text-slate-500 font-semibold">DOJ:</span> <span className="font-semibold">{employee.dateOfJoining || '—'}</span></p>
                          <p><span className="text-slate-500 font-semibold">Blood Group:</span> <span className="font-bold text-rose-600">{employee.bloodGroup || 'O +ve'}</span></p>
                          <p><span className="text-slate-500 font-semibold">Mobile:</span> <span className="font-semibold">{employee.phone || '—'}</span></p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-500">Valid On Duty</span>
                      <div className="text-right">
                        {authSig && <img src={authSig} alt="Auth Sig" className="h-5 object-contain ml-auto" />}
                        <span className="font-bold text-slate-700">Authorized Signatory</span>
                      </div>
                    </div>
                  </div>

                  {/* BACK */}
                  <div className="w-72 rounded-2xl border-2 border-slate-700 overflow-hidden shadow-md bg-white flex flex-col justify-between">
                    <div>
                      <div className="bg-slate-800 text-white px-4 py-2.5 text-center">
                        <p className="text-[11px] font-bold uppercase tracking-wider">SK Facility Management Services</p>
                        <p className="text-[9px] text-slate-300">S.K. Enterprises</p>
                      </div>
                      <div className="p-4 text-[11px] space-y-2.5">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-500">Emergency Contact</p>
                          <p className="font-semibold text-slate-900">{employee.relativeName || employee.emergencyContactName || '—'} ({employee.relation || 'Family'})</p>
                          <p className="font-bold text-blue-700">{employee.emergencyContactPhone || employee.phone || '—'}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-500">Permanent Address</p>
                          <p className="text-slate-700 leading-snug">{employee.address || employee.localAddress || 'Pune, Maharashtra'}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-100 text-[10px]">
                          <p><span className="text-slate-500">UAN:</span> {employee.uanNumber || '—'}</p>
                          <p><span className="text-slate-500">ESIC:</span> {employee.esicNumber || '—'}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-900 leading-snug">
                          This card is the property of SK Enterprises. If found, please return to the nearest site office or HR department.
                        </div>
                      </div>
                    </div>
                    <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 text-center">
                      {empSig && <img src={empSig} alt="Emp Sig" className="h-6 object-contain mx-auto mb-0.5" />}
                      <p className="text-[10px] font-bold text-slate-700">Employee Signature</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 2: JOINING FORM */}
            {mode === 'joiningForm' && (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between border-b-2 border-blue-700 pb-3">
                  <div className="flex items-center gap-3">
                    <img src="/sk-logo.jpg" alt="SK Logo" className="h-10 object-contain" />
                    <div>
                      <h2 className="font-extrabold text-base text-blue-900">SK ENTERPRISES — FACILITY MANAGEMENT</h2>
                      <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">Employee Joining & Onboarding Form</p>
                    </div>
                  </div>
                  <div className="w-20 h-24 rounded-lg border border-slate-300 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                    {employee.photo ? (
                      <img src={employee.photo} alt={employee.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[10px] text-slate-400 font-semibold">PHOTO</span>
                    )}
                  </div>
                </div>

                {/* Section A */}
                <div>
                  <h4 className="bg-blue-50 text-blue-900 font-bold px-2.5 py-1 rounded border border-blue-100 mb-2">1. Personal & Employment Details</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 px-1">
                    <p><strong>Employee ID:</strong> {employee.employeeId || '—'}</p>
                    <p><strong>Full Name:</strong> {employee.name || '—'}</p>
                    <p><strong>Status:</strong> {employee.status || 'Active'}</p>
                    <p><strong>Site Name:</strong> {employee.siteName || '—'}</p>
                    <p><strong>Department:</strong> {employee.department || '—'}</p>
                    <p><strong>Designation:</strong> {employee.role || '—'}</p>
                    <p><strong>Date of Joining:</strong> {employee.dateOfJoining || '—'}</p>
                    <p><strong>Date of Birth:</strong> {employee.dob || '—'}</p>
                    <p><strong>Gender / Marital:</strong> {employee.gender || '—'} / {employee.maritalStatus || '—'}</p>
                    <p><strong>Blood Group:</strong> {employee.bloodGroup || '—'}</p>
                    <p><strong>Shift:</strong> {employee.shift || 'General'}</p>
                    <p><strong>Monthly Salary:</strong> ₹{Number(employee.monthlySalary || 0).toLocaleString()}</p>
                  </div>
                </div>

                {/* Section B */}
                <div>
                  <h4 className="bg-blue-50 text-blue-900 font-bold px-2.5 py-1 rounded border border-blue-100 mb-2">2. Contact & Address Details</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 px-1">
                    <p><strong>Mobile:</strong> {employee.phone || '—'}</p>
                    <p><strong>Email:</strong> {employee.email || '—'}</p>
                    <p className="sm:col-span-2"><strong>Permanent Address:</strong> {employee.address || '—'}</p>
                    <p className="sm:col-span-2"><strong>Local Address:</strong> {employee.localAddress || '—'}</p>
                  </div>
                </div>

                {/* Section C */}
                <div>
                  <h4 className="bg-blue-50 text-blue-900 font-bold px-2.5 py-1 rounded border border-blue-100 mb-2">3. Family, Nominee & Emergency Contact</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 px-1">
                    <p><strong>Father/Spouse:</strong> {employee.relativeName || employee.emergencyContactName || '—'}</p>
                    <p><strong>Relation:</strong> {employee.relation || '—'}</p>
                    <p><strong>Children:</strong> {employee.childrenCount ?? 0}</p>
                    <p><strong>Emergency Phone 1:</strong> {employee.emergencyContactPhone || '—'}</p>
                    <p><strong>Emergency Phone 2:</strong> {employee.emergencyContact2 || '—'}</p>
                    <p><strong>Nominee:</strong> {employee.nomineeName || '—'} ({employee.nomineeRelation || '—'})</p>
                  </div>
                </div>

                {/* Section D */}
                <div>
                  <h4 className="bg-blue-50 text-blue-900 font-bold px-2.5 py-1 rounded border border-blue-100 mb-2">4. Statutory & Bank Details</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 px-1">
                    <p><strong>Aadhaar No.:</strong> {employee.aadharNumber || '—'}</p>
                    <p><strong>PAN No.:</strong> {employee.panNumber || '—'}</p>
                    <p><strong>UAN No.:</strong> {employee.uanNumber || '—'}</p>
                    <p><strong>ESIC No.:</strong> {employee.esicNumber || '—'}</p>
                    <p><strong>Bank Name:</strong> {employee.bankName || '—'}</p>
                    <p><strong>Account No.:</strong> {employee.accountNumber || '—'}</p>
                    <p><strong>IFSC Code:</strong> {employee.ifscCode || '—'}</p>
                    <p><strong>Branch:</strong> {employee.branchName || '—'}</p>
                  </div>
                </div>

                {/* Section E */}
                <div>
                  <h4 className="bg-blue-50 text-blue-900 font-bold px-2.5 py-1 rounded border border-blue-100 mb-2">5. Uniform, Kit & KYC Checklist</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 px-1 mb-2">
                    <p><strong>Pant / Shirt / Cap:</strong> {employee.pantSize || '—'} / {employee.shirtSize || '—'} / {employee.capSize || '—'}</p>
                    <p><strong>ID Card Issued:</strong> {employee.idCardIssued ? 'Yes' : 'No'}</p>
                    <p><strong>Waistcoat / Apron:</strong> {employee.westcoatIssued ? 'Yes' : 'No'} / {employee.apronIssued ? 'Yes' : 'No'}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-1">
                    {Object.entries(DOC_LABELS).map(([k, label]) => {
                      const has = Boolean(employee.documents?.[k]?.uploaded);
                      return (
                        <span key={k} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold ${has ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                          {has && <CheckCircle2 className="w-3 h-3" />} {label}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-300 mt-4">
                  <div className="text-center">
                    <div className="h-14 border border-dashed border-slate-300 rounded flex items-center justify-center mb-1">
                      {empSig ? <img src={empSig} alt="Employee Sig" className="h-12 object-contain" /> : <span className="text-[10px] text-slate-400">No Signature</span>}
                    </div>
                    <p className="font-bold text-[11px]">Employee Signature</p>
                  </div>
                  <div className="text-center">
                    <div className="h-14 border border-dashed border-slate-300 rounded flex items-center justify-center mb-1">
                      {authSig ? <img src={authSig} alt="Authorized Sig" className="h-12 object-contain" /> : <span className="text-[10px] text-slate-400">Authorized Signatory</span>}
                    </div>
                    <p className="font-bold text-[11px]">Authorized Signatory (SK Enterprises)</p>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 3: EPF FORM 11 */}
            {mode === 'epfForm' && (
              <div className="space-y-4 text-xs">
                <div className="text-center border-b-2 border-slate-800 pb-3">
                  <p className="text-[11px] font-bold uppercase text-slate-600">Employees&apos; Provident Fund Organisation</p>
                  <h2 className="font-extrabold text-base text-slate-900">NEW FORM NO. 11 — DECLARATION FORM</h2>
                  <p className="text-[10px] text-slate-500">(To be retained by the Employer for future reference)</p>
                </div>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <tbody>
                    {[
                      ['1. Name of Member', epf.memberName || employee.name],
                      ['2. Father’s / Spouse’s Name', `${epf.fatherOrSpouseName || employee.relativeName || '—'} (${epf.relationType || employee.relation || 'Father'})`],
                      ['3. Date of Birth', epf.dob || employee.dob || '—'],
                      ['4. Gender', epf.gender || employee.gender || '—'],
                      ['5. Marital Status', epf.maritalStatus || employee.maritalStatus || '—'],
                      ['6. Email ID & Mobile No.', `${epf.email || employee.email || '—'} | ${epf.mobile || employee.phone || '—'}`],
                      ['7. Earlier a member of EPF Scheme, 1952?', epf.earlierEpf1952 || 'No'],
                      ['8. Earlier a member of EPS Scheme, 1995?', epf.earlierEps1995 || 'No'],
                      ['9. Previous UAN / PF Account No.', `${epf.prevUan || employee.uanNumber || '—'} / ${epf.prevPfNo || '—'}`],
                      ['10. International Worker', epf.internationalWorker || 'No'],
                      ['11. Bank Account No. & IFSC Code', `${epf.bankAccount || employee.accountNumber || '—'} | IFSC: ${epf.ifscCode || employee.ifscCode || '—'}`],
                      ['12. Aadhaar Number', epf.aadharNumber || employee.aadharNumber || '—'],
                      ['13. Permanent Account Number (PAN)', epf.panNumber || employee.panNumber || '—'],
                    ].map(([label, val]) => (
                      <tr key={label} className="border-b border-slate-300">
                        <td className="p-2 font-semibold bg-slate-50 w-1/2 border-r border-slate-300">{label}</td>
                        <td className="p-2 font-medium text-slate-900">{val || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] leading-relaxed">
                  <strong>UNDERTAKING:</strong> I hereby declare that the particulars given above are true and correct to the best of my knowledge and belief.
                </div>
                <div className="grid grid-cols-2 gap-6 pt-3">
                  <div>
                    <p><strong>Place:</strong> {epf.place || 'Pune'}</p>
                    <p><strong>Date:</strong> {epf.declarationDate || employee.dateOfJoining || new Date().toISOString().slice(0, 10)}</p>
                  </div>
                  <div className="text-center">
                    <div className="h-12 border border-dashed border-slate-300 rounded flex items-center justify-center mb-1">
                      {empSig ? <img src={empSig} alt="Signature" className="h-10 object-contain" /> : <span className="text-[10px] text-slate-400">Signature</span>}
                    </div>
                    <p className="font-bold text-[11px]">Signature of Member</p>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 4: KYC DOCUMENTS PRINT PREVIEW */}
            {mode === 'kycDocs' && (
              <div className="space-y-6 text-xs">
                <div className="flex items-center justify-between border-b-2 border-blue-700 pb-3">
                  <div className="flex items-center gap-3">
                    <img src="/sk-logo.jpg" alt="SK Logo" className="h-9 object-contain" />
                    <div>
                      <h2 className="font-extrabold text-sm text-blue-900">KYC DOCUMENTS DOSSIER</h2>
                      <p className="text-[11px] text-slate-600">
                        {employee.name} • ID: {employee.employeeId} • Site: {employee.siteName}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5" /> {docEntries.length} Document(s)
                  </span>
                </div>

                {docEntries.length === 0 ? (
                  <p className="text-center text-slate-500 py-8">No uploaded KYC documents available to preview.</p>
                ) : (
                  <div className="space-y-6">
                    {docEntries.map(([k, v], idx) => {
                      const url = v.url || v.fileUrl || '';
                      const isImg = url && (url.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url));
                      return (
                        <div key={k} className={`border border-slate-300 rounded-xl p-4 ${idx < docEntries.length - 1 ? 'print-page-break' : ''}`}>
                          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                            <div>
                              <h4 className="font-bold text-sm text-slate-900">{DOC_LABELS[k] || v.fileName || k}</h4>
                              <p className="text-[11px] text-slate-500">Employee: {employee.name} ({employee.employeeId})</p>
                            </div>
                            {url && (
                              <a href={url} target="_blank" rel="noreferrer" className="no-print inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline">
                                <ExternalLink className="w-3.5 h-3.5" /> Original File
                              </a>
                            )}
                          </div>
                          {isImg ? (
                            <img src={url} alt={DOC_LABELS[k] || k} className="max-h-[460px] w-auto mx-auto object-contain rounded border border-slate-200" />
                          ) : (
                            <div className="p-6 text-center bg-slate-50 rounded-lg border border-dashed border-slate-300">
                              <p className="font-semibold text-slate-700">{v.fileName || k}</p>
                              {url && <p className="text-[11px] text-blue-600 break-all mt-1">{url}</p>}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
