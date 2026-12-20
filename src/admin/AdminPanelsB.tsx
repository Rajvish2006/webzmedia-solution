import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { BlogPost, PortfolioProject, Testimonial } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { ImageUploadField } from './ImageUploadField';

// ---------------- Blog Posts Panel ----------------
export function BlogsPanel() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [editing, setEditing] = useState<Partial<BlogPost> | null>(null);
  const [tagsText, setTagsText] = useState('');
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setListError('');
    api
      .getBlogs(true)
      .then(setPosts)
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
    setStatusMessage('');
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
        setStatusMessage('Blog post updated.');
      } else {
        await api.createBlog(payload);
        setStatusMessage('Blog post created.');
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
      await api.deleteBlog(deleteTarget.id);
      setStatusMessage(`Deleted blog post "${deleteTarget.title}".`);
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
            {editing.id ? 'Edit Blog Post' : 'Create Blog Post'}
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
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Article Title *</label>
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
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Category *</label>
            <input
              type="text"
              required
              value={editing.category || ''}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Author *</label>
            <input
              type="text"
              required
              value={editing.author || ''}
              onChange={(e) => setEditing({ ...editing, author: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Publication Status</label>
            <select
              value={editing.status || 'published'}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as 'published' | 'draft' })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143B28] mb-1">Excerpt / Summary *</label>
          <textarea
            rows={2}
            required
            value={editing.excerpt || ''}
            onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143B28] mb-1">Article Content *</label>
          <textarea
            rows={8}
            required
            value={editing.content || ''}
            onChange={(e) => setEditing({ ...editing, content: e.target.value })}
            placeholder="Separate paragraphs with blank lines..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>

        <ImageUploadField
          label="Featured Thumbnail"
          value={editing.featuredImage || ''}
          onChange={(url) => setEditing({ ...editing, featuredImage: url })}
        />

        <div>
          <label className="block text-xs font-semibold text-[#143B28] mb-1">Tags (comma-separated)</label>
          <input
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Local SEO, Kolkata, Google Ads"
            className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-emerald-200">
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">SEO Meta Title</label>
            <input
              type="text"
              value={editing.seo?.metaTitle || ''}
              onChange={(e) => setEditing({ ...editing, seo: { ...editing.seo, metaTitle: e.target.value } })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">SEO Meta Description</label>
            <input
              type="text"
              value={editing.seo?.metaDescription || ''}
              onChange={(e) => setEditing({ ...editing, seo: { ...editing.seo, metaDescription: e.target.value } })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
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
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Blog Post"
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
          <span>New Blog Post</span>
        </button>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#D9F3E3] text-xs font-semibold text-[#143B28] border-b border-emerald-200">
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
              <tr key={post.id} className="hover:bg-[#D9F3E3]/60">
                <td className="px-4 py-3">
                  <div className="font-semibold text-[#143B28]">{post.title}</div>
                  <div className="text-xs text-[#47765E]">By {post.author}</div>
                </td>
                <td className="px-4 py-3 text-xs text-[#2F5E46]">{post.category}</td>
                <td className="px-4 py-3 text-xs capitalize text-[#2F5E46]">{post.status}</td>
                <td className="px-4 py-3 text-xs text-[#47765E] tabular-nums">
                  {new Date(post.publishedAt).toLocaleDateString('en-IN')}
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => startEdit(post)}
                    className="p-1.5 text-[#47765E] hover:text-[#16A34A] cursor-pointer"
                    title="Edit blog post"
                    aria-label={`Edit blog post ${post.title}`}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(post)}
                    className="p-1.5 text-[#47765E] hover:text-red-600 cursor-pointer"
                    title="Delete blog post"
                    aria-label={`Delete blog post ${post.title}`}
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

