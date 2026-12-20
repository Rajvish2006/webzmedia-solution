import React, { useEffect, useState } from 'react';
import { Eye, Mail, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { DashboardStats, Enquiry, PricingPackage, Service } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { ImageUploadField } from './ImageUploadField';

// ---------------- Overview Panel ----------------
export function OverviewPanel({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getDashboardStats()
      .then(setStats)
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl border border-emerald-200 bg-[#EBF8F0] animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
        {error}
      </div>
    );
  }

  if (!stats) return null;

  const cards = [
    { label: 'Total Enquiries', value: stats.totalEnquiries, tab: 'enquiries' },
    { label: 'New Enquiries', value: stats.newEnquiries, tab: 'enquiries' },
    { label: 'Services', value: stats.totalServices, tab: 'services' },
    { label: 'Pricing Packages', value: stats.totalPricingPackages, tab: 'pricing' },
    { label: 'Blog Posts', value: stats.totalBlogs, tab: 'blogs' },
    { label: 'Portfolio Projects', value: stats.totalPortfolio, tab: 'portfolio' },
    { label: 'Testimonials', value: stats.totalTestimonials, tab: 'testimonials' },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onNavigate(c.tab)}
            className="text-left rounded-xl border border-emerald-200 bg-[#EBF8F0] p-5 hover:border-[#16A34A] transition-colors cursor-pointer"
          >
            <div className="text-xs font-medium text-[#47765E]">{c.label}</div>
            <div className="mt-2 font-display text-3xl font-bold text-[#143B28] tabular-nums">
              {c.value}
            </div>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] overflow-hidden">
        <div className="px-6 py-4 border-b border-emerald-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#143B28]">Recent Enquiries</h2>
          <button
            type="button"
            onClick={() => onNavigate('enquiries')}
            className="text-xs font-semibold text-[#16A34A] hover:underline cursor-pointer"
          >
            View All
          </button>
        </div>
        {stats.recentEnquiries.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#47765E]">
            No enquiries submitted yet. Enquiries sent via the website contact or enquiry form will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#D9F3E3] text-xs font-semibold text-[#143B28] border-b border-emerald-200">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-200/70">
                {stats.recentEnquiries.map((enq) => (
                  <tr key={enq.id} className="hover:bg-[#D9F3E3]/60">
                    <td className="px-4 py-3 font-mono text-xs text-[#16A34A]">{enq.enquiryCode}</td>
                    <td className="px-4 py-3 font-medium text-[#143B28]">{enq.name}</td>
                    <td className="px-4 py-3 text-[#2F5E46]">{enq.service}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#143B28]">{enq.status}</td>
                    <td className="px-4 py-3 text-right text-xs text-[#47765E] tabular-nums">
                      {new Date(enq.createdAt).toLocaleDateString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- Enquiries Panel ----------------
const ENQUIRY_STATUSES: Enquiry['status'][] = ['New', 'Contacted', 'In Progress', 'Converted', 'Rejected'];

export function EnquiriesPanel() {
  const [items, setItems] = useState<Enquiry[]>([]);
  const [filter, setFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<Enquiry['status']>('New');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Enquiry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [replySubject, setReplySubject] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [replying, setReplying] = useState(false);
  const [replyStatus, setReplyStatus] = useState('');
  const [replyError, setReplyError] = useState('');

  const load = () => {
    setLoading(true);
    setLoadError('');
    api
      .getEnquiries()
      .then(setItems)
      .catch((err) => setLoadError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openEnquiry = (enq: Enquiry) => {
    setSelected(enq);
    setStatus(enq.status);
    setNotes(enq.adminNotes || '');
    setActionError('');
    setActionMessage('');
    setReplySubject(`Re: ${enq.service} (${enq.enquiryCode})`);
    setReplyMessage('');
    setReplyStatus('');
    setReplyError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setActionError('');
    setActionMessage('');
    try {
      const updated = await api.updateEnquiry(selected.id, { status, adminNotes: notes });
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      setSelected(updated);
      setActionMessage('Enquiry updated successfully.');
    } catch (err) {
      setActionError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setReplying(true);
    setReplyStatus('');
    setReplyError('');
    try {
      const res = await api.replyToEnquiry(selected.id, {
        subject: replySubject,
        message: replyMessage,
      });
      setReplyStatus(res.message);
      setReplyMessage('');
      if (res.enquiry) {
        setItems((prev) => prev.map((it) => (it.id === res.enquiry.id ? res.enquiry : it)));
        setSelected(res.enquiry);
        setStatus(res.enquiry.status);
        setNotes(res.enquiry.adminNotes || '');
      }
    } catch (err) {
      setReplyError(extractErrorMessage(err));
    } finally {
      setReplying(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError('');
    try {
      await api.deleteEnquiry(deleteTarget.id);
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) {
        setSelected(null);
        setNotes('');
        setReplySubject('');
        setReplyMessage('');
        setReplyStatus('');
        setReplyError('');
      }
      setActionMessage(`Deleted enquiry ${deleteTarget.enquiryCode}.`);
      setDeleteTarget(null);
    } catch (err) {
      setActionError(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = items.filter((e) => {
    if (filter !== 'All' && e.status !== filter) return false;
    if (!q) return true;
    return (
      e.name.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      e.phone.toLowerCase().includes(q) ||
      e.service.toLowerCase().includes(q) ||
      e.enquiryCode.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Enquiry"
        description={`Are you sure you want to permanently delete enquiry ${deleteTarget?.enquiryCode || ''} from ${deleteTarget?.name || ''}?`}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {loadError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {loadError}
        </div>
      )}
      {actionMessage && !selected && (
        <div role="status" className="rounded-lg border border-emerald-300 bg-[#D9F3E3] px-4 py-2.5 text-xs text-[#143B28]">
          {actionMessage}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter enquiries by status">
          {['All', ...ENQUIRY_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                filter === st
                  ? 'bg-[#143B28] text-[#ECFDF5] border-[#143B28]'
                  : 'bg-[#EBF8F0] text-[#143B28] border-emerald-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#47765E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search enquiries"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, code..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-emerald-200 bg-[#EBF8F0] overflow-hidden">
          {loading ? (
            <div className="p-8 text-sm text-[#47765E]">Loading enquiries...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#47765E]">No enquiries in this status.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#D9F3E3] text-xs font-semibold text-[#143B28] border-b border-emerald-200">
                  <tr>
                    <th className="px-4 py-3">Lead</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-200/70">
                  {filtered.map((enq) => (
                    <tr
                      key={enq.id}
                      tabIndex={0}
                      onClick={() => openEnquiry(enq)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openEnquiry(enq);
                        }
                      }}
                      className={`cursor-pointer hover:bg-[#D9F3E3]/60 focus:outline-none focus:bg-[#D9F3E3] ${
                        selected?.id === enq.id ? 'bg-[#D9F3E3]' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#143B28]">{enq.name}</div>
                        <div className="text-xs text-[#47765E]">{enq.phone} · {enq.enquiryCode}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#2F5E46]">{enq.service}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#16A34A]">{enq.status}</td>
                      <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEnquiry(enq);
                          }}
                          className="p-1.5 text-[#47765E] hover:text-[#16A34A] cursor-pointer"
                          title="View enquiry"
                          aria-label={`View enquiry from ${enq.name}`}
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(enq);
                          }}
                          className="p-1.5 text-[#47765E] hover:text-red-600 cursor-pointer"
                          title="Delete enquiry"
                          aria-label={`Delete enquiry from ${enq.name}`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          {selected ? (
            <>
            <form onSubmit={handleSave} className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
                <div>
                  <span className="font-mono text-xs text-[#16A34A]">{selected.enquiryCode}</span>
                  <h3 className="font-display text-lg font-bold text-[#143B28]">{selected.name}</h3>
                </div>
                <span className="text-xs text-[#47765E] tabular-nums">
                  {new Date(selected.createdAt).toLocaleString('en-IN')}
                </span>
              </div>

              <div className="text-xs space-y-1.5 text-[#2F5E46]">
                <div><strong>Email:</strong> {selected.email}</div>
                <div><strong>Phone:</strong> {selected.phone}</div>
                <div><strong>Company:</strong> {selected.company || '—'}</div>
                <div><strong>Service:</strong> {selected.service}</div>
                <div><strong>Budget:</strong> {selected.budget}</div>
              </div>

              <div className="rounded-lg bg-[#F6FCF8] border border-emerald-200 p-3.5 text-sm text-[#143B28] leading-relaxed">
                {selected.message}
              </div>

              {actionMessage && (
                <div role="status" className="rounded-lg bg-[#D9F3E3] border border-emerald-300 px-3 py-2 text-xs text-[#143B28]">
                  {actionMessage}
                </div>
              )}
              {actionError && (
                <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                  {actionError}
                </div>
              )}

              <div>
                <label htmlFor="enquiry-status-select" className="block text-xs font-semibold text-[#143B28] mb-1">
                  Status
                </label>
                <select
                  id="enquiry-status-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Enquiry['status'])}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
                >
                  {ENQUIRY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="enquiry-admin-notes" className="block text-xs font-semibold text-[#143B28] mb-1">
                  Admin Notes
                </label>
                <textarea
                  id="enquiry-admin-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Call summary, follow-up date, quote sent..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
              >
                {saving ? 'Saving...' : 'Update Enquiry'}
              </button>
            </form>

            <form onSubmit={handleSendReply} className="mt-4 rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#143B28]">
                <Mail className="w-4 h-4 text-[#16A34A]" />
                <span>Send Email Reply to {selected.email}</span>
              </div>
              {replyStatus && (
                <div className="rounded-lg bg-[#D9F3E3] border border-emerald-300 px-3 py-2 text-xs text-[#143B28]">
                  {replyStatus}
                </div>
              )}
              {replyError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                  {replyError}
                </div>
              )}
              <input
                type="text"
                required
                aria-label="Reply email subject"
                value={replySubject}
                onChange={(e) => setReplySubject(e.target.value)}
                placeholder="Email Subject"
                className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
              <textarea
                rows={3}
                required
                aria-label="Reply email message"
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Write a direct email response or quote summary..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
              <button
                type="submit"
                disabled={replying}
                className="inline-flex items-center justify-center gap-1.5 w-full py-2 text-xs font-semibold text-[#ECFDF5] bg-[#15593D] hover:bg-[#16A34A] rounded-lg cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{replying ? 'Sending Email...' : 'Send Reply Email'}</span>
              </button>
            </form>
            </>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-8 text-center text-sm text-[#47765E]">
              Select an enquiry from the list to review details and update follow-up notes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------- Services Panel ----------------
export function ServicesPanel() {
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [featuresText, setFeaturesText] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setListError('');
    api
      .getServices(true)
      .then(setServices)
      .catch((err) => setListError(extractErrorMessage(err)));
  };

  useEffect(() => {
    load();
  }, []);

  const startNew = () => {
    setError('');
    setStatusMessage('');
    setEditing({
      title: '',
      slug: '',
      shortDescription: '',
      description: '',
      icon: 'Globe',
      image: '',
      status: 'active',
      order: services.length + 1,
      seo: { metaTitle: '', metaDescription: '', keywords: '' },
    });
    setFeaturesText('');
    setDeliverablesText('');
  };

  const startEdit = (srv: Service) => {
    setError('');
    setStatusMessage('');
    setEditing(srv);
    setFeaturesText((srv.features || []).join('\n'));
    setDeliverablesText((srv.deliverables || []).join('\n'));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setSaving(true);
    const payload: Partial<Service> = {
      ...editing,
      features: featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
      deliverables: deliverablesText.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing.id) {
        await api.updateService(editing.id, payload);
        setStatusMessage('Service updated successfully.');
      } else {
        await api.createService(payload);
        setStatusMessage('Service created successfully.');
      }
      setEditing(null);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setListError('');
    try {
      await api.deleteService(deleteTarget.id);
      setStatusMessage(`Deleted service "${deleteTarget.title}".`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      setListError(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-4 max-w-3xl">
        <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
          <h2 className="font-display text-lg font-bold text-[#143B28]">
            {editing.id ? 'Edit Service' : 'Add New Service'}
          </h2>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="text-xs font-medium text-[#47765E] hover:text-[#143B28] cursor-pointer"
          >
            Cancel
          </button>
        </div>

        {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Service Title *</label>
            <input
              type="text"
              required
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">URL Slug</label>
            <input
              type="text"
              value={editing.slug || ''}
              onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
              placeholder="auto-generated-from-title"
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Icon Name</label>
            <select
              value={editing.icon || 'Globe'}
              onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            >
              {['Layout', 'ShoppingBag', 'Search', 'Share2', 'Target', 'Megaphone', 'PenTool', 'Compass', 'FileText', 'ShieldCheck', 'MousePointerClick', 'Globe', 'MessageCircle', 'Smartphone', 'Bot', 'Mail', 'Palette', 'SlidersHorizontal'].map((ic) => (
                <option key={ic} value={ic}>{ic}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Status &amp; Display Order</label>
            <div className="flex gap-2">
              <select
                value={editing.status || 'active'}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as 'active' | 'inactive' })}
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <input
                type="number"
                value={editing.order ?? 0}
                onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
                className="w-20 px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] tabular-nums"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143B28] mb-1">Short Description *</label>
          <textarea
            rows={2}
            required
            value={editing.shortDescription || ''}
            onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143B28] mb-1">Full Description *</label>
          <textarea
            rows={5}
            required
            value={editing.description || ''}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>

        <ImageUploadField
          label="Service Featured Image"
          value={editing.image || ''}
          onChange={(url) => setEditing({ ...editing, image: url })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Features (one per line)</label>
            <textarea
              rows={4}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Deliverables (one per line)</label>
            <textarea
              rows={4}
              value={deliverablesText}
              onChange={(e) => setDeliverablesText(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-emerald-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">SEO Meta Title</label>
            <input
              type="text"
              value={editing.seo?.metaTitle || ''}
              onChange={(e) =>
                setEditing({ ...editing, seo: { ...editing.seo, metaTitle: e.target.value } })
              }
              className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">SEO Meta Description</label>
            <input
              type="text"
              value={editing.seo?.metaDescription || ''}
              onChange={(e) =>
                setEditing({ ...editing, seo: { ...editing.seo, metaDescription: e.target.value } })
              }
              className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Service'}
        </button>
      </form>
    );
  }

  const q = search.trim().toLowerCase();
  const visibleServices = q
    ? services.filter(
        (srv) =>
          srv.title.toLowerCase().includes(q) ||
          srv.slug.toLowerCase().includes(q)
      )
    : services;

  return (
    <div className="space-y-4">
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Service"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title || ''}"?`}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {listError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {listError}
        </div>
      )}
      {statusMessage && (
        <div role="status" className="rounded-lg border border-emerald-300 bg-[#D9F3E3] px-4 py-2.5 text-xs text-[#143B28]">
          {statusMessage}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#47765E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search services"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Service</span>
        </button>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#D9F3E3] text-xs font-semibold text-[#143B28] border-b border-emerald-200">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-200/70">
            {visibleServices.map((srv) => (
              <tr key={srv.id} className="hover:bg-[#D9F3E3]/60">
                <td className="px-4 py-3 font-mono text-xs text-[#47765E] tabular-nums">{srv.order}</td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-[#143B28]">{srv.title}</div>
                  <div className="text-xs text-[#47765E]">/{srv.slug}</div>
                </td>
                <td className="px-4 py-3 text-xs font-medium capitalize text-[#2F5E46]">{srv.status}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => startEdit(srv)}
                    className="p-1.5 text-[#47765E] hover:text-[#16A34A] cursor-pointer"
                    title="Edit service"
                    aria-label={`Edit service ${srv.title}`}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(srv)}
                    className="p-1.5 text-[#47765E] hover:text-red-600 cursor-pointer"
                    title="Delete service"
                    aria-label={`Delete service ${srv.title}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- Pricing Panel ----------------
const PRICING_CATEGORIES = [
  'Website Development',
  'SEO Services',
  'Social Media Marketing',
  'E-commerce Development',
  'Digital Marketing Packages',
  'Meta & WhatsApp Marketing',
  'Email Services',
];

export function PricingPanel() {
  const [packages, setPackages] = useState<PricingPackage[]>([]);
  const [editing, setEditing] = useState<Partial<PricingPackage> | null>(null);
  const [featuresText, setFeaturesText] = useState('');
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PricingPackage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setListError('');
    api
      .getPricing(true)
      .then(setPackages)
      .catch((err) => setListError(extractErrorMessage(err)));
  };

  useEffect(() => {
    load();
  }, []);

  const startNew = () => {
    setError('');
    setStatusMessage('');
    setEditing({
      title: '',
      category: PRICING_CATEGORIES[0],
      price: 15000,
      discountedPrice: null,
      currency: 'INR',
      duration: 'One-Time',
      description: '',
      isPopular: false,
      status: 'active',
      order: packages.length + 1,
    });
    setFeaturesText('');
  };

  const startEdit = (pkg: PricingPackage) => {
    setError('');
    setStatusMessage('');
    setEditing(pkg);
    setFeaturesText((pkg.features || []).join('\n'));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setSaving(true);
    const payload = {
      ...editing,
      features: featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing.id) {
        await api.updatePricing(editing.id, payload);
        setStatusMessage('Pricing package updated.');
      } else {
        await api.createPricing(payload);
        setStatusMessage('Pricing package created.');
      }
      setEditing(null);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setListError('');
    try {
      await api.deletePricing(deleteTarget.id);
      setStatusMessage(`Deleted package "${deleteTarget.title}".`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      setListError(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-4 max-w-2xl">
        <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
          <h2 className="font-display text-lg font-bold text-[#143B28]">
            {editing.id ? 'Edit Pricing Package' : 'Add Pricing Package'}
          </h2>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="text-xs font-medium text-[#47765E] hover:text-[#143B28] cursor-pointer"
          >
            Cancel
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Package Name *</label>
            <input
              type="text"
              required
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Category *</label>
            <select
              value={editing.category || PRICING_CATEGORIES[0]}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            >
              {PRICING_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Regular Price (INR) *</label>
            <input
              type="number"
              required
              min={0}
              value={editing.price ?? 0}
              onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Discounted Price (Optional)</label>
            <input
              type="number"
              min={0}
              value={editing.discountedPrice ?? ''}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  discountedPrice: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Billing Duration *</label>
            <input
              type="text"
              required
              value={editing.duration || ''}
              onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
              placeholder="Per Month / One-Time"
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Status</label>
            <select
              value={editing.status || 'active'}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as 'active' | 'inactive' })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143B28] mb-1">Package Description</label>
          <textarea
            rows={2}
            value={editing.description || ''}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143B28] mb-1">Included Features (one per line)</label>
          <textarea
            rows={5}
            value={featuresText}
            onChange={(e) => setFeaturesText(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#143B28]">
          <input
            type="checkbox"
            checked={Boolean(editing.isPopular)}
            onChange={(e) => setEditing({ ...editing, isPopular: e.target.checked })}
          />
          <span>Highlight as Recommended Package</span>
        </label>

        <div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Package'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Pricing Package"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title || ''}"?`}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {listError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {listError}
        </div>
      )}
      {statusMessage && (
        <div role="status" className="rounded-lg border border-emerald-300 bg-[#D9F3E3] px-4 py-2.5 text-xs text-[#143B28]">
          {statusMessage}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Package</span>
        </button>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#D9F3E3] text-xs font-semibold text-[#143B28] border-b border-emerald-200">
            <tr>
              <th className="px-4 py-3">Package</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-200/70">
            {packages.map((pkg) => (
              <tr key={pkg.id} className="hover:bg-[#D9F3E3]/60">
                <td className="px-4 py-3 font-semibold text-[#143B28]">{pkg.title}</td>
                <td className="px-4 py-3 text-xs text-[#2F5E46]">{pkg.category}</td>
                <td className="px-4 py-3 text-xs tabular-nums">
                  <span className="font-semibold text-[#143B28]">
                    ₹{(pkg.discountedPrice ?? pkg.price).toLocaleString('en-IN')}
                  </span>{' '}
                  <span className="text-[#47765E]">/ {pkg.duration}</span>
                </td>
                <td className="px-4 py-3 text-xs capitalize text-[#2F5E46]">{pkg.status}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => startEdit(pkg)}
                    className="p-1.5 text-[#47765E] hover:text-[#16A34A] cursor-pointer"
                    title="Edit package"
                    aria-label={`Edit package ${pkg.title}`}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(pkg)}
                    className="p-1.5 text-[#47765E] hover:text-red-600 cursor-pointer"
                    title="Delete package"
                    aria-label={`Delete package ${pkg.title}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
