'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Business } from '@/lib/types/database';
import {
  HiBuildingStorefront,
  HiCheckCircle,
  HiXCircle,
  HiCreditCard,
} from 'react-icons/hi2';

export default function AdminDashboard() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('businesses')
        .select('*')
        .order('created_at', { ascending: false });

      setBusinesses(data || []);
      setLoading(false);
    };
    fetch();
  }, []);

  const totalBusinesses = businesses.length;
  const activeBusinesses = businesses.filter((b) => b.is_active).length;
  const inactiveBusinesses = businesses.filter((b) => !b.is_active).length;
  const professionalPlan = businesses.filter((b) => b.plan === 'professional').length;

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-8)' }}>
        Dashboard
      </h1>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">
            <HiBuildingStorefront />
          </div>
          <div>
            <div className="stat-value">{totalBusinesses}</div>
            <div className="stat-label">Total de negócios</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <HiCheckCircle />
          </div>
          <div>
            <div className="stat-value">{activeBusinesses}</div>
            <div className="stat-label">Ativos</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <HiXCircle />
          </div>
          <div>
            <div className="stat-value">{inactiveBusinesses}</div>
            <div className="stat-label">Inativos</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <HiCreditCard />
          </div>
          <div>
            <div className="stat-value">{professionalPlan}</div>
            <div className="stat-label">Plano Profissional</div>
          </div>
        </div>
      </div>

      {/* Recent businesses */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Negócios recentes</h2>
        </div>

        {businesses.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🏪</div>
            <div className="empty-state-title">Nenhum negócio cadastrado</div>
            <div className="empty-state-text">
              Comece cadastrando o primeiro negócio na plataforma.
            </div>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Slug</th>
                  <th>Plano</th>
                  <th>Status</th>
                  <th>Criado em</th>
                </tr>
              </thead>
              <tbody>
                {businesses.slice(0, 5).map((business) => (
                  <tr key={business.id}>
                    <td style={{ fontWeight: 600 }}>{business.name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      /r/{business.slug}
                    </td>
                    <td>
                      <span className={`badge ${business.plan === 'professional' ? 'badge-primary' : 'badge-gray'}`}>
                        {business.plan === 'professional' ? 'Profissional' : 'Essencial'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${business.is_active ? 'badge-success' : 'badge-error'}`}>
                        {business.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                      {new Date(business.created_at).toLocaleDateString('pt-BR')}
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
