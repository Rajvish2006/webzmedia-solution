import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  DollarSign,
  ExternalLink,
  FileText,
  Globe,
  Home,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  MessageSquareQuote,
  Phone,
  Share2,
  UserCog,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { AdminAuthScreen } from './AdminAuthScreen';
import { EnquiriesPanel, OverviewPanel, PricingPanel, ServicesPanel } from './AdminPanelsA';
import { BlogsPanel, PortfolioPanel, TestimonialsPanel } from './AdminPanelsB';
import { AdminAccountPanel, SettingsPanel } from './AdminPanelsC';

const ADMIN_TABS = [
  { id: 'overview', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'enquiries', label: 'Manage Enquiries', Icon: Inbox },
  { id: 'services', label: 'Manage Services', Icon: Layers },
  { id: 'pricing', label: 'Manage Pricing', Icon: DollarSign },
  { id: 'blogs', label: 'Manage Blog Posts', Icon: FileText },
  { id: 'portfolio', label: 'Manage Portfolio', Icon: Briefcase },
  { id: 'testimonials', label: 'Manage Testimonials', Icon: MessageSquareQuote },
  { id: 'contact', label: 'Contact Information', Icon: Phone },
  { id: 'social', label: 'Social Media Links', Icon: Share2 },
  { id: 'homepage', label: 'Homepage Content', Icon: Home },
  { id: 'seo', label: 'Website SEO', Icon: Globe },
  { id: 'profile', label: 'Admin Profile', Icon: UserCog },
  { id: 'password', label: 'Change Password', Icon: KeyRound },
];

export function AdminDashboardPage() {
  const { admin, checking, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F2FBF5] flex items-center justify-center text-sm text-[#28523D]">
        Verifying session...
      </div>
    );
  }

  if (!admin) {
    return <AdminAuthScreen />;
  }

  const activeMeta = ADMIN_TABS.find((t) => t.id === activeTab) || ADMIN_TABS[0];

  return (
    <div className="min-h-screen bg-[#F2FBF5] flex flex-col lg:flex-row text-[#0B2418]">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#0B291C] text-[#D1FAE5] shrink-0 flex flex-col justify-between">
        <div>
          <div className="h-16 px-5 border-b border-emerald-900 flex items-center justify-between">
            <Link to="/">
              <BrandLogo variant="light" />
            </Link>
          </div>

          <nav className="p-3 space-y-1 overflow-x-auto lg:overflow-visible flex lg:flex-col gap-1">
            {ADMIN_TABS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#16A34A] text-[#ECFDF5]'
                      : 'text-[#A7F3D0]/85 hover:bg-emerald-900/70 hover:text-[#ECFDF5]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-emerald-900 hidden lg:block">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-[#A7F3D0]/85 hover:bg-emerald-900 hover:text-[#ECFDF5] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#E7F6EC] border-b border-emerald-200 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-[#3E6B53]">Admin</span>
            <span className="text-emerald-300">/</span>
            <h1 className="font-display font-bold text-[#0B291C]">{activeMeta.label}</h1>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-[#3E6B53]">{admin.email}</span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] hover:underline whitespace-nowrap"
            >
              <span>View Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={logout}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#0B291C] hover:text-red-600 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full">
          {activeTab === 'overview' && <OverviewPanel onNavigate={setActiveTab} />}
          {activeTab === 'enquiries' && <EnquiriesPanel />}
          {activeTab === 'services' && <ServicesPanel />}
          {activeTab === 'pricing' && <PricingPanel />}
          {activeTab === 'blogs' && <BlogsPanel />}
          {activeTab === 'portfolio' && <PortfolioPanel />}
          {activeTab === 'testimonials' && <TestimonialsPanel />}
          {activeTab === 'contact' && <SettingsPanel section="contact" />}
          {activeTab === 'social' && <SettingsPanel section="social" />}
          {activeTab === 'homepage' && <SettingsPanel section="homepage" />}
          {activeTab === 'seo' && <SettingsPanel section="seo" />}
          {activeTab === 'profile' && <AdminAccountPanel mode="profile" />}
          {activeTab === 'password' && <AdminAccountPanel mode="password" />}
        </main>
      </div>
    </div>
  );
}
