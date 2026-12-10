import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { PortfolioProject } from '../types';

export function PortfolioDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSettings();
  const [project, setProject] = useState<PortfolioProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    api
      .getPortfolioBySlug(slug)
      .then(setProject)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20">
        <div className="h-10 w-64 bg-[#E7F6EC] rounded animate-pulse mb-4" />
        <div className="h-80 w-full bg-[#E7F6EC] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (notFound || !project) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#0B291C]">Project Not Found</h1>
        <Link
          to="/portfolio"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portfolio</span>
        </Link>
      </div>
    );
  }

  return (
    <>
      <SEOHead
        title={`${project.title} | Portfolio | ${settings.companyName}`}
        description={project.description.slice(0, 155)}
        canonicalPath={`/portfolio/${project.slug}`}
        ogImage={project.thumbnail}
      />

      <section className="bg-gradient-to-br from-[#061810] via-[#0B291C] to-[#113B28] text-[#ECFDF5] py-14 lg:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/portfolio"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399] hover:text-[#ECFDF5] mb-6 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Portfolio</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-200/75 mb-3">
            <span>{project.category}</span>
            {project.clientName && (
              <>
                <span aria-hidden="true">·</span>
                <span>Client: {project.clientName}</span>
              </>
            )}
            {project.outcomeMetric && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#25D366]">{project.outcomeMetric}</span>
              </>
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#ECFDF5] tracking-tight">
            {project.title}
          </h1>

          <div className="mt-7 flex flex-wrap gap-3">
            {project.projectUrl && (
              <a
                href={project.projectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
              >
                <span>Visit Live Project</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <Link
              to={`/enquiry?service=${encodeURIComponent(project.category)}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] border border-emerald-700 hover:border-[#34D399] rounded-lg transition-colors"
            >
              <span>Request Similar Solution</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-20 bg-[#F2FBF5]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="aspect-[16/10] rounded-xl overflow-hidden border border-emerald-200 bg-[#E7F6EC]">
            <SafeImage
              src={project.thumbnail}
              alt={project.title}
              fallbackTitle={project.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="max-w-3xl space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#0B291C]">
              Project Overview &amp; Approach
            </h2>
            {project.description.split('\n\n').map((para, idx) => (
              <p key={idx} className="text-base text-[#0B2418]/85 leading-relaxed">
                {para}
              </p>
            ))}
          </div>

          {project.projectImages && project.projectImages.length > 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-emerald-200">
              {project.projectImages.slice(1).map((img, i) => (
                <div
                  key={i}
                  className="aspect-[4/3] rounded-xl overflow-hidden border border-emerald-200"
                >
                  <SafeImage
                    src={img}
                    alt={`${project.title} view ${i + 2}`}
                    fallbackTitle={project.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
