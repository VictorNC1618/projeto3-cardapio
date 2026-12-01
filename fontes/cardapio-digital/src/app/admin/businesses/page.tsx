'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Business, PlanType, PLAN_LABELS } from '@/lib/types/database';
import toast from 'react-hot-toast';
import {
  HiPlus,
  HiMagnifyingGlass,
  HiPencilSquare,
  HiTrash,
  HiEye,
  HiBuildingStorefront,
  HiXMark,
} from 'react-icons/hi2';
import './businesses.css';

interface BusinessFormData {
  name: string;
  slug: string;
  plan: PlanType;
  owner_email: string;
  owner_name: string;
  owner_password: string;
  phone_whatsapp: string;
  address: string;
  description: string;
  is_active: boolean;
}

const INITIAL_FORM: BusinessFormData = {
  name: '',
  slug: '',
  plan: 'essential',
  owner_email: '',
  owner_name: '',
  owner_password: '',
  phone_whatsapp: '',
  address: '',
  description: '',
  is_active: true,
};

export default function BusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingBusiness, setEditingBusiness] = useState<Business | null>(null);
  const [formData, setFormData] = useState<BusinessFormData>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchBusinesses = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('businesses')
      .select('*')
      .order('created_at', { ascending: false });

    setBusinesses(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchBusinesses();
  }, [fetchBusinesses]);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleNameChange = (name: string) => {
    setFormData((prev) => ({
      ...prev,
      name,
      slug: editingBusiness ? prev.slug : generateSlug(name),
    }));
  };

  const openCreateModal = () => {
    setEditingBusiness(null);
    setFormData(INITIAL_FORM);
    setShowModal(true);
  };

  const openEditModal = (business: Business) => {
    setEditingBusiness(business);
    setFormData({
      name: business.name,
      slug: business.slug,
      plan: business.plan,
      owner_email: '',
      owner_name: '',
      owner_password: '',
      phone_whatsapp: business.phone_whatsapp || '',
      address: business.address || '',
      description: business.description || '',
      is_active: business.is_active,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editingBusiness) {
        // Update existing business
        const supabase = createClient();
        const { error } = await supabase
          .from('businesses')
          .update({
            name: formData.name,
            slug: formData.slug,
            plan: formData.plan,
            phone_whatsapp: formData.phone_whatsapp || null,
            address: formData.address || null,
            description: formData.description || null,
            is_active: formData.is_active,
          })
          .eq('id', editingBusiness.id);

        if (error) throw error;
        toast.success('Negócio atualizado com sucesso!');
      } else {
        // Create new business + owner account via API route
        const res = await fetch('/api/admin/businesses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });

        const result = await res.json();
        if (!res.ok) throw new Error(result.error || 'Erro ao criar negócio');
        toast.success('Negócio criado com sucesso!');
      }

      setShowModal(false);
      fetchBusinesses();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Erro ao salvar';
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (business: Business) => {
    if (!confirm(`Tem certeza que deseja excluir "${business.name}"? Esta ação não pode ser desfeita.`)) {
      return;
    }

    setDeleting(business.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('businesses')
        .delete()
        .eq('id', business.id);

      if (error) throw error;
      toast.success('Negócio excluído!');
      fetchBusinesses();
    } catch {
      toast.error('Erro ao excluir.');
    } finally {
      setDeleting(null);
    }
  };

  const filteredBusinesses = businesses.filter(
    (b) =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.slug.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="businesses-header">
        <h1>Negócios</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <HiPlus />
          Novo negócio
        </button>
      </div>

      <div className="businesses-filters">
        <div className="businesses-search">
          <HiMagnifyingGlass />
          <input
            type="text"
            className="form-input"
            placeholder="Buscar por nome ou slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filteredBusinesses.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">🏪</div>
            <div className="empty-state-title">
              {search ? 'Nenhum resultado' : 'Nenhum negócio cadastrado'}
            </div>
            <div className="empty-state-text">
              {search
                ? 'Tente buscar com outros termos.'
                : 'Clique em "Novo negócio" para cadastrar o primeiro.'}
            </div>
          </div>
        </div>
      ) : (
        <div className="table-container card" style={{ padding: 0 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Negócio</th>
                <th>Plano</th>
                <th>Status</th>
                <th>Criado em</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredBusinesses.map((business) => (
                <tr key={business.id}>
                  <td>
                    <div className="business-row-name">
                      <div className="business-row-logo">
                        {business.logo_url ? (
                          <img src={business.logo_url} alt={business.name} />
                        ) : (
                          <HiBuildingStorefront />
                        )}
                      </div>
                      <div className="business-row-info">
                        <div className="business-row-title">{business.name}</div>
                        <div className="business-row-slug">/r/{business.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${business.plan === 'professional' ? 'badge-primary' : 'badge-gray'}`}
                    >
                      {PLAN_LABELS[business.plan]}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`badge ${business.is_active ? 'badge-success' : 'badge-error'}`}
                    >
                      {business.is_active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.85rem', color: 'var(--admin-text-secondary)' }}>
                    {new Date(business.created_at).toLocaleDateString('pt-BR')}
                  </td>
                  <td>
                    <div className="business-actions" style={{ justifyContent: 'flex-end' }}>
                      <a
                         href={`/r/${business.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-ghost btn-icon"
                        title="Ver página"
                      >
                        <HiEye />
                      </a>
                      <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => openEditModal(business)}
                        title="Editar"
                      >
                        <HiPencilSquare />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => handleDelete(business)}
                        disabled={deleting === business.id}
                        title="Excluir"
                        style={{ color: 'var(--admin-danger)' }}
                      >
                        {deleting === business.id ? (
                          <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                        ) : (
                          <HiTrash />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingBusiness ? 'Editar negócio' : 'Novo negócio'}
              </h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>
                <HiXMark />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="modal-form">
                  <div className="modal-form-row">
                    <div className="form-group">
                      <label className="form-label">Nome do negócio *</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Ex: Restaurante Sabor & Arte"
                        value={formData.name}
                        onChange={(e) => handleNameChange(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Slug (URL)</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="restaurante-sabor-arte"
                        value={formData.slug}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, slug: e.target.value }))
                        }
                        required
                      />
                      <span className="form-hint" style={{ color: 'var(--admin-text-muted)' }}>/r/{formData.slug || '...'}</span>
                    </div>
                  </div>

                  <div className="modal-form-row">
                    <div className="form-group">
                      <label className="form-label">Plano</label>
                      <select
                        className="form-select"
                        value={formData.plan}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            plan: e.target.value as PlanType,
                          }))
                        }
                      >
                        <option value="essential">Essencial — R$49/mês</option>
                        <option value="professional">Profissional — R$79/mês</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select
                        className="form-select"
                        value={formData.is_active ? 'active' : 'inactive'}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            is_active: e.target.value === 'active',
                          }))
                        }
                      >
                        <option value="active">Ativo</option>
                        <option value="inactive">Inativo</option>
                      </select>
                    </div>
                  </div>

                  {!editingBusiness && (
                    <>
                      <div className="admin-sidebar-section" style={{ marginTop: 'var(--space-2)', padding: 0 }}>
                        Conta do proprietário
                      </div>
                      <div className="modal-form-row">
                        <div className="form-group">
                          <label className="form-label">Nome do proprietário *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="João Silva"
                            value={formData.owner_name}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                owner_name: e.target.value,
                              }))
                            }
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Email do proprietário *</label>
                          <input
                            type="email"
                            className="form-input"
                            placeholder="joao@email.com"
                            value={formData.owner_email}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                owner_email: e.target.value,
                              }))
                            }
                            required
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Senha inicial *</label>
                        <input
                          type="password"
                          className="form-input"
                          placeholder="Mínimo 6 caracteres"
                          value={formData.owner_password}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              owner_password: e.target.value,
                            }))
                          }
                          required
                          minLength={6}
                        />
                        <span className="form-hint" style={{ color: 'var(--admin-text-muted)' }}>
                          O proprietário poderá alterar a senha depois.
                        </span>
                      </div>
                    </>
                  )}

                  <div className="form-group">
                    <label className="form-label">
                      WhatsApp <span className="form-label-optional">(opcional)</span>
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="(11) 99999-9999"
                      value={formData.phone_whatsapp}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          phone_whatsapp: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Endereço <span className="form-label-optional">(opcional)</span>
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Rua, número — Cidade/UF"
                      value={formData.address}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, address: e.target.value }))
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Descrição <span className="form-label-optional">(opcional)</span>
                    </label>
                    <textarea
                      className="form-textarea"
                      placeholder="Uma breve descrição do negócio..."
                      value={formData.description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      rows={3}
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2, borderTopColor: 'black' }} />
                      Salvando...
                    </>
                  ) : editingBusiness ? (
                    'Salvar alterações'
                  ) : (
                    'Criar negócio'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
