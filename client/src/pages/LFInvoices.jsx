import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { previewLFInvoice, downloadLFInvoice, shareLFInvoice } from '../utils/export';
import LFInvoiceEditor from './LFInvoiceEditor';

function money(n, currency = 'USD') {
  return `${currency} ${Number(n || 0).toFixed(2)}`;
}

export default function LFInvoices() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [previewHtml, setPreviewHtml] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [sharingId, setSharingId] = useState(null);

  const refresh = useCallback(() => {
    return api.getData().then(setData).catch((e) => setErr(e.message));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function onDelete(id) {
    if (!confirm('Delete this invoice?')) return;
    setBusy(id);
    try {
      await api.deleteInvoice(id);
      await refresh();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  }

  const handleDownload = async (inv) => {
    setDownloadingId(inv.id);
    try {
      await downloadLFInvoice(inv, inv.bankAccount);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleShare = async (inv) => {
    setSharingId(inv.id);
    try {
      await shareLFInvoice(inv, inv.bankAccount);
    } finally {
      setSharingId(null);
    }
  };

  const openEdit = (id) => {
    setEditingId(id);
    setShowModal(true);
  };

  // Only show LF (Ladina Freight) invoices - identified by LF- prefix
  const invoices = (data?.invoices || []).filter(inv =>
    inv.invoiceNo?.toUpperCase().startsWith('LF-')
  );
  const sorted = [...invoices].sort((a, b) => {
    if (a.status === 'draft' && b.status !== 'draft') return -1;
    if (a.status !== 'draft' && b.status === 'draft') return 1;
    return new Date(b.updatedAt) - new Date(a.updatedAt);
  });

  return (
    <div className="container">
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content large">
            <LFInvoiceEditor
              invoiceId={editingId}
              onClose={() => { setShowModal(false); setEditingId(null); }}
              onSaved={() => { setShowModal(false); setEditingId(null); refresh(); }}
              onPreview={(html) => setPreviewHtml(html)}
            />
          </div>
        </div>
      )}

      {previewHtml && (
        <div
          onClick={() => setPreviewHtml(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 3000,
            background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)',
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'flex-start', padding: '1rem', gap: '1rem',
            overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexShrink: 0, width: '100%', justifyContent: 'center' }}>
            <span style={{ color: '#fff', fontSize: '0.9rem', opacity: 0.8 }}>Preview Mode</span>
            <button
              onClick={() => setPreviewHtml(null)}
              style={{ background: '#fff', border: 'none', borderRadius: '12px', padding: '8px 20px', fontWeight: 700, cursor: 'pointer', color: '#1a1a1a', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}
            >
              ✕ Close
            </button>
          </div>
          <div
            style={{
              width: '210mm',
              maxWidth: '100%',
              transformOrigin: 'top center',
              transform: window.innerWidth < 794 ? `scale(${(window.innerWidth - 32) / 794})` : 'none',
              marginBottom: window.innerWidth < 794 ? `calc(297mm * ${(window.innerWidth - 32) / 794} - 297mm)` : '2rem',
            }}
          >
            <iframe
              onClick={(e) => e.stopPropagation()}
              srcDoc={previewHtml}
              style={{
                width: '210mm',
                minHeight: '297mm',
                border: 'none',
                borderRadius: '4px',
                boxShadow: '0 30px 90px rgba(0,0,0,0.4)',
                background: '#fff',
                display: 'block',
              }}
              title="LF Invoice Preview"
            />
          </div>
        </div>
      )}

      <header className="page-header">
        <div>
          <h1>LF Invoices</h1>
          <p className="muted">Ladina Freight Solutions Limited - invoices</p>
        </div>
        <button className="btn btn-primary" onClick={() => openEdit(null)}>+ New LF Invoice</button>
      </header>

      {err && <p className="error-box">{err}</p>}

      <section className="card">
        {invoices.length === 0 && !data ? (
          <div className="empty-state">
            <p className="muted">Loading invoices...</p>
          </div>
        ) : invoices.length === 0 ? (
          <div className="empty-state">
            <p className="muted">No invoices yet. Click '+ New LF Invoice' to create one.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr style={{ background: '#fcfcfc', borderBottom: '1px solid #eee' }}>
                  <th style={{ padding: '1.25rem' }}>#</th>
                  <th style={{ padding: '1.25rem' }}>Billed to</th>
                  <th style={{ padding: '1.25rem' }}>Total</th>
                  <th style={{ padding: '1.25rem' }}>Saved</th>
                  <th style={{ padding: '1.25rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((inv) => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid #f9f9f9', transition: 'background 0.2s' }}>
                    <td style={{ padding: '1rem', fontWeight: 'bold', background: 'var(--brand-soft)', color: 'var(--brand-dark)', textAlign: 'center', borderRight: '1px solid #eee' }}>
                      {inv.invoiceNo}
                      {inv.status === 'draft' && (
                        <span style={{ display: 'block', fontSize: '0.6rem', background: '#fef9c3', color: '#854d0e', borderRadius: '4px', padding: '1px 4px', marginTop: '2px', border: '1px solid #fde68a' }}>DRAFT</span>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}>{inv.billedTo}</td>
                    <td style={{ padding: '1rem', fontWeight: '600' }}>{money(inv.total, inv.currency)}</td>
                    <td style={{ padding: '1rem', fontSize: '0.78rem', color: '#888' }}>
                      {inv.updatedAt ? new Date(inv.updatedAt).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
                        <button className="btn btn-sm btn-ghost" onClick={() => openEdit(inv.id)} style={{ fontSize: '0.8rem' }}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          Edit
                        </button>

                        <button className="btn btn-sm btn-ghost" onClick={() => setPreviewHtml(previewLFInvoice(inv, inv.bankAccount))} style={{ fontSize: '0.8rem' }}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                          Preview
                        </button>

                        <button
                          disabled={downloadingId === inv.id}
                          onClick={() => handleDownload(inv)}
                          title="Download PDF"
                          className={`btn btn-pdf ${downloadingId === inv.id ? 'loading' : ''}`}
                          style={{ minWidth: downloadingId === inv.id ? '135px' : 'auto', gap: '8px' }}
                        >
                          {downloadingId === inv.id ? (
                            <>
                              <span className="spinner"></span>
                              Downloading...
                            </>
                          ) : (
                            <>
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                              PDF
                            </>
                          )}
                        </button>

                        <button
                          disabled={sharingId === inv.id}
                          onClick={() => handleShare(inv)}
                          title="Share via WhatsApp"
                          className={`btn btn-ghost btn-sm ${sharingId === inv.id ? 'loading' : ''}`}
                          style={{ gap: '6px', color: '#25D366', borderColor: '#25D366' }}
                        >
                          {sharingId === inv.id ? (
                            <><span className="spinner"></span> Sharing...</>
                          ) : (
                            <><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg> Share</>
                          )}
                        </button>

                        <button
                          disabled={busy === inv.id}
                          onClick={() => onDelete(inv.id)}
                          title="Delete"
                          className={`btn btn-delete ${busy === inv.id ? 'loading' : ''}`}
                        >
                          {busy === inv.id && <span className="spinner"></span>}
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
