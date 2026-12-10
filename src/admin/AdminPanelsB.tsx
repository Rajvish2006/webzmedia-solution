import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { BlogPost, PortfolioProject, Testimonial } from '../types';
import { ImageUploadField } from './ImageUploadField';

// ---------------- Blog Posts Panel ----------------
export function BlogsPanel() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [editing, setEditing] = useState<Partial<BlogPost> | null>(null);
  const [tagsText, setTagsText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.getBlogs(true).then(setPosts);
  };

  useEffect(() => {
    load();
  }, []);

  const startNew = () => {
    setError('');
    setEditing({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      featuredImage: '',
      author: 'Arjun Chatterjee',
      category: 'SEO Strategy',
      status: 'published',
      seo: { metaTitle: '', metaDescription: '', keywords: '' },
    });
    setTagsText('');
  };

  const startEdit = (post: BlogPost) => {
    setError('');
    setEditing(post);
    setTagsText((post.tags || []).join(', '));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setSaving(true);
    const payload = {
      ...editing,
      tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing.id) {
        await api.updateBlog(editing.id, payload);
      } else {
        await api.createBlog(payload);
      }
      setEditing(null);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await api.deleteBlog(id);
    load();
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="rounded-xl border border-emerald-200 bg-[#E7F6EC] p-6 space-y-4 max-w-3xl">
        <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
          <h2 className="font-display text-lg font-bold text-[#0B291C]">
            {editing.id ? 'Edit Blog Post' : 'Create Blog Post'}
          </h2>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="text-xs font-medium text-[#3E6B53] hover:text-[#0B291C] cursor-pointer"
          >
            Cancel
          </button>
        </div>

        {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Article Title *</label>
            <input
              type="text"
              required
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">URL Slug</label>
            <input
              type="text"
              value={editing.slug || ''}
              onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
              placeholder="auto-generated-from-title"
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Category *</label>
            <input
              type="text"
              required
              value={editing.category || ''}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Author *</label>
            <input
              type="text"
              required
              value={editing.author || ''}
              onChange={(e) => setEditing({ ...editing, author: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Publication Status</label>
            <select
              value={editing.status || 'published'}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as 'published' | 'draft' })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B291C] mb-1">Excerpt / Summary *</label>
          <textarea
            rows={2}
            required
            value={editing.excerpt || ''}
            onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B291C] mb-1">Article Content *</label>
          <textarea
            rows={8}
            required
            value={editing.content || ''}
            onChange={(e) => setEditing({ ...editing, content: e.target.value })}
            placeholder="Separate paragraphs with blank lines..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
          />
        </div>

        <ImageUploadField
          label="Featured Thumbnail"
          value={editing.featuredImage || ''}
          onChange={(url) => setEditing({ ...editing, featuredImage: url })}
        />

        <div>
          <label className="block text-xs font-semibold text-[#0B291C] mb-1">Tags (comma-separated)</label>
          <input
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Local SEO, Kolkata, Google Ads"
            className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-emerald-200">
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">SEO Meta Title</label>
            <input
              type="text"
              value={editing.seo?.metaTitle || ''}
              onChange={(e) => setEditing({ ...editing, seo: { ...editing.seo, metaTitle: e.target.value } })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">SEO Meta Description</label>
            <input
              type="text"
              value={editing.seo?.metaDescription || ''}
              onChange={(e) => setEditing({ ...editing, seo: { ...editing.seo, metaDescription: e.target.value } })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Blog Post'}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Blog Post</span>
        </button>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-[#E7F6EC] overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#DCFCE7] text-xs font-semibold text-[#0B291C] border-b border-emerald-200">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Published</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-200/70">
            {posts.map((post) => (
              <tr key={post.id} className="hover:bg-[#DCFCE7]/60">
                <td className="px-4 py-3">
                  <div className="font-semibold text-[#0B291C]">{post.title}</div>
                  <div className="text-xs text-[#3E6B53]">By {post.author}</div>
                </td>
                <td className="px-4 py-3 text-xs text-[#28523D]">{post.category}</td>
                <td className="px-4 py-3 text-xs capitalize text-[#28523D]">{post.status}</td>
                <td className="px-4 py-3 text-xs text-[#3E6B53] tabular-nums">
                  {new Date(post.publishedAt).toLocaleDateString('en-IN')}
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button type="button" onClick={() => startEdit(post)} className="p-1.5 text-[#3E6B53] hover:text-[#16A34A] cursor-pointer">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(post.id)} className="p-1.5 text-[#3E6B53] hover:text-red-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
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

// ---------------- Portfolio Panel ----------------
export function PortfolioPanel() {
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [editing, setEditing] = useState<Partial<PortfolioProject> | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.getPortfolio(true).then(setProjects);
  };

  useEffect(() => {
    load();
  }, []);

  const startNew = () => {
    setError('');
    setEditing({
      title: '',
      slug: '',
      category: 'Website Design & Development',
      clientName: '',
      description: '',
      outcomeMetric: '',
      thumbnail: '',
      projectUrl: '',
      status: 'active',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...editing,
        projectImages: editing.thumbnail ? [editing.thumbnail] : [],
      };
      if (editing.id) {
        await api.updatePortfolio(editing.id, payload);
      } else {
        await api.createPortfolio(payload);
      }
      setEditing(null);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await api.deletePortfolio(id);
    load();
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="rounded-xl border border-emerald-200 bg-[#E7F6EC] p-6 space-y-4 max-w-2xl">
        <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
          <h2 className="font-display text-lg font-bold text-[#0B291C]">
            {editing.id ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
          </h2>
          <button type="button" onClick={() => setEditing(null)} className="text-xs font-medium text-[#3E6B53] hover:text-[#0B291C] cursor-pointer">
            Cancel
          </button>
        </div>

        {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Project Title *</label>
            <input
              type="text"
              required
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Category *</label>
            <input
              type="text"
              required
              value={editing.category || ''}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Client Name</label>
            <input
              type="text"
              value={editing.clientName || ''}
              onChange={(e) => setEditing({ ...editing, clientName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Outcome Metric</label>
            <input
              type="text"
              value={editing.outcomeMetric || ''}
              onChange={(e) => setEditing({ ...editing, outcomeMetric: e.target.value })}
              placeholder="e.g. +140% Inbound Leads in 6 Months"
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B291C] mb-1">Project Description *</label>
          <textarea
            rows={4}
            required
            value={editing.description || ''}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
          />
        </div>

        <ImageUploadField
          label="Project Thumbnail"
          value={editing.thumbnail || ''}
          onChange={(url) => setEditing({ ...editing, thumbnail: url })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Live Website URL</label>
            <input
              type="url"
              value={editing.projectUrl || ''}
              onChange={(e) => setEditing({ ...editing, projectUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Status</label>
            <select
              value={editing.status || 'active'}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as 'active' | 'inactive' })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Project'}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Project</span>
        </button>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-[#E7F6EC] overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#DCFCE7] text-xs font-semibold text-[#0B291C] border-b border-emerald-200">
            <tr>
              <th className="px-4 py-3">Project</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Outcome</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-200/70">
            {projects.map((p) => (
              <tr key={p.id} className="hover:bg-[#DCFCE7]/60">
                <td className="px-4 py-3 font-semibold text-[#0B291C]">{p.title}</td>
                <td className="px-4 py-3 text-xs text-[#28523D]">{p.category}</td>
                <td className="px-4 py-3 text-xs text-[#16A34A]">{p.outcomeMetric || '—'}</td>
                <td className="px-4 py-3 text-xs capitalize text-[#28523D]">{p.status}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button type="button" onClick={() => setEditing(p)} className="p-1.5 text-[#3E6B53] hover:text-[#16A34A] cursor-pointer">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(p.id)} className="p-1.5 text-[#3E6B53] hover:text-red-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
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

// ---------------- Testimonials Panel ----------------
export function TestimonialsPanel() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [editing, setEditing] = useState<Partial<Testimonial> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.getTestimonials(true).then(setItems);
  };

  useEffect(() => {
    load();
  }, []);

  const startNew = () => {
    setEditing({
      customerName: '',
      role: 'Founder',
      companyName: '',
      profileImage: '',
      review: '',
      rating: 5,
      status: 'active',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await api.updateTestimonial(editing.id, editing);
      } else {
        await api.createTestimonial(editing);
      }
      setEditing(null);
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await api.deleteTestimonial(id);
    load();
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="rounded-xl border border-emerald-200 bg-[#E7F6EC] p-6 space-y-4 max-w-xl">
        <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
          <h2 className="font-display text-lg font-bold text-[#0B291C]">
            {editing.id ? 'Edit Testimonial' : 'Add Testimonial'}
          </h2>
          <button type="button" onClick={() => setEditing(null)} className="text-xs font-medium text-[#3E6B53] hover:text-[#0B291C] cursor-pointer">
            Cancel
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Customer Name *</label>
            <input
              type="text"
              required
              value={editing.customerName || ''}
              onChange={(e) => setEditing({ ...editing, customerName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Role</label>
            <input
              type="text"
              value={editing.role || ''}
              onChange={(e) => setEditing({ ...editing, role: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Company Name *</label>
            <input
              type="text"
              required
              value={editing.companyName || ''}
              onChange={(e) => setEditing({ ...editing, companyName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B291C] mb-1">Star Rating</label>
            <select
              value={editing.rating ?? 5}
              onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>{r} Stars</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B291C] mb-1">Client Review *</label>
          <textarea
            rows={4}
            required
            value={editing.review || ''}
            onChange={(e) => setEditing({ ...editing, review: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418]"
          />
        </div>

        <ImageUploadField
          label="Profile Photo (Optional)"
          value={editing.profileImage || ''}
          onChange={(url) => setEditing({ ...editing, profileImage: url })}
        />

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Testimonial'}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Testimonial</span>
        </button>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-[#E7F6EC] overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#DCFCE7] text-xs font-semibold text-[#0B291C] border-b border-emerald-200">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Review Excerpt</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-200/70">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-[#DCFCE7]/60">
                <td className="px-4 py-3">
                  <div className="font-semibold text-[#0B291C]">{item.customerName}</div>
                  <div className="text-xs text-[#3E6B53]">{item.companyName}</div>
                </td>
                <td className="px-4 py-3 text-xs text-[#28523D] max-w-md truncate">{item.review}</td>
                <td className="px-4 py-3 text-xs font-mono tabular-nums text-[#0B291C]">{item.rating}/5</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button type="button" onClick={() => setEditing(item)} className="p-1.5 text-[#3E6B53] hover:text-[#16A34A] cursor-pointer">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(item.id)} className="p-1.5 text-[#3E6B53] hover:text-red-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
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
