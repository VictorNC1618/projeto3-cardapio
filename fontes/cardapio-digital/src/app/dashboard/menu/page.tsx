'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDashboard } from '../DashboardContext';
import { createClient } from '@/lib/supabase/client';
import { MenuCategory, MenuItem } from '@/lib/types/database';
import toast from 'react-hot-toast';
import {
  HiPlus,
  HiPencilSquare,
  HiTrash,
  HiXMark,
  HiChevronDown,
  HiChevronUp,
  HiArrowUpTray,
} from 'react-icons/hi2';

export default function MenuPage() {
  const { business } = useDashboard();
  const [categories, setCategories] = useState<(MenuCategory & { items: MenuItem[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Category modal
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  // Item modal
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemCategoryId, setItemCategoryId] = useState('');
  const [itemForm, setItemForm] = useState({
    name: '',
    description: '',
    price: '',
    image_url: '',
    is_available: true,
    is_featured: false,
  });
  const [savingItem, setSavingItem] = useState(false);
  const [uploadingItemImage, setUploadingItemImage] = useState(false);

  const fetchMenu = useCallback(async () => {
    const supabase = createClient();

    const { data: cats } = await supabase
      .from('menu_categories')
      .select('*')
      .eq('business_id', business.id)
      .order('sort_order');

    const { data: items } = await supabase
      .from('menu_items')
      .select('*')
      .eq('business_id', business.id)
      .order('sort_order');

    const categoriesWithItems = (cats || []).map((cat) => ({
      ...cat,
      items: (items || []).filter((item) => item.category_id === cat.id),
    }));

    setCategories(categoriesWithItems);

    // Expand all categories by default
    if (expandedCategories.size === 0 && cats) {
      setExpandedCategories(new Set(cats.map((c) => c.id)));
    }

    setLoading(false);
  }, [business.id, expandedCategories.size]);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Category CRUD
  const openCreateCategory = () => {
    setEditingCategory(null);
    setCategoryName('');
    setShowCategoryModal(true);
  };

  const openEditCategory = (cat: MenuCategory) => {
    setEditingCategory(cat);
    setCategoryName(cat.name);
    setShowCategoryModal(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCategory(true);
    try {
      const supabase = createClient();
      if (editingCategory) {
        const { error } = await supabase
          .from('menu_categories')
          .update({ name: categoryName })
          .eq('id', editingCategory.id);
        if (error) throw error;
        toast.success('Categoria atualizada!');
      } else {
        const { error } = await supabase.from('menu_categories').insert({
          business_id: business.id,
          name: categoryName,
          sort_order: categories.length,
        });
        if (error) throw error;
        toast.success('Categoria criada!');
      }
      setShowCategoryModal(false);
      fetchMenu();
    } catch {
      toast.error('Erro ao salvar categoria.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: MenuCategory) => {
    if (!confirm(`Excluir a categoria "${cat.name}" e todos os seus itens?`)) return;
    try {
      const supabase = createClient();
      const { error } = await supabase.from('menu_categories').delete().eq('id', cat.id);
      if (error) throw error;
      toast.success('Categoria excluída!');
      fetchMenu();
    } catch {
      toast.error('Erro ao excluir.');
    }
  };

  // Item CRUD
  const openCreateItem = (categoryId: string) => {
    setEditingItem(null);
    setItemCategoryId(categoryId);
    setItemForm({ name: '', description: '', price: '', image_url: '', is_available: true, is_featured: false });
    setShowItemModal(true);
  };

  const openEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setItemCategoryId(item.category_id);
    setItemForm({
      name: item.name,
      description: item.description || '',
      price: item.price.toString(),
      image_url: item.image_url || '',
      is_available: item.is_available,
      is_featured: item.is_featured,
    });
    setShowItemModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingItem(true);
    try {
      const supabase = createClient();
      const price = parseFloat(itemForm.price.replace(',', '.'));

      if (isNaN(price) || price < 0) {
        toast.error('Preço inválido.');
        setSavingItem(false);
        return;
      }

      if (editingItem) {
        const { error } = await supabase
          .from('menu_items')
          .update({
            name: itemForm.name,
            description: itemForm.description || null,
            price,
            image_url: itemForm.image_url || null,
            is_available: itemForm.is_available,
            is_featured: itemForm.is_featured,
            category_id: itemCategoryId,
          })
          .eq('id', editingItem.id);
        if (error) throw error;
        toast.success('Item atualizado!');
      } else {
        const cat = categories.find((c) => c.id === itemCategoryId);
        const { error } = await supabase.from('menu_items').insert({
          business_id: business.id,
          category_id: itemCategoryId,
          name: itemForm.name,
          description: itemForm.description || null,
          price,
          image_url: itemForm.image_url || null,
          is_available: itemForm.is_available,
          is_featured: itemForm.is_featured,
          sort_order: cat ? cat.items.length : 0,
        });
        if (error) throw error;
        toast.success('Item adicionado!');
      }
      setShowItemModal(false);
      fetchMenu();
    } catch {
      toast.error('Erro ao salvar item.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (item: MenuItem) => {
    if (!confirm(`Excluir "${item.name}"?`)) return;
    try {
      const supabase = createClient();
      const { error } = await supabase.from('menu_items').delete().eq('id', item.id);
      if (error) throw error;
      toast.success('Item excluído!');
      fetchMenu();
    } catch {
      toast.error('Erro ao excluir.');
    }
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>Cardápio</h1>
        <button className="btn btn-primary" onClick={openCreateCategory}>
          <HiPlus /> Nova categoria
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">Cardápio vazio</div>
            <div className="empty-state-text">
              Comece criando uma categoria (ex: Entradas, Pratos Principais, Bebidas).
            </div>
            <button className="btn btn-primary" onClick={openCreateCategory}>
              <HiPlus /> Criar categoria
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {categories.map((cat) => (
            <div className="card" key={cat.id} style={{ padding: 0, overflow: 'hidden' }}>
              {/* Category header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-4) var(--space-6)',
                  background: 'var(--dash-bg-secondary)',
                  cursor: 'pointer',
                }}
                onClick={() => toggleCategory(cat.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  {expandedCategories.has(cat.id) ? <HiChevronUp /> : <HiChevronDown />}
                  <h3 style={{ fontWeight: 700, fontSize: 'var(--font-size-base)' }}>{cat.name}</h3>
                  <span className="badge badge-gray">{cat.items.length} itens</span>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }} onClick={(e) => e.stopPropagation()}>
                  <button className="btn btn-ghost btn-sm" onClick={() => openCreateItem(cat.id)}>
                    <HiPlus /> Item
                  </button>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEditCategory(cat)}>
                    <HiPencilSquare />
                  </button>
                  <button
                    className="btn btn-ghost btn-icon btn-sm"
                    onClick={() => handleDeleteCategory(cat)}
                    style={{ color: 'var(--color-error)' }}
                  >
                    <HiTrash />
                  </button>
                </div>
              </div>

              {/* Items */}
              {expandedCategories.has(cat.id) && (
                <div>
                  {cat.items.length === 0 ? (
                    <div style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--dash-text-muted)', fontSize: 'var(--font-size-sm)' }}>
                      Nenhum item nesta categoria.
                    </div>
                  ) : (
                    cat.items.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: 'var(--space-4) var(--space-6)',
                          borderBottom: '1px solid var(--dash-border)',
                          opacity: item.is_available ? 1 : 0.5,
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0, display: 'flex', gap: 'var(--space-4)', alignItems: 'center' }}>
                          {item.image_url && (
                            <img 
                              src={item.image_url} 
                              alt={item.name} 
                              style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} 
                            />
                          )}
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                            <span style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                              {item.name}
                            </span>
                            {!item.is_available && (
                              <span className="badge badge-error" style={{ fontSize: '0.65rem' }}>
                                Indisponível
                              </span>
                            )}
                            {item.is_featured && (
                              <span className="badge badge-warning" style={{ fontSize: '0.65rem' }}>
                                ⭐ Destaque
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--dash-text-muted)', marginTop: 2 }}>
                              {item.description}
                            </div>
                          )}
                        </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                          <span style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)', color: 'var(--dash-gold)' }}>
                            {formatPrice(item.price)}
                          </span>
                          <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
                            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEditItem(item)}>
                              <HiPencilSquare />
                            </button>
                            <button
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => handleDeleteItem(item)}
                              style={{ color: 'var(--color-error)' }}
                            >
                              <HiTrash />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="modal-backdrop" onClick={() => setShowCategoryModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCategory ? 'Editar categoria' : 'Nova categoria'}
              </h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCategoryModal(false)}>
                <HiXMark />
              </button>
            </div>
            <form onSubmit={handleSaveCategory}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Nome da categoria</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Ex: Pratos Principais"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCategoryModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingCategory}>
                  {savingCategory ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Item Modal */}
      {showItemModal && (
        <div className="modal-backdrop" onClick={() => setShowItemModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingItem ? 'Editar item' : 'Novo item'}
              </h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowItemModal(false)}>
                <HiXMark />
              </button>
            </div>
            <form onSubmit={handleSaveItem}>
              <div className="modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
                  
                  <div className="form-group">
                    <label className="form-label">Foto do Item</label>
                    {itemForm.image_url ? (
                      <div style={{ position: 'relative', width: 120, height: 120, borderRadius: 'var(--radius-xl)', overflow: 'hidden', border: '1px solid var(--dash-border)', background: 'white' }}>
                        <img src={itemForm.image_url} alt="Item" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button
                          type="button"
                          onClick={(e) => { e.preventDefault(); setItemForm(p => ({ ...p, image_url: '' })); }}
                          style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.6)', color: 'white', borderRadius: 4, padding: 4, border: 'none', cursor: 'pointer' }}
                        >
                          <HiTrash size={14} />
                        </button>
                      </div>
                    ) : (
                      <div>
                        <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                          {uploadingItemImage ? (
                            <>
                              <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                              Enviando...
                            </>
                          ) : (
                            <>
                              <HiArrowUpTray /> Fazer Upload da Foto
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;

                              setUploadingItemImage(true);
                              const supabase = createClient();
                              try {
                                const ext = file.name.split('.').pop();
                                const fileName = `${business.id}/menu-${Date.now()}.${ext}`;

                                const { error: uploadError } = await supabase.storage
                                  .from('business-assets')
                                  .upload(fileName, file);

                                if (uploadError) throw uploadError;

                                const { data: urlData } = supabase.storage
                                  .from('business-assets')
                                  .getPublicUrl(fileName);

                                setItemForm(p => ({ ...p, image_url: urlData.publicUrl }));
                                toast.success('Foto enviada!');
                              } catch {
                                toast.error('Erro ao enviar foto.');
                              } finally {
                                setUploadingItemImage(false);
                                e.target.value = '';
                              }
                            }}
                            disabled={uploadingItemImage}
                            style={{ display: 'none' }}
                          />
                        </label>
                        <p className="form-hint" style={{ marginTop: 'var(--space-2)' }}>Recomendado: Imagem 1:1 Quadrada (JPEG/PNG)</p>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Nome do item</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Ex: Filé Mignon ao Molho Madeira"
                      value={itemForm.name}
                      onChange={(e) => setItemForm((p) => ({ ...p, name: e.target.value }))}
                      required
                      autoFocus
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Descrição <span className="form-label-optional">(opcional)</span>
                    </label>
                    <textarea
                      className="form-textarea"
                      placeholder="Ingredientes, acompanhamentos..."
                      value={itemForm.description}
                      onChange={(e) => setItemForm((p) => ({ ...p, description: e.target.value }))}
                      rows={3}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Preço (R$)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="29.90"
                      value={itemForm.price}
                      onChange={(e) => setItemForm((p) => ({ ...p, price: e.target.value }))}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 'var(--space-6)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--font-size-sm)' }}>
                      <input
                        type="checkbox"
                        checked={itemForm.is_available}
                        onChange={(e) => setItemForm((p) => ({ ...p, is_available: e.target.checked }))}
                        style={{ accentColor: 'var(--dash-gold)' }}
                      />
                      Disponível
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--font-size-sm)' }}>
                      <input
                        type="checkbox"
                        checked={itemForm.is_featured}
                        onChange={(e) => setItemForm((p) => ({ ...p, is_featured: e.target.checked }))}
                        style={{ accentColor: 'var(--dash-gold)' }}
                      />
                      ⭐ Destaque
                    </label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowItemModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingItem}>
                  {savingItem ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
