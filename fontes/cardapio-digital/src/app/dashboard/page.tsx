'use client';

import { useState } from 'react';
import { useDashboard } from './DashboardContext';
import { createClient } from '@/lib/supabase/client';
import toast from 'react-hot-toast';
import { HiArrowUpTray, HiTrash } from 'react-icons/hi2';
import { OpeningHours, DayHours } from '@/lib/types/database';

const DAY_LABELS: Record<string, string> = {
  monday: 'Segunda',
  tuesday: 'Terça',
  wednesday: 'Quarta',
  thursday: 'Quinta',
  friday: 'Sexta',
  saturday: 'Sábado',
  sunday: 'Domingo',
};

const DEFAULT_HOURS: DayHours = { open: '08:00', close: '22:00', closed: false };

const DEFAULT_OPENING_HOURS: OpeningHours = {
  monday: { ...DEFAULT_HOURS },
  tuesday: { ...DEFAULT_HOURS },
  wednesday: { ...DEFAULT_HOURS },
  thursday: { ...DEFAULT_HOURS },
  friday: { ...DEFAULT_HOURS },
  saturday: { ...DEFAULT_HOURS },
  sunday: { open: '08:00', close: '16:00', closed: false },
};

export default function DashboardInfoPage() {
  const { business, refreshBusiness } = useDashboard();
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [name, setName] = useState(business.name);
  const [logoUrl, setLogoUrl] = useState(business.logo_url || '');
  const [description, setDescription] = useState(business.description || '');
  const [phoneWhatsapp, setPhoneWhatsapp] = useState(business.phone_whatsapp || '');
  const [address, setAddress] = useState(business.address || '');
  const [openingHours, setOpeningHours] = useState<OpeningHours>(
    (business.opening_hours as OpeningHours) || DEFAULT_OPENING_HOURS
  );

  const handleHoursChange = (day: keyof OpeningHours, field: keyof DayHours, value: string | boolean) => {
    setOpeningHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value,
      },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('businesses')
        .update({
          name,
          description: description || null,
          phone_whatsapp: phoneWhatsapp || null,
          address: address || null,
          opening_hours: openingHours,
          logo_url: logoUrl || null,
        })
        .eq('id', business.id);

      if (error) throw error;

      toast.success('Informações salvas!');
      await refreshBusiness();
    } catch {
      toast.error('Erro ao salvar informações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-8)' }}>
        Informações do negócio
      </h1>

      <form onSubmit={handleSave}>
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h2 className="card-title">Dados gerais</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
            <div className="form-group">
              <label className="form-label">Logomarca</label>
              {logoUrl ? (
                <div style={{ position: 'relative', width: 120, height: 120, borderRadius: 'var(--radius-xl)', overflow: 'hidden', border: '1px solid var(--dash-border)', background: 'white' }}>
                  <img src={logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); setLogoUrl(''); }}
                    style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.6)', color: 'white', borderRadius: 4, padding: 4, border: 'none', cursor: 'pointer' }}
                  >
                    <HiTrash size={14} />
                  </button>
                </div>
              ) : (
                <div>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                    {uploadingLogo ? (
                      <>
                        <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <HiArrowUpTray /> Fazer Upload da Logo
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        setUploadingLogo(true);
                        const supabase = createClient();
                        try {
                          const ext = file.name.split('.').pop();
                          const fileName = `${business.id}/logo-${Date.now()}.${ext}`;

                          const { error: uploadError } = await supabase.storage
                            .from('business-assets')
                            .upload(fileName, file);

                          if (uploadError) throw uploadError;

                          const { data: urlData } = supabase.storage
                            .from('business-assets')
                            .getPublicUrl(fileName);

                          setLogoUrl(urlData.publicUrl);
                          toast.success('Logo enviada! Salve para aplicar.');
                        } catch {
                          toast.error('Erro ao enviar logo.');
                        } finally {
                          setUploadingLogo(false);
                          e.target.value = '';
                        }
                      }}
                      disabled={uploadingLogo}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <p className="form-hint" style={{ marginTop: 'var(--space-2)' }}>Recomendado: Imagem PNG com fundo transparente</p>
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Nome do negócio</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Descrição</label>
              <textarea
                className="form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fale sobre seu negócio..."
                rows={4}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--space-4)' }}>
              <div className="form-group">
                <label className="form-label">WhatsApp</label>
                <input
                  type="text"
                  className="form-input"
                  value={phoneWhatsapp}
                  onChange={(e) => setPhoneWhatsapp(e.target.value)}
                  placeholder="(11) 99999-9999"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Endereço</label>
                <input
                  type="text"
                  className="form-input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Rua, número — Cidade/UF"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h2 className="card-title">Horário de funcionamento</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {(Object.keys(DAY_LABELS) as Array<keyof OpeningHours>).map((day) => (
              <div
                key={day}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-4)',
                  flexWrap: 'wrap',
                  padding: 'var(--space-3) 0',
                  borderBottom: day !== 'sunday' ? '1px solid var(--dash-border)' : 'none',
                }}
              >
                <div style={{ width: 100, fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                  {DAY_LABELS[day]}
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    cursor: 'pointer',
                    fontSize: 'var(--font-size-sm)',
                    color: openingHours[day].closed ? 'var(--color-error)' : 'var(--color-success)',
                    fontWeight: 500,
                    minWidth: 90,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={!openingHours[day].closed}
                    onChange={(e) => handleHoursChange(day, 'closed', !e.target.checked)}
                    style={{ accentColor: 'var(--color-primary)' }}
                  />
                  {openingHours[day].closed ? 'Fechado' : 'Aberto'}
                </label>

                {!openingHours[day].closed && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <input
                      type="time"
                      className="form-input"
                      value={openingHours[day].open}
                      onChange={(e) => handleHoursChange(day, 'open', e.target.value)}
                      style={{ width: 'auto', padding: 'var(--space-2) var(--space-3)' }}
                    />
                    <span style={{ color: 'var(--dash-text-muted)' }}>até</span>
                    <input
                      type="time"
                      className="form-input"
                      value={openingHours[day].close}
                      onChange={(e) => handleHoursChange(day, 'close', e.target.value)}
                      style={{ width: 'auto', padding: 'var(--space-2) var(--space-3)' }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
            {saving ? (
              <>
                <span
                  className="spinner"
                  style={{ width: 16, height: 16, borderWidth: 2, borderTopColor: 'black' }}
                />
                Salvando...
              </>
            ) : (
              'Salvar informações'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
