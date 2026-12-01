'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDashboard } from '../DashboardContext';
import { createClient } from '@/lib/supabase/client';
import { Promotion } from '@/lib/types/database';
import toast from 'react-hot-toast';
import { HiPlus, HiPencilSquare, HiTrash, HiXMark, HiLockClosed, HiArrowUpTray, HiPhoto } from 'react-icons/hi2';

export default function PromotionsPage() {
  const { business, planFeatures } = useDashboard();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Promotion | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', is_active: true, image_url: '' });

  const fetchPromotions = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('promotions')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false });
    setPromotions(data || []);
    setLoading(false);
  }, [business.id]);

  useEffect(() => {
    fetchPromotions();
  }, [fetchPromotions]);

  if (!planFeatures.canCreatePromotions) {
    return (
      <div>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-8)' }}>
          Promoções
        </h1>
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon"><HiLockClosed /></div>
            <div className="empty-state-title">Recurso do plano Profissional</div>
            <div className="empty-state-text">
              Faça upgrade para o plano Profissional para criar promoções e destacá-las na sua página.
            </div>
          </div>
        </div>
      </div>
    );
  }

  const openCreate = () => {
    setEditingPromo(null);
    setForm({ title: '', description: '', is_active: true, image_url: '' });
    setShowModal(true);
  };

  const openEdit = (promo: Promotion) => {
    setEditingPromo(promo);
    setForm({
      title: promo.title,
      description: promo.description || '',
      is_active: promo.is_active,
      image_url: promo.image_url || '',
    });
    setShowModal(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !business) return;

    setUploading(true);
    const supabase = createClient();
    try {
      const ext = file.name.split('.').pop();
      const fileName = `${business.id}/promo-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('business-assets')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('business-assets')
        .getPublicUrl(fileName);

      setForm(p => ({ ...p, image_url: urlData.publicUrl }));
      toast.success('Imagem enviada!');
    } catch {
      toast.error('Erro ao enviar imagem.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      if (editingPromo) {
        const { error } = await supabase
          .from('promotions')
          .update({ 
            title: form.title, 
            description: form.description || null, 
            is_active: form.is_active,
            image_url: form.image_url || null
          })
          .eq('id', editingPromo.id);
        if (error) throw error;
        toast.success('Promoção atualizada!');
      } else {
        const { error } = await supabase.from('promotions').insert({
          business_id: business.id,
          title: form.title,
          description: form.description || null,
          is_active: form.is_active,
          image_url: form.image_url || null
        });
        if (error) throw error;
        toast.success('Promoção criada!');
      }
      setShowModal(false);
      fetchPromotions();
    } catch {
      toast.error('Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (promo: Promotion) => {
    if (!confirm(`Excluir "${promo.title}"?`)) return;
    try {
      const supabase = createClient();
      const { error } = await supabase.from('promotions').delete().eq('id', promo.id);
      if (error) throw error;
      toast.success('Promoção excluída!');
      fetchPromotions();
    } catch {
      toast.error('Erro ao excluir.');
    }
  };

  if (loading) {
    return <div className="page-loading"><div className="spinner spinner-lg" /></div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-8)', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>Promoções</h1>
        <button className="btn btn-primary" onClick={openCreate}>
          <HiPlus /> Nova promoção
        </button>
      </div>

      {promotions.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📢</div>
            <div className="empty-state-title">Nenhuma promoção</div>
            <div className="empty-state-text">Crie promoções para destacar na sua página.</div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {promotions.map((promo) => (
            <div className="card" key={promo.id}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flex: 1, minWidth: 0 }}>
                  <div style={{ width: 80, height: 60, borderRadius: '8px', overflow: 'hidden', background: 'var(--bg-dash-card)', flexShrink: 0, border: '1px solid var(--dash-border)' }}>
                    {promo.image_url ? (
                      <img src={promo.image_url} alt={promo.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--dash-text-muted)' }}>
                        <HiPhoto size={24} />
                      </div>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <span style={{ fontWeight: 700, fontSize: 'var(--font-size-base)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{promo.title}</span>
                      <span className={`badge ${promo.is_active ? 'badge-success' : 'badge-gray'}`}>
                        {promo.is_active ? 'Ativa' : 'Inativa'}
                      </span>
                    </div>
                    {promo.description && (
                      <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginTop: 'var(--space-1)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {promo.description}
                      </p>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button className="btn btn-ghost btn-icon" onClick={() => openEdit(promo)}>
                    <HiPencilSquare />
                  </button>
                  <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(promo)} style={{ color: 'var(--color-error)' }}>
                    <HiTrash />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPromo ? 'Editar promoção' : 'Nova promoção'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><HiXMark /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ 
                      width: '100%', 
                      height: 180, 
                      borderRadius: '12px', 
                      overflow: 'hidden', 
                      background: 'var(--dash-bg-hover)', 
                      border: '2px dashed var(--dash-border)',
                      marginBottom: 'var(--space-3)',
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {form.image_url ? (
                        <>
                          <img src={form.image_url} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <button 
                            type="button" 
                            onClick={() => setForm(p => ({ ...p, image_url: '' }))}
                            style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <HiXMark size={14} />
                          </button>
                        </>
                      ) : (
                        <div style={{ color: 'var(--dash-text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <HiPhoto size={40} />
                          <span style={{ fontSize: 'var(--font-size-sm)' }}>Sem imagem</span>
                        </div>
                      )}
                      
                      {uploading && (
                        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px' }}>
                          <div className="spinner" style={{ borderTopColor: 'white' }} />
                        </div>
                      )}
                    </div>
                    
                    <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                      <HiArrowUpTray /> {form.image_url ? 'Trocar imagem' : 'Adicionar foto'}
                      <input type="file" hidden accept="image/*" onChange={handleUpload} disabled={uploading} />
                    </label>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Título</label>
                    <input type="text" className="form-input" value={form.title} onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))} required autoFocus placeholder="Ex: 2 por 1 nas quartas!" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Descrição <span className="form-label-optional">(opcional)</span></label>
                    <textarea className="form-textarea" value={form.description} onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))} rows={3} placeholder="Detalhes da promoção..." />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--font-size-sm)' }}>
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm(p => ({ ...p, is_active: e.target.checked }))} style={{ accentColor: 'var(--dash-gold)' }} />
                    Promoção ativa
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={saving || uploading}>{saving ? 'Salvando...' : 'Salvar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
