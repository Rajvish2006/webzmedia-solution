import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { BlogPost } from '../types';

export function BlogPage() {
  const { settings } = useSettings();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getBlogs()
      .then(setPosts)
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    posts.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const textOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [posts, category, query]);

  return (
    <>
      <SEOHead
        title={`Blog & Digital Growth Insights | ${settings.companyName}`}
        description="Read practical articles on SEO, Google Ads, web performance, and social media strategy from Webz Media Solution."
        canonicalPath="/blog"
      />

      <section className="bg-gradient-to-br from-[#114932] via-[#15593D] to-[#1D7350] text-[#ECFDF5] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6EE7B7] mb-2">
            Blog &amp; Resources
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#ECFDF5] tracking-tight max-w-3xl">
            Digital Marketing &amp; Web Engineering Notes
          </h1>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === cat
                      ? 'bg-[#16A34A] text-[#ECFDF5] border-[#16A34A]'
                      : 'bg-[#196646]/85 text-[#D1FAE5] border-emerald-500/50 hover:border-[#6EE7B7]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#6EE7B7] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search articles..."
                className="w-full pl-9 pr-3.5 py-2 text-sm rounded-lg border border-emerald-500/50 bg-[#196646]/90 text-[#ECFDF5] placeholder:text-[#A7F3D0]/70 focus:border-[#6EE7B7] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-[#F6FCF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-80 rounded-xl border border-emerald-200 bg-[#EBF8F0] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-12 text-center">
              <p className="text-base text-[#2F5E46]">No articles matched your current filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {filtered.map((post) => (
                <article
                  key={post.id}
                  className="rounded-xl border border-emerald-200 bg-[#EBF8F0] overflow-hidden flex flex-col hover:border-[#16A34A] transition-colors"
                >
                  <Link to={`/blog/${post.slug}`} className="aspect-[4/3] block overflow-hidden bg-[#D9F3E3]">
                    <SafeImage
                      src={post.featuredImage}
                      alt={post.title}
                      fallbackTitle={post.title}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#47765E] mb-2">
                        <span>{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.author}</span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={post.publishedAt} className="tabular-nums">
                          {new Date(post.publishedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </time>
                      </div>
                      <h2 className="font-display text-lg font-bold text-[#143B28] leading-snug">
                        <Link to={`/blog/${post.slug}`} className="hover:text-[#16A34A] transition-colors">
                          {post.title}
                        </Link>
                      </h2>
                      <p className="mt-2.5 text-sm text-[#2F5E46] leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-emerald-200">
                      <Link
                        to={`/blog/${post.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#16A34A] hover:text-[#15803D]"
                      >
                        <span>Read More</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