// ---------------- Portfolio Panel ----------------
export function PortfolioPanel() {
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [editing, setEditing] = useState<Partial<PortfolioProject> | null>(null);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioProject | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setListError('');
    api
      .getPortfolio(true)
      .then(setProjects)
      .catch((err) => setListError(extractErrorMessage(err)));
  };

  useEffect(() => {
    load();
  }, []);

  const startNew = () => {
    setError('');
    setStatusMessage('');
    setGalleryImages([]);
    setNewGalleryUrl('');
    setEditing({
      title: '',
      slug: '',
      category: 'Website Design & Development',
      clientName: '',
      description: '',
      outcomeMetric: '',
      thumbnail: '',
      projectImages: [],
      projectUrl: '',
      status: 'active',
    });
  };

  const startEdit = (project: PortfolioProject) => {
    setError('');
    setStatusMessage('');
    setEditing(project);
    setGalleryImages(Array.isArray(project.projectImages) ? [...project.projectImages] : []);
    setNewGalleryUrl('');
  };

  const addGalleryImage = () => {
    const trimmed = newGalleryUrl.trim();
    if (!trimmed) return;
    if (!galleryImages.includes(trimmed)) {
      setGalleryImages((prev) => [...prev, trimmed]);
    }
    setNewGalleryUrl('');
  };

  const removeGalleryImage = (index: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setSaving(true);
    try {
      const cleanedGallery = galleryImages.map((u) => u.trim()).filter(Boolean);
      const finalImages =
        cleanedGallery.length > 0
          ? cleanedGallery
          : editing.thumbnail
            ? [editing.thumbnail]
            : [];
      const payload = {
        ...editing,
        projectImages: finalImages,
      };
      if (editing.id) {
        await api.updatePortfolio(editing.id, payload);
        setStatusMessage('Portfolio project updated.');
      } else {
        await api.createPortfolio(payload);
        setStatusMessage('Portfolio project created.');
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
      await api.deletePortfolio(deleteTarget.id);
      setStatusMessage(`Deleted project "${deleteTarget.title}".`);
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
            {editing.id ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
          </h2>
          <button type="button" onClick={() => setEditing(null)} className="text-xs font-medium text-[#47765E] hover:text-[#143B28] cursor-pointer">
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
            <label htmlFor="pf-title" className="block text-xs font-semibold text-[#143B28] mb-1">Project Title *</label>
            <input
              id="pf-title"
              type="text"
              required
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label htmlFor="pf-slug" className="block text-xs font-semibold text-[#143B28] mb-1">URL Slug</label>
            <input
              id="pf-slug"
              type="text"
              value={editing.slug || ''}
              onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
              placeholder="auto-generated-from-title"
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label htmlFor="pf-category" className="block text-xs font-semibold text-[#143B28] mb-1">Category *</label>
            <input
              id="pf-category"
              type="text"
              required
              value={editing.category || ''}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label htmlFor="pf-client" className="block text-xs font-semibold text-[#143B28] mb-1">Client Name</label>
            <input
              id="pf-client"
              type="text"
              value={editing.clientName || ''}
              onChange={(e) => setEditing({ ...editing, clientName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="pf-outcome" className="block text-xs font-semibold text-[#143B28] mb-1">Outcome Metric</label>
            <input
              id="pf-outcome"
              type="text"
              value={editing.outcomeMetric || ''}
              onChange={(e) => setEditing({ ...editing, outcomeMetric: e.target.value })}
              placeholder="e.g. +140% Inbound Leads in 6 Months"
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="pf-desc" className="block text-xs font-semibold text-[#143B28] mb-1">Project Description *</label>
          <textarea
            id="pf-desc"
            rows={4}
            required
            value={editing.description || ''}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>

        <ImageUploadField
          label="Project Thumbnail"
          value={editing.thumbnail || ''}
          onChange={(url) => setEditing({ ...editing, thumbnail: url })}
        />

        <div className="space-y-2 rounded-lg border border-emerald-200 bg-[#F6FCF8] p-4">
          <div className="text-xs font-semibold text-[#143B28]">Project Gallery Images</div>
          <ImageUploadField
            label="Add Gallery Image (upload or paste URL)"
            value={newGalleryUrl}
            onChange={(url) => setNewGalleryUrl(url)}
          />
          <button
            type="button"
            onClick={addGalleryImage}
            disabled={!newGalleryUrl.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-300 bg-[#D9F3E3] text-[#143B28] hover:border-[#16A34A] cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add to Gallery</span>
          </button>
          {galleryImages.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-2">
              {galleryImages.map((imgUrl, idx) => (
                <div key={`${imgUrl}-${idx}`} className="relative w-24 h-16 rounded-lg border border-emerald-200 overflow-hidden bg-[#EBF8F0]">
                  <img src={imgUrl} alt={`Gallery item ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeGalleryImage(idx)}
                    aria-label={`Remove gallery image ${idx + 1}`}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pf-url" className="block text-xs font-semibold text-[#143B28] mb-1">Live Website URL</label>
            <input
              id="pf-url"
              type="url"
              value={editing.projectUrl || ''}
              onChange={(e) => setEditing({ ...editing, projectUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label htmlFor="pf-status" className="block text-xs font-semibold text-[#143B28] mb-1">Status</label>
            <select
              id="pf-status"
              value={editing.status || 'active'}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as 'active' | 'inactive' })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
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
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Portfolio Project"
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
          <span>Add Project</span>
        </button>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#D9F3E3] text-xs font-semibold text-[#143B28] border-b border-emerald-200">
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
              <tr key={p.id} className="hover:bg-[#D9F3E3]/60">
                <td className="px-4 py-3 font-semibold text-[#143B28]">{p.title}</td>
                <td className="px-4 py-3 text-xs text-[#2F5E46]">{p.category}</td>
                <td className="px-4 py-3 text-xs text-[#16A34A]">{p.outcomeMetric || '—'}</td>
                <td className="px-4 py-3 text-xs capitalize text-[#2F5E46]">{p.status}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="p-1.5 text-[#47765E] hover:text-[#16A34A] cursor-pointer"
                    title="Edit project"
                    aria-label={`Edit project ${p.title}`}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className="p-1.5 text-[#47765E] hover:text-red-600 cursor-pointer"
                    title="Delete project"
                    aria-label={`Delete project ${p.title}`}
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

// ---------------- Testimonials Panel ----------------
export function TestimonialsPanel() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [editing, setEditing] = useState<Partial<Testimonial> | null>(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setListError('');
    api
      .getTestimonials(true)
      .then(setItems)
      .catch((err) => setListError(extractErrorMessage(err)));
  };

  useEffect(() => {
    load();
  }, []);

  const startNew = () => {
    setError('');
    setStatusMessage('');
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
    setError('');
    setSaving(true);
    try {
      if (editing.id) {
        await api.updateTestimonial(editing.id, editing);
        setStatusMessage('Testimonial updated.');
      } else {
        await api.createTestimonial(editing);
        setStatusMessage('Testimonial created.');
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
      await api.deleteTestimonial(deleteTarget.id);
      setStatusMessage(`Deleted testimonial from ${deleteTarget.customerName}.`);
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
      <form onSubmit={handleSave} className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-4 max-w-xl">
        <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
          <h2 className="font-display text-lg font-bold text-[#143B28]">
            {editing.id ? 'Edit Testimonial' : 'Add Testimonial'}
          </h2>
          <button type="button" onClick={() => setEditing(null)} className="text-xs font-medium text-[#47765E] hover:text-[#143B28] cursor-pointer">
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
            <label htmlFor="tst-name" className="block text-xs font-semibold text-[#143B28] mb-1">Customer Name *</label>
            <input
              id="tst-name"
              type="text"
              required
              value={editing.customerName || ''}
              onChange={(e) => setEditing({ ...editing, customerName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label htmlFor="tst-role" className="block text-xs font-semibold text-[#143B28] mb-1">Role</label>
            <input
              id="tst-role"
              type="text"
              value={editing.role || ''}
              onChange={(e) => setEditing({ ...editing, role: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label htmlFor="tst-company" className="block text-xs font-semibold text-[#143B28] mb-1">Company Name *</label>
            <input
              id="tst-company"
              type="text"
              required
              value={editing.companyName || ''}
              onChange={(e) => setEditing({ ...editing, companyName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
          <div>
            <label htmlFor="tst-rating" className="block text-xs font-semibold text-[#143B28] mb-1">Star Rating</label>
            <select
              id="tst-rating"
              value={editing.rating ?? 5}
              onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>{r} Stars</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="tst-status" className="block text-xs font-semibold text-[#143B28] mb-1">Status</label>
            <select
              id="tst-status"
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
          <label htmlFor="tst-review" className="block text-xs font-semibold text-[#143B28] mb-1">Client Review *</label>
          <textarea
            id="tst-review"
            rows={4}
            required
            value={editing.review || ''}
            onChange={(e) => setEditing({ ...editing, review: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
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
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Testimonial"
        description={`Are you sure you want to permanently delete the testimonial from ${deleteTarget?.customerName || ''}?`}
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
          <span>Add Testimonial</span>
        </button>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#D9F3E3] text-xs font-semibold text-[#143B28] border-b border-emerald-200">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Review Excerpt</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-200/70">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-[#D9F3E3]/60">
                <td className="px-4 py-3">
                  <div className="font-semibold text-[#143B28]">{item.customerName}</div>
                  <div className="text-xs text-[#47765E]">{item.companyName}</div>
                </td>
                <td className="px-4 py-3 text-xs text-[#2F5E46] max-w-md truncate">{item.review}</td>
                <td className="px-4 py-3 text-xs font-mono tabular-nums text-[#143B28]">{item.rating}/5</td>
                <td className="px-4 py-3 text-xs capitalize text-[#2F5E46]">{item.status}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setStatusMessage('');
                      setEditing(item);
                    }}
                    className="p-1.5 text-[#47765E] hover:text-[#16A34A] cursor-pointer"
                    title="Edit testimonial"
                    aria-label={`Edit testimonial from ${item.customerName}`}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 text-[#47765E] hover:text-red-600 cursor-pointer"
                    title="Delete testimonial"
                    aria-label={`Delete testimonial from ${item.customerName}`}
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
