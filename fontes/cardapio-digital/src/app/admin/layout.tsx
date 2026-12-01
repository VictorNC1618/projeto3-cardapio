'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { Profile } from '@/lib/types/database';
import {
  HiOutlineLightningBolt,
  HiOutlineMoon,
  HiOutlineSun,
} from 'react-icons/hi';
import {
  HiBuildingStorefront,
  HiMiniSquares2X2,
  HiArrowRightOnRectangle,
  HiBars3,
  HiXMark,
} from 'react-icons/hi2';
import './admin.css';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    section: 'Geral',
    items: [
      { label: 'Dashboard', href: '/admin', icon: HiMiniSquares2X2 },
      { label: 'Negócios', href: '/admin/businesses', icon: HiBuildingStorefront },
    ],
  },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Check saved theme or use system preference, defaulting to dark
    const savedTheme = localStorage.getItem('admin-theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!profileData || profileData.role !== 'super_admin') {
        router.push('/dashboard');
        return;
      }

      setProfile(profileData);
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('admin-theme', newTheme);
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

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  return (
    <div className="admin-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-header">
          <div className="admin-sidebar-logo">
            <HiOutlineLightningBolt />
          </div>
          <div>
            <div className="admin-sidebar-title">Alpha Project</div>
            <div className="admin-sidebar-subtitle">Super Admin</div>
          </div>
        </div>

        <nav className="admin-sidebar-nav">
          {NAV_ITEMS.map((group) => (
            <div key={group.section}>
              <div className="admin-sidebar-section">{group.section}</div>
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`admin-sidebar-link ${isActive(item.href) ? 'active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon />
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-sidebar-user">
            <div className="admin-sidebar-avatar">
              {profile ? getInitials(profile.full_name || profile.email) : '?'}
            </div>
            <div className="admin-sidebar-user-info">
              <div className="admin-sidebar-user-name">
                {profile?.full_name || profile?.email}
              </div>
              <div className="admin-sidebar-user-role">Super Admin</div>
            </div>
            <button
              className="admin-sidebar-action-btn"
              onClick={handleLogout}
              title="Sair"
            >
              <HiArrowRightOnRectangle />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="admin-main">
        <div className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <button
              className="admin-mobile-toggle"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? <HiXMark /> : <HiBars3 />}
            </button>
            <h1 className="admin-topbar-title hidden md:block" style={{ margin: 0 }}>
              Painel de Controle
            </h1>
          </div>
          <div className="admin-topbar-actions">
            <button
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={`Mudar para modo ${theme === 'dark' ? 'claro' : 'escuro'}`}
            >
              {theme === 'dark' ? <HiOutlineSun /> : <HiOutlineMoon />}
            </button>
          </div>
        </div>
        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}
