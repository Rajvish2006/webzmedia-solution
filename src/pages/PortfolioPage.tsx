import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { PortfolioProject } from '../types';

export function PortfolioPage() {
  const { settings } = useSettings();
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getPortfolio()
      .then(setProjects)
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    projects.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [projects]);

  const filtered = useMemo(() => {
    if (category === 'All') return projects;
    return projects.filter((p) => p.category === category);
  }, [projects, category]);

  return (
    <>
      <SEOHead
        title={`Portfolio & Case Studies | ${settings.companyName}`}
        description="Explore websites, e-commerce platforms, SEO programs, and paid ad campaigns delivered by Webz Media Solution."
        canonicalPath="/portfolio"
      />

      <section className="bg-gradient-to-br from-[#061810] via-[#0B291C] to-[#113B28] text-[#ECFDF5] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#34D399] mb-2">
            Portfolio
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#ECFDF5] tracking-tight max-w-3xl">
            Selected Client Websites &amp; Growth Campaigns
          </h1>
          <p className="mt-4 text-base sm:text-lg text-emerald-100/85 max-w-2xl leading-relaxed">
            A closer look at how we help businesses modernize their web architecture and reduce acquisition costs.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-[#16A34A] text-[#ECFDF5] border-[#16A34A]'
                    : 'bg-[#092217]/80 text-emerald-100 border-emerald-800 hover:border-[#34D399]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-[#F2FBF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-96 rounded-xl border border-emerald-200 bg-[#E7F6EC] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {filtered.map((project) => (
                <article
                  key={project.id}
                  className="rounded-2xl border border-emerald-200 bg-[#E7F6EC]/85 overflow-hidden flex flex-col"
                >
                  <Link
                    to={`/portfolio/${project.slug}`}
                    className="aspect-[4/3] block overflow-hidden bg-[#DCFCE7]"
                  >
                    <SafeImage
                      src={project.thumbnail}
                      alt={project.title}
                      fallbackTitle={project.title}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#28523D] mb-2">
                        <span>{project.category}</span>
                        {project.outcomeMetric && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#15803D]">
                              {project.outcomeMetric}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-bold text-[#0B291C]">
                        <Link
                          to={`/portfolio/${project.slug}`}
                          className="hover:text-[#16A34A] transition-colors"
                        >
                          {project.title}
                        </Link>
                      </h2>
                      <p className="mt-2.5 text-sm text-[#0B2418]/80 leading-relaxed">
                        {project.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-emerald-200/80 flex items-center justify-between">
                      <Link
                        to={`/portfolio/${project.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#0B291C]"
                      >
                        <span>View Case Study</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      {project.projectUrl && (
                        <a
                          href={project.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#28523D] hover:text-[#0B291C]"
                        >
                          <span>Live Website</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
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
