'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDashboard } from '../DashboardContext';
import { createClient } from '@/lib/supabase/client';
import { BusinessPhoto } from '@/lib/types/database';
import toast from 'react-hot-toast';
import { HiPlus, HiTrash } from 'react-icons/hi2';

export default function PhotosPage() {
  const { business, planFeatures } = useDashboard();
  const [photos, setPhotos] = useState<BusinessPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchPhotos = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('business_photos')
      .select('*')
      .eq('business_id', business.id)
      .order('sort_order');
    setPhotos(data || []);
    setLoading(false);
  }, [business.id]);

  useEffect(() => {
    fetchPhotos();
  }, [fetchPhotos]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Check photo limit
    if (photos.length + files.length > planFeatures.maxPhotos) {
      toast.error(`Limite de ${planFeatures.maxPhotos} fotos no seu plano.`);
      return;
    }

    setUploading(true);
    const supabase = createClient();

    try {
      for (const file of Array.from(files)) {
        const ext = file.name.split('.').pop();
        const fileName = `${business.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('business-assets')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('business-assets')
          .getPublicUrl(fileName);

        await supabase.from('business_photos').insert({
          business_id: business.id,
          url: urlData.publicUrl,
          sort_order: photos.length,
        });
      }

      toast.success('Fotos adicionadas!');
      fetchPhotos();
    } catch {
      toast.error('Erro ao fazer upload.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (photo: BusinessPhoto) => {
    if (!confirm('Excluir esta foto?')) return;
    try {
      const supabase = createClient();
      const { error } = await supabase.from('business_photos').delete().eq('id', photo.id);
      if (error) throw error;
      toast.success('Foto excluída!');
      fetchPhotos();
    } catch {
      toast.error('Erro ao excluir.');
    }
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-8)', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>Fotos</h1>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--dash-text-muted)', marginTop: 'var(--space-1)' }}>
            {photos.length}/{planFeatures.maxPhotos === Infinity ? '∞' : planFeatures.maxPhotos} fotos
          </p>
        </div>
        <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
          {uploading ? (
            <>
              <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2, borderTopColor: 'black' }} />
              Enviando...
            </>
          ) : (
            <>
              <HiPlus /> Adicionar fotos
            </>
          )}
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleUpload}
            disabled={uploading}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      {photos.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📸</div>
            <div className="empty-state-title">Nenhuma foto</div>
            <div className="empty-state-text">
              Adicione fotos do seu negócio para enriquecer sua página.
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
          {photos.map((photo) => (
            <div
              key={photo.id}
              style={{
                position: 'relative',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                aspectRatio: '1',
                border: '1px solid var(--dash-border)',
              }}
            >
              <img
                src={photo.url}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <button
                onClick={() => handleDelete(photo)}
                style={{
                  position: 'absolute',
                  top: 'var(--space-2)',
                  right: 'var(--space-2)',
                  background: 'rgba(0,0,0,0.6)',
                  color: 'white',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background var(--transition-fast)',
                }}
              >
                <HiTrash />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
