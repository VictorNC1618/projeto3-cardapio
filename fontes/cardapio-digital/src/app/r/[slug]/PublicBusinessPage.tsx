'use client';

import { Business, MenuCategoryWithItems, BusinessPhoto, Promotion, OpeningHours, AppearanceConfig, getDefaultAppearanceConfig, PLAN_FEATURES, MenuItem } from '@/lib/types/database';
import { HiMapPin, HiClock, HiBars3, HiXMark, HiShoppingCart, HiPlus, HiMinus, HiTrash } from 'react-icons/hi2';
import { FaWhatsapp } from 'react-icons/fa';
import './public-page.css';
import { useEffect, useState, useMemo } from 'react';

interface Props {
  business: Business;
  categories: MenuCategoryWithItems[];
  photos: BusinessPhoto[];
  promotions: Promotion[];
}

const DAY_LABELS: Record<string, string> = {
  monday: 'Segunda',
  tuesday: 'Terça',
  wednesday: 'Quarta',
  thursday: 'Quinta',
  friday: 'Sexta',
  saturday: 'Sábado',
  sunday: 'Domingo',
};

export default function PublicBusinessPage({ business, categories, photos, promotions }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPromoPopup, setShowPromoPopup] = useState(false);
  const [cart, setCart] = useState<{ item: MenuItem; quantity: number }[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>('delivery');
  const [customerAddress, setCustomerAddress] = useState('');
  const [addressReference, setAddressReference] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'cash' | 'card'>('pix');
  const [changeFor, setChangeFor] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    // Scroll reveal observer
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          // Optional: stop observing once revealed
          // observer.unobserve(entry.target); 
        }
      });
    }, {
      root: null,
      rootMargin: '0px',
      threshold: 0.15,
    });

    const elements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');
    elements.forEach(el => observer.observe(el));

    return () => {
      elements.forEach(el => observer.unobserve(el));
      observer.disconnect();
    };
  }, [categories, photos, promotions]);

  // Merge saved config with defaults (so missing keys get fallback values)
  const config: AppearanceConfig = useMemo(() => {
    const defaults = getDefaultAppearanceConfig(business.name);
    const saved = business.appearance_config;
    if (!saved) return defaults;

    return {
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
      promo_popup: saved.promo_popup ? { ...defaults.promo_popup, ...saved.promo_popup } : defaults.promo_popup,
      cart: saved.cart ? { ...defaults.cart, ...saved.cart } : defaults.cart,
    } as AppearanceConfig;
  }, [business]);

  const planFeatures = useMemo(() => PLAN_FEATURES[business.plan], [business.plan]);
  const isCartEnabled = useMemo(() => planFeatures.hasCart && config.cart?.is_enabled, [planFeatures.hasCart, config.cart?.is_enabled]);

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.item.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.item.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
    // Optional: show a small toast or visual feedback
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((i) => i.item.id !== itemId));
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev.map((i) => {
        if (i.item.id === itemId) {
          const newQty = Math.max(1, i.quantity + delta);
          return { ...i, quantity: newQty };
        }
        return i;
      })
    );
  };

  const cartTotal = useMemo(() => {
    return cart.reduce((total, i) => total + (i.item.price || 0) * i.quantity, 0);
  }, [cart]);

  const openWhatsApp = (message: string) => {
    if (!business.phone_whatsapp) {
      alert('Este negócio ainda não cadastrou um WhatsApp para contato.');
      return;
    }
    const phone = business.phone_whatsapp.replace(/\D/g, '');
    const fullPhone = phone.startsWith('55') ? phone : `55${phone}`;
    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleSendOrder = () => {
    if (!customerName.trim()) {
      alert('Por favor, informe seu nome antes de enviar o pedido.');
      return;
    }
    if (!customerPhone.trim()) {
      alert('Por favor, informe um telefone para contato.');
      return;
    }
    if (orderType === 'delivery' && !customerAddress.trim()) {
      alert('Por favor, informe o endereço de entrega.');
      return;
    }

    const paymentLabels: Record<typeof paymentMethod, string> = {
      pix: 'Pix',
      cash: 'Dinheiro',
      card: 'Cartão',
    };

    let message = `*NOVO PEDIDO*\n\n`;
    message += `👤 *Cliente:* ${customerName}\n`;
    message += `📱 *Telefone:* ${customerPhone}\n`;
    message += `📦 *Tipo:* ${orderType === 'delivery' ? 'Entrega 🛵' : 'Retirada no local 🏠'}\n`;
    if (orderType === 'delivery') {
      message += `📍 *Endereço:* ${customerAddress}\n`;
      if (addressReference.trim()) message += `🗺️ *Referência:* ${addressReference}\n`;
    }

    message += `\n*ITENS DO PEDIDO:*\n`;
    cart.forEach((i) => {
      message += `• ${i.quantity}x ${i.item.name} - ${formatPrice((i.item.price || 0) * i.quantity)}\n`;
    });
    message += `\n💰 *TOTAL: ${formatPrice(cartTotal)}*\n`;

    message += `\n💳 *Pagamento:* ${paymentLabels[paymentMethod]}`;
    if (paymentMethod === 'cash' && changeFor.trim()) {
      message += ` (troco para ${changeFor})`;
    }
    if (orderNotes.trim()) {
      message += `\n📝 *Observações:* ${orderNotes}`;
    }

    openWhatsApp(message);
    setCart([]);
    setIsCartOpen(false);
  };

  useEffect(() => {
    // Show promo popup if enabled and has an image or title
    if (config.promo_popup?.is_enabled && (config.promo_popup.image_url || config.promo_popup.title)) {
      const timer = setTimeout(() => {
        setShowPromoPopup(true);
      }, 1500); // Small delay for better UX
      return () => clearTimeout(timer);
    }
  }, [config.promo_popup]);


  const formatPrice = (price: number) => {
    return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const getWhatsAppLink = () => {
    if (!business.phone_whatsapp) return '#';
    const phone = business.phone_whatsapp.replace(/\D/g, '');
    const fullPhone = phone.startsWith('55') ? phone : `55${phone}`;
    return `https://wa.me/${fullPhone}?text=${encodeURIComponent(`Olá! Vi a página de vocês e gostaria de mais informações.`)}`;
  };

  const openingHours = business.opening_hours as OpeningHours | null;

  // Hero background: custom bg > banner > fallback
  const heroBgUrl = config.hero.background_url || business.banner_url || '';

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const aboutText = config.about.text
    || business.description
    || `${business.name} é o lugar perfeito para quem busca um ambiente agradável e um serviço de excelência. Venha nos visitar e torne seu dia mais especial.`;

  const copyrightText = config.footer.copyright_text
    || `© ${new Date().getFullYear()} ${business.name}. Todos os direitos reservados.`;

  return (
    <div
      className="public-page"
      style={{
        '--theme-color': config.colors.primary,
        '--theme-accent': config.colors.accent,
        '--bg-dark-base': config.colors.background,
        '--text-primary-dark': config.colors.text,
      } as React.CSSProperties}
    >
      
      {/* Navigation */}
      <nav className={`public-nav ${scrolled || mobileMenuOpen ? 'scrolled' : ''}`}>
        <div className="public-nav-container">
          <div className="public-nav-brand" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {business.logo_url && (
              <img 
                src={business.logo_url} 
                alt={`${business.name} logo`} 
                style={{ height: '32px', width: '32px', objectFit: 'contain', borderRadius: '4px' }} 
              />
            )}
            {business.name}
          </div>

          <div className="public-nav-links">
            {config.about.is_visible && <button onClick={() => scrollToSection('about')}>Sobre</button>}
            {categories.length > 0 && <button onClick={() => scrollToSection('menu')}>Cardápio</button>}
            {photos.length > 0 && <button onClick={() => scrollToSection('gallery')}>Galeria</button>}
            <button onClick={() => scrollToSection('contact')}>Contato</button>
          </div>

          <button className="public-nav-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <HiXMark /> : <HiBars3 />}
          </button>
        </div>

        {/* Mobile Menu */}
        <div className={`public-nav-mobile ${mobileMenuOpen ? 'open' : ''}`}>
          <div className="public-nav-mobile-links">
            {config.about.is_visible && (
              <button onClick={() => scrollToSection('about')}>
                Sobre o Negócio
              </button>
            )}
            {categories.length > 0 && (
              <button onClick={() => scrollToSection('menu')}>
                Nosso Cardápio
              </button>
            )}
            {photos.length > 0 && (
              <button onClick={() => scrollToSection('gallery')}>
                Galeria de Fotos
              </button>
            )}
            <button onClick={() => scrollToSection('contact')}>
              Onde Estamos
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="public-hero-section">
        {/* Background */}
        <div className="public-hero-bg">
          {heroBgUrl && heroBgUrl.match(/\.(mp4|webm|ogg)$/i) ? (
            <video 
              src={heroBgUrl} 
              autoPlay 
              loop 
              muted 
              playsInline 
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : heroBgUrl ? (
            <img src={heroBgUrl} alt={business.name} />
          ) : (
            <div className="public-hero-bg-fallback" />
          )}
          <div className="public-hero-overlay" />
        </div>

        {/* Content */}
        <div className="public-hero-content">
          {config.hero.show_logo && business.logo_url && (
            <div className="public-hero-logo">
              <img src={business.logo_url} alt="Logo" />
            </div>
          )}
          
          {config.hero.subtitle && (
            <h2 className="public-hero-subtitle">
              {config.hero.subtitle}
            </h2>
          )}
          
          <h1 className="public-hero-title">
            {config.hero.title}
          </h1>
          
          {config.hero.description && (
            <p className="public-hero-desc">
              {config.hero.description}
            </p>
          )}

          {config.hero.show_scroll_indicator && (
            <button onClick={() => scrollToSection('menu')} className="public-hero-btn">
              <span>{config.hero.button_text}</span>
              <div className="public-hero-mouse">
                <div className="public-hero-wheel" />
              </div>
            </button>
          )}
        </div>
      </section>

      {/* Separator Image & 3D Parallax */}
      {(photos[0] || config.hero.floating_image_url) && (
        <section 
          className="public-separator" 
          style={{ 
            backgroundImage: photos[0] ? `url(${photos[0].url})` : 'none',
            backgroundColor: photos[0] ? 'transparent' : 'var(--theme-color)',
          }}
        >
          {photos[0] && <div className="public-separator-overlay" />}
          
          {/* 3D Floating Parallax Image */}
          {config.hero.floating_image_url && (
            <div 
              className="public-separator-floating reveal-scale"
              style={{
                // Efeito 3D: A imagem cresce em direção à tela, sobe e gira baseado no scroll desde o topo
                transform: `scale(${1 + scrollY * 0.0008}) translateY(${scrollY * -0.1}px) rotate(${scrollY * 0.04}deg)`,
                transition: 'transform 0.1s ease-out'
              }}
            >
              <img 
                src={config.hero.floating_image_url} 
                alt="Floating 3D Element" 
                className="floating-bob"
                style={{ width: '100%', height: 'auto', filter: 'drop-shadow(0 25px 35px rgba(0,0,0,0.6))' }} 
              />
            </div>
          )}
        </section>
      )}

      {/* Menu Section */}
      {categories.length > 0 && (
        <section id="menu" className="public-section public-menu-wrapper">
          <div className="public-menu-container">
            <div className="public-section-header reveal">
              <h2 className="public-section-subtitle">{config.menu.subtitle}</h2>
              <h3 className="public-section-title">{config.menu.title}</h3>
            </div>

            <div className="public-menu-content">
              {categories.map((cat, idx) => (
                <div key={cat.id} className="public-category reveal">
                  <div className="public-category-header">
                    <h4 className="public-category-title">{cat.name}</h4>
                    <div className="public-category-line" />
                  </div>
                  
                  <div className="public-menu-grid">
                    {cat.items.map((item) => (
                      <div key={item.id} className="public-menu-item">
                        {item.image_url && (
                          <div className="public-menu-item-img">
                            <img src={item.image_url} alt={item.name} />
                          </div>
                        )}
                        <div className="public-menu-item-content">
                          <div className="public-menu-item-top">
                            <h5 className="public-menu-item-name">{item.name}</h5>
                            <div className="public-menu-item-dotted" />
                            <span className="public-menu-item-price">{formatPrice(item.price)}</span>
                          </div>

                          {item.description && (
                            <p className="public-menu-item-desc">
                              {item.description}
                            </p>
                          )}

                          {isCartEnabled && (
                            <button className="public-menu-item-add" onClick={() => addToCart(item)}>
                              <HiPlus /> Adicionar
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Promotions Section */}
      {promotions.length > 0 && (
        <section id="promotions" className="public-section public-promos-wrapper">
          <div className="public-promos-container">
            <div className="public-section-header reveal">
              <span className="public-section-subtitle">Oportunidades</span>
              <h3 className="public-section-title">{config.promotions.title}</h3>
              <div className="public-divider" />
            </div>
            
            <div className="public-promos-grid">
              {promotions.map((promo, idx) => (
                <div 
                  key={promo.id} 
                  className="public-promo-card-v2 reveal-scale"
                  style={{ transitionDelay: `${idx * 0.15}s` }}
                >
                  <div className="promo-badge">PROMOÇÃO</div>
                  
                  {promo.image_url ? (
                    <div className="promo-image-wrapper">
                      <img src={promo.image_url} alt={promo.title} className="promo-img" />
                      <div className="promo-overlay-v2" />
                    </div>
                  ) : (
                    <div className="promo-image-wrapper promo-placeholder">
                      <div className="promo-overlay-v2" />
                    </div>
                  )}
                  
                  <div className="promo-content-v2">
                    <div className="promo-tag">Destaque da Semana</div>
                    <h4 className="promo-title">{promo.title}</h4>
                    {promo.description && <p className="promo-description">{promo.description}</p>}
                    
                    <button
                      className="promo-action-btn"
                      onClick={() => openWhatsApp(`Olá! Tenho interesse na promoção *${promo.title}*. Ainda está disponível?`)}
                    >
                      Aproveitar Agora
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Gallery Section */}
      {photos.length > 0 && (
        <section id="gallery" className="public-section public-gallery-wrapper">
          <div className="public-gallery-container reveal">
            <div className="public-section-header" style={{ marginBottom: '3rem' }}>
              <h3 className="public-section-title">{config.gallery.title}</h3>
              <div className="public-divider" />
            </div>
            
            <div className="public-gallery-grid">
              {photos.map((photo, idx) => (
                <div 
                  key={photo.id} 
                  className={`public-gallery-item reveal-scale ${idx % 7 === 0 ? 'featured' : ''}`}
                  style={{ transitionDelay: `${idx * 0.05}s` }}
                  onClick={() => setFullscreenImage(photo.url)}
                >
                  <img src={photo.url} alt={photo.caption || 'Galeria'} className="public-gallery-img" />
                  <div className="public-gallery-overlay">
                    <div className="plus-icon">+</div>
                    {photo.caption && <span className="public-gallery-caption">{photo.caption}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* About Section */}
      {config.about.is_visible && (
        <section id="about" className="public-section public-about-wrapper">
          <div className="public-about-container reveal">
            <div className="public-about-header">
              <h3 className="public-section-title" style={{ fontSize: '2.5rem' }}>
                {config.about.title}
              </h3>
              <div className="public-divider" />
            </div>
            
            <div className="public-about-content">
              <div className="public-about-quote-icon">"</div>
              <p className="public-about-text">{aboutText}</p>
            </div>
          </div>
        </section>
      )}

      {/* Location & Hours */}
      <section id="contact" className="public-section public-contact-wrapper">
        <div className="public-contact-container">
          
          {/* Info */}
          <div className="public-contact-info reveal">
            <h3 className="public-section-title" style={{ marginBottom: '3rem', fontSize: '2.5rem' }}>
              {config.contact.title}
            </h3>
            
            <div className="public-contact-details">
              {business.address && (
                <div className="public-contact-row">
                  <div className="public-contact-icon">
                    <HiMapPin />
                  </div>
                  <div className="public-contact-info-content">
                    <h4 className="public-contact-label">Endereço</h4>
                    <p className="public-contact-text">{business.address}</p>
                  </div>
                </div>
              )}

              {openingHours && (
                <div className="public-contact-row">
                  <div className="public-contact-icon">
                    <HiClock />
                  </div>
                  <div className="public-contact-info-content">
                    <h4 className="public-contact-label">Horários</h4>
                    <div className="public-hours-list">
                      {(Object.keys(DAY_LABELS) as Array<keyof OpeningHours>).map((day) => (
                        <div key={day} className={`public-hours-row ${openingHours[day].closed ? 'closed' : ''}`}>
                          <span className="public-hours-day">{DAY_LABELS[day]}</span>
                          {openingHours[day].closed ? (
                            <span className="public-hours-time closed-text">Fechado</span>
                          ) : (
                            <span className="public-hours-time">
                              {openingHours[day].open} <span className="time-sep">-</span> {openingHours[day].close}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Map & Integrations */}
          {useMemo(() => (
            <div className="public-contact-map-wrapper">
              {config.integrations?.google_reviews_embed ? (
                <div 
                  className="public-contact-embed-container"
                  dangerouslySetInnerHTML={{ __html: config.integrations.google_reviews_embed }} 
                />
              ) : business.address ? (
                <iframe
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(business.address)}&output=embed`}
                  title="Localização"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="public-contact-map-placeholder">
                  Mapa Indisponível
                </div>
              )}
            </div>
          ), [config.integrations?.google_reviews_embed, business.address])}

        </div>
      </section>

      {/* Footer */}
      <footer className="public-footer">
        <div className="public-footer-container">
          <div className="public-footer-brand">
            {business.logo_url && (
              <img 
                src={business.logo_url} 
                alt={`${business.name} logo`} 
                className="public-footer-logo"
              />
            )}
            {business.name}
          </div>
          
          {config.footer.show_socials && (
            <div className="public-footer-socials">
              {business.phone_whatsapp && (
                <a href={getWhatsAppLink()} target="_blank" rel="noopener noreferrer">
                  <FaWhatsapp />
                </a>
              )}
            </div>
          )}
          
          <div className="public-footer-copy">
            {copyrightText}
          </div>
        </div>
      </footer>

      {/* Promotion Popup */}
      {config.promo_popup?.is_enabled && (
        <div className={`promo-popup-overlay ${showPromoPopup ? 'show' : ''}`} onClick={() => setShowPromoPopup(false)}>
          <div className="promo-popup-card" onClick={(e) => e.stopPropagation()}>
            <button className="promo-popup-close" onClick={() => setShowPromoPopup(false)}>
              <HiXMark />
            </button>
            
            {config.promo_popup?.image_url && (
              <div className="promo-popup-image">
                <img src={config.promo_popup.image_url} alt="Promoção" />
              </div>
            )}
            
            <div className="promo-popup-content">
              <h2 className="promo-popup-title">{config.promo_popup?.title}</h2>
              <p className="promo-popup-desc">{config.promo_popup?.description}</p>
              <button 
                className="promo-popup-btn" 
                onClick={() => {
                  setShowPromoPopup(false);
                  scrollToSection('promotions');
                }}
              >
                {config.promo_popup?.button_text || 'Aproveitar agora'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button (WhatsApp) */}
      {business.phone_whatsapp && (
        <a
          href={getWhatsAppLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="whatsapp-fab-btn"
          aria-label="Contato via WhatsApp"
        >
          <FaWhatsapp />
        </a>
      )}

      {/* Cart Drawer Overlay */}
      {isCartEnabled && (
        <>
          {cart.length > 0 && !isCartOpen && (
            <button className="cart-fab" onClick={() => setIsCartOpen(true)}>
              <div className="cart-fab-badge">{cart.reduce((sum, i) => sum + i.quantity, 0)}</div>
              <HiShoppingCart />
            </button>
          )}

          <div className={`cart-drawer-overlay ${isCartOpen ? 'show' : ''}`} onClick={() => setIsCartOpen(false)}>
            <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="cart-drawer-header">
                <h3>Seu Pedido</h3>
                <button className="cart-drawer-close" onClick={() => setIsCartOpen(false)}>
                  <HiXMark />
                </button>
              </div>

              <div className="cart-drawer-content">
                {cart.length === 0 ? (
                  <div className="cart-empty">
                    <HiShoppingCart />
                    <p>Seu carrinho está vazio</p>
                    <button className="btn btn-primary" onClick={() => setIsCartOpen(false)}>
                      Ver Cardápio
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="cart-items-list">
                      {cart.map((i) => (
                        <div key={i.item.id} className="cart-item">
                          <div className="cart-item-main">
                            {i.item.image_url && (
                              <div className="cart-item-img">
                                <img src={i.item.image_url} alt={i.item.name} />
                              </div>
                            )}
                            <div className="cart-item-details">
                              <div className="cart-item-info">
                                <span className="cart-item-name">{i.item.name}</span>
                                <span className="cart-item-price">{formatPrice((i.item.price || 0) * i.quantity)}</span>
                              </div>
                              <div className="cart-item-actions">
                                <div className="cart-qty-controls">
                                  <button onClick={() => updateQuantity(i.item.id, -1)}><HiMinus /></button>
                                  <span>{i.quantity}</span>
                                  <button onClick={() => updateQuantity(i.item.id, 1)}><HiPlus /></button>
                                </div>
                                <button className="cart-item-remove" onClick={() => removeFromCart(i.item.id)}>
                                  <HiTrash />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="cart-footer">
                      <div className="cart-total-row">
                        <span>Total:</span>
                        <span>{formatPrice(cartTotal)}</span>
                      </div>

                      {/* Tipo de pedido: entrega ou retirada */}
                      <div className="cart-form">
                        <label>Como deseja receber? *</label>
                        <div className="cart-toggle">
                          <button
                            type="button"
                            className={`cart-toggle-opt ${orderType === 'delivery' ? 'active' : ''}`}
                            onClick={() => setOrderType('delivery')}
                          >
                            🛵 Entrega
                          </button>
                          <button
                            type="button"
                            className={`cart-toggle-opt ${orderType === 'pickup' ? 'active' : ''}`}
                            onClick={() => setOrderType('pickup')}
                          >
                            🏠 Retirar no local
                          </button>
                        </div>
                      </div>

                      <div className="cart-form">
                        <label>Seu Nome *</label>
                        <input
                          type="text"
                          placeholder="Como podemos te chamar?"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                        />
                      </div>

                      <div className="cart-form">
                        <label>Telefone / WhatsApp *</label>
                        <input
                          type="tel"
                          placeholder="(00) 00000-0000"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                        />
                      </div>

                      {orderType === 'delivery' && (
                        <>
                          <div className="cart-form">
                            <label>Endereço de Entrega *</label>
                            <input
                              type="text"
                              placeholder="Rua, número, bairro"
                              value={customerAddress}
                              onChange={(e) => setCustomerAddress(e.target.value)}
                            />
                          </div>

                          <div className="cart-form">
                            <label>Ponto de Referência</label>
                            <input
                              type="text"
                              placeholder="Ex: próximo à praça (opcional)"
                              value={addressReference}
                              onChange={(e) => setAddressReference(e.target.value)}
                            />
                          </div>
                        </>
                      )}

                      <div className="cart-form">
                        <label>Forma de Pagamento *</label>
                        <div className="cart-toggle">
                          <button
                            type="button"
                            className={`cart-toggle-opt ${paymentMethod === 'pix' ? 'active' : ''}`}
                            onClick={() => setPaymentMethod('pix')}
                          >
                            Pix
                          </button>
                          <button
                            type="button"
                            className={`cart-toggle-opt ${paymentMethod === 'cash' ? 'active' : ''}`}
                            onClick={() => setPaymentMethod('cash')}
                          >
                            Dinheiro
                          </button>
                          <button
                            type="button"
                            className={`cart-toggle-opt ${paymentMethod === 'card' ? 'active' : ''}`}
                            onClick={() => setPaymentMethod('card')}
                          >
                            Cartão
                          </button>
                        </div>
                      </div>

                      {paymentMethod === 'cash' && (
                        <div className="cart-form">
                          <label>Troco para quanto?</label>
                          <input
                            type="text"
                            placeholder="Ex: R$ 50,00 (opcional)"
                            value={changeFor}
                            onChange={(e) => setChangeFor(e.target.value)}
                          />
                        </div>
                      )}

                      <div className="cart-form">
                        <label>Observações</label>
                        <textarea
                          placeholder="Sem cebola, ponto da carne, etc. (opcional)"
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          rows={2}
                        />
                      </div>

                      <button className="cart-order-btn" onClick={handleSendOrder}>
                        {config.cart?.button_text || 'Finalizar Pedido'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Lightbox / Fullscreen Image */}
      <div className={`lightbox-overlay ${fullscreenImage ? 'show' : ''}`} onClick={() => setFullscreenImage(null)}>
        <button className="lightbox-close"><HiXMark /></button>
        <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
          {fullscreenImage && (
            <img src={fullscreenImage} alt="Fullscreen View" />
          )}
        </div>
      </div>
    </div>
  );
}
