import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { BlogPost } from '../types';

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSettings();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    api
      .getBlogBySlug(slug)
      .then(setPost)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="bg-[#F2FBF5] py-20">
        <div className="max-w-4xl mx-auto px-4">
          <div className="h-10 w-72 bg-[#DCFCE7] rounded animate-pulse mb-4" />
          <div className="h-72 w-full bg-[#E7F6EC] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="bg-[#F2FBF5] py-24">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h1 className="font-display text-3xl font-bold text-[#0B291C]">Article Not Found</h1>
          <Link
            to="/blog"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Blog</span>
          </Link>
        </div>
      </div>
    );
  }

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.seo?.metaDescription || post.excerpt,
    author: {
      '@type': 'Person',
      name: post.author,
    },
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    publisher: {
      '@type': 'Organization',
      name: settings.companyName,
    },
  };

  return (
    <>
      <SEOHead
        title={post.seo?.metaTitle || `${post.title} | ${settings.companyName}`}
        description={post.seo?.metaDescription || post.excerpt}
        keywords={post.seo?.keywords || post.tags.join(', ')}
        canonicalPath={`/blog/${post.slug}`}
        ogType="article"
        ogImage={post.featuredImage}
        structuredData={blogSchema}
      />

      <article className="bg-[#F2FBF5] py-12 lg:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] hover:text-[#15803D] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Articles</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#3E6B53] mb-3">
            <span>{post.category}</span>
            <span aria-hidden="true">·</span>
            <span>By {post.author}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={post.publishedAt} className="tabular-nums">
              {new Date(post.publishedAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </time>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B291C] tracking-tight leading-tight">
            {post.title}
          </h1>

          <p className="mt-4 text-lg text-[#28523D] leading-relaxed">{post.excerpt}</p>

          <div className="mt-8 aspect-[16/10] rounded-xl overflow-hidden border border-emerald-200 bg-[#E7F6EC]">
            <SafeImage
              src={post.featuredImage}
              alt={post.title}
              fallbackTitle={post.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="mt-10 space-y-5 text-base text-[#0B2418]/90 leading-[1.75]">
            {post.content.split('\n\n').map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {post.tags && post.tags.length > 0 && (
            <div className="mt-10 pt-6 border-t border-emerald-200 flex flex-wrap items-center gap-2 text-xs text-[#3E6B53]">
              <span className="font-semibold text-[#0B291C]">Topics:</span>
              {post.tags.map((tag, i) => (
                <span key={tag}>
                  {tag}
                  {i < post.tags.length - 1 ? ' · ' : ''}
                </span>
              ))}
            </div>
          )}

          <div className="mt-12 rounded-xl border border-emerald-200 bg-[#E7F6EC] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B291C]">
                Need help applying this to your business?
              </h2>
              <p className="mt-1 text-sm text-[#28523D]">
                Talk directly with our Kolkata strategy team for a practical website or campaign audit.
              </p>
            </div>
            <Link
              to="/enquiry"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg whitespace-nowrap shrink-0"
            >
              <span>Enquire Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </article>
    </>
  );
}
