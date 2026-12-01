'use client';

import { useState, useEffect } from 'react';
import { useDashboard } from '../DashboardContext';
import { createClient } from '@/lib/supabase/client';
import { AppearanceConfig, getDefaultAppearanceConfig } from '@/lib/types/database';
import { HiLockClosed, HiEye, HiArrowPath, HiArrowUpTray, HiTrash } from 'react-icons/hi2';
import toast from 'react-hot-toast';

const COLOR_PRESETS = [
  { name: 'Ouro Elegante', primary: '#c0a062', background: '#0a0a0a', text: '#ffffff', accent: '#a2834d' },
  { name: 'Vinho Clássico', primary: '#8b2252', background: '#0a0a0a', text: '#ffffff', accent: '#6b1a3f' },
  { name: 'Verde Floresta', primary: '#2d6a4f', background: '#0a0a0a', text: '#ffffff', accent: '#1b4332' },
  { name: 'Azul Noite', primary: '#1d4e89', background: '#0a0a0a', text: '#ffffff', accent: '#163d6b' },
  { name: 'Coral Moderno', primary: '#e07a5f', background: '#0a0a0a', text: '#ffffff', accent: '#c4623f' },
  { name: 'Roxo Premium', primary: '#7c3aed', background: '#0a0a0a', text: '#ffffff', accent: '#5b21b6' },
  { name: 'Minimalista Claro', primary: '#1a1a1a', background: '#ffffff', text: '#1a1a1a', accent: '#333333' },
  { name: 'Rosa Elegante', primary: '#d4a0a0', background: '#0a0a0a', text: '#ffffff', accent: '#b07878' },
];

