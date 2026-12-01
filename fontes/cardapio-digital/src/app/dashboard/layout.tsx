'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { Business, Profile, PLAN_LABELS, PLAN_FEATURES, PlanFeatures } from '@/lib/types/database';
import { DashboardContext } from './DashboardContext';
import {
  HiBuildingStorefront,
  HiArrowRightOnRectangle,
  HiBars3,
  HiXMark,
  HiDocumentText,
  HiPhoto,
  HiMegaphone,
  HiPaintBrush,
  HiInformationCircle,
  HiLink,
} from 'react-icons/hi2';
import {
  HiOutlineMoon,
  HiOutlineSun,
} from 'react-icons/hi';
import './dashboard.css';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const getNavItems = (planFeatures: PlanFeatures) => [
  {
    section: 'Meu negócio',
    items: [
      { label: 'Informações', href: '/dashboard', icon: HiInformationCircle },
      { label: 'Cardápio', href: '/dashboard/menu', icon: HiDocumentText },
      { label: 'Fotos', href: '/dashboard/photos', icon: HiPhoto },
      ...(planFeatures.canCreatePromotions
        ? [{ label: 'Promoções', href: '/dashboard/promotions', icon: HiMegaphone }]
        : [{ label: 'Promoções', href: '/dashboard/promotions', icon: HiMegaphone, pro: true }]),
      ...(planFeatures.canEditTheme
        ? [{ label: 'Aparência', href: '/dashboard/appearance', icon: HiPaintBrush }]
        : [{ label: 'Aparência', href: '/dashboard/appearance', icon: HiPaintBrush, pro: true }]),
    ],
  },
  {
    section: 'Links',
    items: [
      { label: 'Minha página', href: '/dashboard/page-link', icon: HiLink },
    ],
  },
];

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Check saved theme or use system preference, defaulting to dark
    const savedTheme = localStorage.getItem('dashboard-theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
      document.documentElement.setAttribute('data-theme', 'dark'); // Force dark by default for elite feel
    }
  }, []);

  const fetchBusiness = async () => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError) {
        console.error('Profile error:', profileError);
      }

      if (!profileData) {
        setLoading(false);
        return;
      }

      // If super_admin, redirect to admin
      if (profileData.role === 'super_admin') {
        router.push('/admin');
        return;
      }

      setProfile(profileData);

      const { data: businessData } = await supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', user.id)
        .single();

      if (!businessData) {
        setLoading(false);
        return;
      }

      setBusiness(businessData);
      setLoading(false);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBusiness();
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('dashboard-theme', newTheme);
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner spinner-lg" />
        <p className="page-loading-text">Carregando...</p>
      </div>
    );
  }

  if (!business || !profile) {
    return (
      <div className="page-loading">
        <div className="empty-state">
          <div className="empty-state-icon">🏪</div>
          <div className="empty-state-title">Nenhum negócio encontrado</div>
          <div className="empty-state-text">
            Sua conta ainda não possui um negócio vinculado. Entre em contato com o administrador.
          </div>
          <button className="btn btn-secondary" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </div>
    );
  }

  const planFeatures = PLAN_FEATURES[business.plan];
  const navItems = getNavItems(planFeatures);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <DashboardContext.Provider
      value={{
        business,
        profile,
        planFeatures,
        refreshBusiness: fetchBusiness,
      }}
    >
      <div className="dashboard-layout">
        {sidebarOpen && (
          <div
            className="dashboard-sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="dashboard-sidebar-header">
            <div className="dashboard-sidebar-logo">
              {business.logo_url ? (
                <img src={business.logo_url} alt={business.name} />
              ) : (
                <HiBuildingStorefront />
              )}
            </div>
            <div>
              <div className="dashboard-sidebar-biz-name">{business.name}</div>
              <div className="dashboard-sidebar-plan">
                <span
                  className={`badge ${business.plan === 'professional' ? 'badge-primary' : 'badge-gray'}`}
                >
                  {PLAN_LABELS[business.plan]}
                </span>
              </div>
            </div>
          </div>

          <nav className="dashboard-sidebar-nav">
            {navItems.map((group) => (
              <div key={group.section}>
                <div className="dashboard-sidebar-section">{group.section}</div>
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={'pro' in item && item.pro ? '#' : item.href}
                    className={`dashboard-sidebar-link ${isActive(item.href) ? 'active' : ''}`}
                    onClick={() => setSidebarOpen(false)}
                    style={'pro' in item && item.pro ? { opacity: 0.5, cursor: 'default' } : {}}
                  >
                    <item.icon />
                    {item.label}
                    {'pro' in item && item.pro && <span className="pro-badge">PRO</span>}
                  </Link>
                ))}
              </div>
            ))}
          </nav>

          <div className="dashboard-sidebar-footer">
            <div className="dashboard-sidebar-user">
              <div className="dashboard-sidebar-avatar">
                {getInitials(profile.full_name || profile.email)}
              </div>
              <div className="dashboard-sidebar-user-info">
                <div className="dashboard-sidebar-user-name">
                  {profile.full_name || 'Proprietário'}
                </div>
                <div className="dashboard-sidebar-user-email">
                  {profile.email}
                </div>
              </div>
              <button
                className="dashboard-sidebar-logout"
                onClick={handleLogout}
                title="Sair"
              >
                <HiArrowRightOnRectangle />
              </button>
            </div>
          </div>
        </aside>

        <main className="dashboard-main">
          <div className="dashboard-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <button
                className="dashboard-mobile-toggle"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                {sidebarOpen ? <HiXMark /> : <HiBars3 />}
              </button>
            </div>
            <div className="dashboard-topbar-actions">
              <button
                className="theme-toggle-btn"
                onClick={toggleTheme}
                title={`Mudar para modo ${theme === 'dark' ? 'claro' : 'escuro'}`}
              >
                {theme === 'dark' ? <HiOutlineSun /> : <HiOutlineMoon />}
              </button>
              <a
                href={`/r/${business.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm dashboard-view-btn"
              >
                Ver minha página
              </a>
            </div>
          </div>
          <div className="dashboard-content">{children}</div>
        </main>
      </div>
    </DashboardContext.Provider>
  );
}