export default function AppearancePage() {
  const { business, planFeatures, refreshBusiness } = useDashboard();
  const [config, setConfig] = useState<AppearanceConfig>(getDefaultAppearanceConfig());
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [uploadingFloating, setUploadingFloating] = useState(false);
  const [uploadingPopup, setUploadingPopup] = useState(false);
  const [activeTab, setActiveTab] = useState<'colors' | 'hero' | 'sections' | 'footer' | 'popup' | 'cart'>('hero');

  useEffect(() => {
    if (business) {
      const saved = business.appearance_config;
      const defaults = getDefaultAppearanceConfig(business.name);
      if (saved) {
        setConfig({
          ...defaults,
          ...saved,
          colors: { ...defaults.colors, ...saved.colors },
          hero: { ...defaults.hero, ...saved.hero },
          about: { ...defaults.about, ...saved.about },
          menu: { ...defaults.menu, ...saved.menu },
          gallery: { ...defaults.gallery, ...saved.gallery },
          promotions: { ...defaults.promotions, ...saved.promotions },
          contact: { ...defaults.contact, ...saved.contact },
          footer: { ...defaults.footer, ...saved.footer },
          integrations: { ...defaults.integrations, ...saved.integrations },
          cart: saved.cart ? { ...defaults.cart, ...saved.cart } : defaults.cart,
        });
      } else {
        setConfig(defaults);
      }
      setLoading(false);
    }
  }, [business]);

  if (!planFeatures.canEditTheme) {
    return (
      <div>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-8)' }}>
          Aparência
        </h1>
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon"><HiLockClosed /></div>
            <div className="empty-state-title">Recurso do plano Profissional</div>
            <div className="empty-state-text">
              Faça upgrade para o plano Profissional para personalizar a aparência da sua página.
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleSave = async () => {
    if (!business) return;
    setSaving(true);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('businesses')
        .update({ appearance_config: config as unknown as Record<string, unknown> })
        .eq('id', business.id);

      if (error) throw error;
      
      await refreshBusiness();
      toast.success('Aparência salva com sucesso!');
    } catch {
      toast.error('Erro ao salvar aparência');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !business) return;

    setUploadingBg(true);
    const supabase = createClient();
    try {
      const ext = file.name.split('.').pop();
      const fileName = `${business.id}/hero-bg-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('business-assets')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('business-assets')
        .getPublicUrl(fileName);

      updateConfig('hero', 'background_url', urlData.publicUrl);
      toast.success('Imagem enviada com sucesso!');
    } catch {
      toast.error('Erro ao enviar imagem.');
    } finally {
      setUploadingBg(false);
      e.target.value = '';
    }
  };

  const handleUploadFloating = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !business) return;

    setUploadingFloating(true);
    const supabase = createClient();
    try {
      const ext = file.name.split('.').pop();
      const fileName = `${business.id}/hero-float-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('business-assets')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('business-assets')
        .getPublicUrl(fileName);

      updateConfig('hero', 'floating_image_url', urlData.publicUrl);
      toast.success('Imagem 3D enviada com sucesso!');
    } catch {
      toast.error('Erro ao enviar imagem.');
    } finally {
      setUploadingFloating(false);
      e.target.value = '';
    }
  };

  const handleUploadPopup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !business) return;

    setUploadingPopup(true);
    const supabase = createClient();
    try {
      const ext = file.name.split('.').pop();
      const fileName = `${business.id}/promo-popup-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('business-assets')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('business-assets')
        .getPublicUrl(fileName);

      updateConfig('promo_popup', 'image_url', urlData.publicUrl);
      toast.success('Banner do popup enviado!');
    } catch {
      toast.error('Erro ao enviar banner.');
    } finally {
      setUploadingPopup(false);
      e.target.value = '';
    }
  };

  const handleReset = () => {
    if (confirm('Deseja restaurar todas as configurações para o padrão?')) {
      setConfig(getDefaultAppearanceConfig(business?.name));
      toast.success('Configurações restauradas para o padrão');
    }
  };

  const updateConfig = <K extends keyof AppearanceConfig>(
    section: K,
    field: string,
    value: unknown
  ) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...(prev[section] as Record<string, unknown>),
        [field]: value,
      },
    }));
  };

  const applyPreset = (preset: typeof COLOR_PRESETS[0]) => {
    setConfig(prev => ({
      ...prev,
      colors: {
        primary: preset.primary,
        background: preset.background,
        text: preset.text,
        accent: preset.accent,
      },
    }));
    toast.success(`Paleta "${preset.name}" aplicada!`);
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner spinner-lg" />
        <p className="page-loading-text">Carregando...</p>
      </div>
    );
  }

  const TABS = [
    { id: 'hero' as const, label: 'Hero / Abertura' },
    { id: 'colors' as const, label: 'Cores' },
    { id: 'sections' as const, label: 'Seções' },
    { id: 'popup' as const, label: 'Pop-up Promo' },
    { id: 'cart' as const, label: 'Carrinho WhatsApp' },
    { id: 'footer' as const, label: 'Rodapé' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>Aparência</h1>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--dash-text-muted)', marginTop: 'var(--space-1)' }}>
            Personalize o visual da sua página pública
          </p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <button className="btn btn-secondary btn-sm" onClick={handleReset} title="Restaurar padrão">
            <HiArrowPath /> Restaurar
          </button>
          {business && (
            <a
              href={`/r/${business.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <HiEye /> Visualizar
            </a>
          )}
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2, borderTopColor: 'black' }} />
                Salvando...
              </>
            ) : 'Salvar alterações'}
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: 'var(--space-1)', marginBottom: 'var(--space-6)', borderBottom: '1px solid var(--dash-border)', paddingBottom: '0' }}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: 'var(--space-3) var(--space-5)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: activeTab === tab.id ? 600 : 400,
              color: activeTab === tab.id ? 'var(--dash-gold)' : 'var(--dash-text-muted)',
              borderBottom: activeTab === tab.id ? '2px solid var(--dash-gold)' : '2px solid transparent',
              background: 'transparent',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              marginBottom: '-1px',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Hero Tab */}
      {activeTab === 'hero' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Seção de Abertura (Hero)</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
            <div className="form-group">
              <label className="form-label">Subtítulo</label>
              <input
                className="form-input"
                value={config.hero.subtitle}
                onChange={(e) => updateConfig('hero', 'subtitle', e.target.value)}
                placeholder="Ex: Experiência & Sabor"
              />
              <span className="form-hint" style={{ color: 'var(--dash-text-muted)' }}>Aparece em destaque acima do título principal</span>
            </div>

            <div className="form-group">
              <label className="form-label">Título Principal</label>
              <input
                className="form-input"
                value={config.hero.title}
                onChange={(e) => updateConfig('hero', 'title', e.target.value)}
                placeholder="Ex: A arte de viver bem."
              />
              <span className="form-hint" style={{ color: 'var(--dash-text-muted)' }}>A frase de impacto principal do seu site</span>
            </div>

            <div className="form-group">
              <label className="form-label">Descrição</label>
              <textarea
                className="form-textarea"
                value={config.hero.description}
                onChange={(e) => updateConfig('hero', 'description', e.target.value)}
                placeholder="Um breve texto sobre o que torna seu negócio especial..."
                rows={3}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Texto do Botão</label>
              <input
                className="form-input"
                value={config.hero.button_text}
                onChange={(e) => updateConfig('hero', 'button_text', e.target.value)}
                placeholder="Ex: Ver Cardápio"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mídia de Fundo (Imagem ou Vídeo)</label>
              
              {config.hero.background_url ? (
                <div style={{ position: 'relative', width: '100%', maxWidth: 400, aspectRatio: '16/9', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--dash-border)' }}>
                  {config.hero.background_url.match(/\.(mp4|webm|ogg)$/i) ? (
                    <video src={config.hero.background_url} autoPlay loop muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <img src={config.hero.background_url} alt="Fundo Hero" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  )}
                  <button
                    onClick={() => updateConfig('hero', 'background_url', '')}
                    className="btn btn-secondary btn-sm"
                    style={{ position: 'absolute', top: 'var(--space-2)', right: 'var(--space-2)', background: 'rgba(0,0,0,0.6)', color: 'white', border: 'none' }}
                  >
                    <HiTrash /> Remover
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
                  <label className="btn btn-secondary">
                    {uploadingBg ? (
                      <>
                        <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <HiArrowUpTray /> Fazer Upload
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleUploadBg}
                      disabled={uploadingBg}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <span style={{ color: 'var(--dash-text-muted)', fontSize: 'var(--font-size-sm)' }}>ou cole uma URL</span>
                  <input
                    className="form-input"
                    value={config.hero.background_url}
                    onChange={(e) => updateConfig('hero', 'background_url', e.target.value)}
                    placeholder="https://..."
                    style={{ flex: 1 }}
                  />
                </div>
              )}
              <span className="form-hint" style={{ color: 'var(--dash-text-muted)', marginTop: 'var(--space-2)' }}>
                Se nenhuma for escolhida, a imagem de banner do negócio será utilizada. Para vídeos, use MP4 curtos.
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Imagem Flutuante 3D (Opcional)</label>
              
              {config.hero.floating_image_url ? (
                <div style={{ position: 'relative', width: '100%', maxWidth: 200, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--dash-border)', background: 'repeating-conic-gradient(#80808033 0% 25%, transparent 0% 50%) 50% / 20px 20px' }}>
                  <img src={config.hero.floating_image_url} alt="Flutuante Hero" style={{ width: '100%', height: 'auto', display: 'block' }} />
                  <button
                    onClick={() => updateConfig('hero', 'floating_image_url', '')}
                    className="btn btn-secondary btn-sm"
                    style={{ position: 'absolute', top: 'var(--space-2)', right: 'var(--space-2)', background: 'rgba(0,0,0,0.6)', color: 'white', border: 'none' }}
                  >
                    <HiTrash /> Remover
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
                  <label className="btn btn-secondary">
                    {uploadingFloating ? (
                      <>
                        <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <HiArrowUpTray /> Upload PNG
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/png"
                      onChange={handleUploadFloating}
                      disabled={uploadingFloating}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <span style={{ color: 'var(--dash-text-muted)', fontSize: 'var(--font-size-sm)' }}>Apenas PNG Transparente</span>
                </div>
              )}
              <span className="form-hint" style={{ color: 'var(--dash-text-muted)', marginTop: 'var(--space-2)' }}>
                Esta imagem tem um efeito "Parallax 3D" à medida que as pessoas rolam a tela. Ex: Uma foto de um prato ou drink com o fundo transparente. Faça upload com PNG sem fundo.
              </span>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-6)', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--font-size-sm)' }}>
                <input
                  type="checkbox"
                  checked={config.hero.show_logo}
                  onChange={(e) => updateConfig('hero', 'show_logo', e.target.checked)}
                  style={{ accentColor: 'var(--dash-gold)' }}
                />
                Exibir logo na abertura
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--font-size-sm)' }}>
                <input
                  type="checkbox"
                  checked={config.hero.show_scroll_indicator}
                  onChange={(e) => updateConfig('hero', 'show_scroll_indicator', e.target.checked)}
                  style={{ accentColor: 'var(--dash-gold)' }}
                />
                Exibir indicador de scroll
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Colors Tab */}
      {activeTab === 'colors' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* Presets */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Paletas Prontas</h2>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 'var(--space-3)' }}>
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => applyPreset(preset)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-3) var(--space-4)',
                      background: 'var(--dash-bg-primary)',
                      border: config.colors.primary === preset.primary ? `2px solid var(--dash-gold)` : '1px solid var(--dash-border)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      background: preset.primary,
                      border: '2px solid rgba(255,255,255,0.1)',
                      flexShrink: 0,
                    }} />
                    <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 500, color: 'var(--dash-text-primary)' }}>{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Custom Colors */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Cores Personalizadas</h2>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-5)' }}>
                <div className="form-group">
                  <label className="form-label">Cor Principal</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <input
                      type="color"
                      value={config.colors.primary}
                      onChange={(e) => updateConfig('colors', 'primary', e.target.value)}
                      style={{ width: 44, height: 36, border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                    />
                    <input
                      className="form-input"
                      value={config.colors.primary}
                      onChange={(e) => updateConfig('colors', 'primary', e.target.value)}
                      style={{ fontFamily: 'monospace' }}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Cor de Fundo</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <input
                      type="color"
                      value={config.colors.background}
                      onChange={(e) => updateConfig('colors', 'background', e.target.value)}
                      style={{ width: 44, height: 36, border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                    />
                    <input
                      className="form-input"
                      value={config.colors.background}
                      onChange={(e) => updateConfig('colors', 'background', e.target.value)}
                      style={{ fontFamily: 'monospace' }}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Cor do Texto</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <input
                      type="color"
                      value={config.colors.text}
                      onChange={(e) => updateConfig('colors', 'text', e.target.value)}
                      style={{ width: 44, height: 36, border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                    />
                    <input
                      className="form-input"
                      value={config.colors.text}
                      onChange={(e) => updateConfig('colors', 'text', e.target.value)}
                      style={{ fontFamily: 'monospace' }}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Cor de Acento</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <input
                      type="color"
                      value={config.colors.accent}
                      onChange={(e) => updateConfig('colors', 'accent', e.target.value)}
                      style={{ width: 44, height: 36, border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                    />
                    <input
                      className="form-input"
                      value={config.colors.accent}
                      onChange={(e) => updateConfig('colors', 'accent', e.target.value)}
                      style={{ fontFamily: 'monospace' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sections Tab */}
      {activeTab === 'sections' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* About */}
          <div className="card">
            <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 className="card-title">Seção Sobre</h2>
              <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--font-size-sm)' }}>
                <input
                  type="checkbox"
                  checked={config.about.is_visible}
                  onChange={(e) => updateConfig('about', 'is_visible', e.target.checked)}
                  style={{ accentColor: 'var(--dash-gold)' }}
                />
                Exibir seção
              </label>
            </div>
            {config.about.is_visible && (
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
                <div className="form-group">
                  <label className="form-label">Título da seção</label>
                  <input
                    className="form-input"
                    value={config.about.title}
                    onChange={(e) => updateConfig('about', 'title', e.target.value)}
                    placeholder="Ex: Nossa História"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Texto sobre o negócio</label>
                  <textarea
                    className="form-textarea"
                    value={config.about.text}
                    onChange={(e) => updateConfig('about', 'text', e.target.value)}
                    placeholder="Deixe vazio para usar a descrição do negócio..."
                    rows={4}
                  />
                  <span className="form-hint" style={{ color: 'var(--dash-text-muted)' }}>Se vazio, usa a descrição padrão do negócio</span>
                </div>
              </div>
            )}
          </div>

          {/* Menu */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Seção Cardápio</h2>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label">Subtítulo</label>
                  <input
                    className="form-input"
                    value={config.menu.subtitle}
                    onChange={(e) => updateConfig('menu', 'subtitle', e.target.value)}
                    placeholder="Ex: O que oferecemos"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Título</label>
                  <input
                    className="form-input"
                    value={config.menu.title}
                    onChange={(e) => updateConfig('menu', 'title', e.target.value)}
                    placeholder="Ex: Nosso Cardápio"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Gallery */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Seção Galeria</h2>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Título</label>
                <input
                  className="form-input"
                  value={config.gallery.title}
                  onChange={(e) => updateConfig('gallery', 'title', e.target.value)}
                  placeholder="Ex: Galeria"
                />
              </div>
            </div>
          </div>

          {/* Promotions */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Seção Promoções</h2>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Título</label>
                <input
                  className="form-input"
                  value={config.promotions.title}
                  onChange={(e) => updateConfig('promotions', 'title', e.target.value)}
                  placeholder="Ex: Experiências Especiais"
                />
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Seção Contato</h2>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Título</label>
                <input
                  className="form-input"
                  value={config.contact.title}
                  onChange={(e) => updateConfig('contact', 'title', e.target.value)}
                  placeholder="Ex: Visite-nos"
                />
              </div>
            </div>
          </div>

          {/* Integrations */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Google Maps & Avaliações</h2>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Código de Incorporação (Embed HTML)</label>
                <textarea
                  className="form-textarea"
                  value={config.integrations?.google_reviews_embed || ''}
                  onChange={(e) => updateConfig('integrations', 'google_reviews_embed', e.target.value)}
                  placeholder='Ex: <iframe src="https://www.google.com/maps/embed?..." width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>'
                  rows={4}
                />
                <span className="form-hint" style={{ color: 'var(--dash-text-muted)' }}>
                  Cole aqui o código HTML de compartilhamento do Google Maps ou widget de avaliações de terceiros (como ElfSight). Ele será renderizado após a seção de localização.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Tab */}
      {activeTab === 'footer' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Rodapé</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--font-size-sm)' }}>
              <input
                type="checkbox"
                checked={config.footer.show_socials}
                onChange={(e) => updateConfig('footer', 'show_socials', e.target.checked)}
                style={{ accentColor: 'var(--dash-gold)' }}
              />
              Exibir ícones de redes sociais
            </label>
            <div className="form-group">
              <label className="form-label">Texto de copyright</label>
              <input
                className="form-input"
                value={config.footer.copyright_text}
                onChange={(e) => updateConfig('footer', 'copyright_text', e.target.value)}
                placeholder="Deixe vazio para usar o padrão"
              />
              <span className="form-hint" style={{ color: 'var(--dash-text-muted)' }}>
                Padrão: &quot;© {new Date().getFullYear()} {business?.name}. Todos os direitos reservados.&quot;
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Popup Tab */}
      {activeTab === 'popup' && (
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 className="card-title">Pop-up de Promoção</h2>
            <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--font-size-sm)' }}>
              <input
                type="checkbox"
                checked={config.promo_popup?.is_enabled || false}
                onChange={(e) => updateConfig('promo_popup', 'is_enabled', e.target.checked)}
                style={{ accentColor: 'var(--dash-gold)' }}
              />
              Ativar pop-up automático
            </label>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
            <div className="form-group">
              <label className="form-label">Banner do Pop-up</label>
              {config.promo_popup?.image_url ? (
                <div style={{ position: 'relative', width: '100%', maxWidth: 400, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--dash-border)' }}>
                  <img src={config.promo_popup.image_url} alt="Popup Banner" style={{ width: '100%', height: 'auto', display: 'block' }} />
                  <button
                    onClick={() => updateConfig('promo_popup', 'image_url', '')}
                    className="btn btn-secondary btn-sm"
                    style={{ position: 'absolute', top: 'var(--space-2)', right: 'var(--space-2)', background: 'rgba(0,0,0,0.6)', color: 'white', border: 'none' }}
                  >
                    <HiTrash /> Remover
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
                  <label className="btn btn-secondary">
                    {uploadingPopup ? 'Enviando...' : <><HiArrowUpTray /> Upload Banner</>}
                    <input type="file" accept="image/*" onChange={handleUploadPopup} disabled={uploadingPopup} style={{ display: 'none' }} />
                  </label>
                </div>
              )}
              <span className="form-hint" style={{ color: 'var(--dash-text-muted)', marginTop: 'var(--space-2)' }}>
                Este banner aparecerá centralizado em um pop-up assim que o cliente entrar na página.
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Título do Pop-up</label>
              <input
                className="form-input"
                value={config.promo_popup?.title || ''}
                onChange={(e) => updateConfig('promo_popup', 'title', e.target.value)}
                placeholder="Ex: Oferta Especial!"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Descrição curta</label>
              <textarea
                className="form-textarea"
                value={config.promo_popup?.description || ''}
                onChange={(e) => updateConfig('promo_popup', 'description', e.target.value)}
                placeholder="Explique rapidamente a promoção..."
                rows={2}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Texto do Botão</label>
              <input
                className="form-input"
                value={config.promo_popup?.button_text || ''}
                onChange={(e) => updateConfig('promo_popup', 'button_text', e.target.value)}
                placeholder="Ex: Ver Promoções"
              />
            </div>
          </div>
        </div>
      )}

      {/* Cart Tab */}
      {activeTab === 'cart' && (
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 className="card-title">Carrinho de Compras (WhatsApp)</h2>
            {!planFeatures.hasCart ? (
              <span className="badge badge-primary" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <HiLockClosed size={12} /> Plano Pro
              </span>
            ) : (
              <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--font-size-sm)' }}>
                <input
                  type="checkbox"
                  checked={config.cart?.is_enabled || false}
                  onChange={(e) => updateConfig('cart', 'is_enabled', e.target.checked)}
                  style={{ accentColor: 'var(--dash-gold)' }}
                />
                Ativar carrinho no site
              </label>
            )}
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
            {!planFeatures.hasCart ? (
              <div className="empty-state" style={{ padding: 'var(--space-8) 0' }}>
                <div className="empty-state-icon"><HiLockClosed /></div>
                <div className="empty-state-title">Recurso Exclusivo do Plano Profissional</div>
                <div className="empty-state-text">
                  Permita que seus clientes montem um pedido e enviem diretamente para seu WhatsApp.
                </div>
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">Texto do Botão de Finalização</label>
                  <input
                    className="form-input"
                    value={config.cart?.button_text || 'Finalizar Pedido'}
                    onChange={(e) => updateConfig('cart', 'button_text', e.target.value)}
                    placeholder="Ex: Enviar Pedido via WhatsApp"
                  />
                  <span className="form-hint" style={{ color: 'var(--dash-text-muted)', marginTop: 'var(--space-2)' }}>
                    Este é o botão que aparece dentro do carrinho quando o cliente está pronto para pedir.
                  </span>
                </div>
                
                <div 
                  style={{ 
                    padding: 'var(--space-4)', 
                    background: 'rgba(192, 160, 98, 0.1)', 
                    border: '1px solid rgba(192, 160, 98, 0.2)', 
                    borderRadius: 'var(--radius-lg)',
                    color: 'var(--dash-text-muted)',
                    fontSize: 'var(--font-size-sm)',
                    lineHeight: '1.5'
                  }}
                >
                  <strong>Como funciona:</strong> Ao ativar o carrinho, cada item do seu cardápio que possuir preço ganhará um botão de &quot;Adicionar&quot;. O cliente poderá revisar o pedido, informar o nome e enviar tudo formatado diretamente para seu WhatsApp cadastrado.
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
