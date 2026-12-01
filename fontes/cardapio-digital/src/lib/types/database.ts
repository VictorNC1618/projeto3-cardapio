// ==========================================
// Database Types
// ==========================================

export type PlanType = 'essential' | 'professional';
export type BusinessType = 'restaurant'; // Will expand: 'barber' | 'mechanic' | etc.
export type UserRole = 'super_admin' | 'owner';

// ==========================================
// Core Tables
// ==========================================

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  owner_id: string;
  slug: string;
  plan: PlanType;
  business_type: BusinessType;
  name: string;
  description: string | null;
  phone_whatsapp: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  opening_hours: OpeningHours | null;
  logo_url: string | null;
  banner_url: string | null;
  theme_color: string;
  appearance_config: AppearanceConfig | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuCategory {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  sort_order: number;
  created_at: string;
}

export interface MenuItem {
  id: string;
  category_id: string;
  business_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Promotion {
  id: string;
  business_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
}

export interface BusinessPhoto {
  id: string;
  business_id: string;
  url: string;
  caption: string | null;
  sort_order: number;
  created_at: string;
}

// ==========================================
// JSON Types
// ==========================================

export interface DayHours {
  open: string;  // "08:00"
  close: string; // "22:00"
  closed: boolean;
}

export interface OpeningHours {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
}

// ==========================================
// Appearance Configuration
// ==========================================

export interface AppearanceConfig {
  template: string; // e.g. 'elegant_gold' — for future template switching
  colors: {
    primary: string;       // Theme accent color (buttons, highlights)
    background: string;    // Page background
    text: string;          // Primary text color
    accent: string;        // Secondary accent
  };
  hero: {
    subtitle: string;          // e.g. "Experiência & Sabor"
    title: string;             // e.g. "A arte de viver bem."
    description: string;       // e.g. "Descubra um ambiente..."
    button_text: string;       // e.g. "Ver Cardápio"
    background_url: string;    // Custom hero background (separate from banner)
    floating_image_url: string; // Transparent PNG for 3D parallax effect
    show_logo: boolean;
    show_scroll_indicator: boolean;
  };
  about: {
    title: string;             // e.g. "Nossa História"
    text: string;              // Custom about text (overrides business.description)
    is_visible: boolean;
  };
  menu: {
    subtitle: string;          // e.g. "O que oferecemos"
    title: string;             // e.g. "Nosso Cardápio"
  };
  gallery: {
    title: string;             // e.g. "Galeria"
  };
  promotions: {
    title: string;             // e.g. "Experiências Especiais"
  };
  promo_popup?: {
    is_enabled: boolean;
    image_url: string;
    title: string;
    description: string;
    button_text: string;
  };
  contact: {
    title: string;             // e.g. "Visite-nos"
  };
  footer: {
    show_socials: boolean;
    copyright_text: string;    // Custom copyright or empty for default
  };
  integrations: {
    google_reviews_embed: string; // HTML embed code for Google Reviews
  };
  cart?: {
    is_enabled: boolean;
    button_text: string;
  };
}

/** Returns a default AppearanceConfig with sensible values */
export function getDefaultAppearanceConfig(businessName?: string): AppearanceConfig {
  return {
    template: 'elegant_gold',
    colors: {
      primary: '#c0a062',
      background: '#0a0a0a',
      text: '#ffffff',
      accent: '#a2834d',
    },
    hero: {
      subtitle: 'Experiência & Sabor',
      title: 'A arte de viver bem.',
      description: 'Descubra um ambiente onde cada detalhe foi pensado para proporcionar momentos inesquecíveis.',
      button_text: 'Ver Cardápio',
      background_url: '',
      floating_image_url: '',
      show_logo: true,
      show_scroll_indicator: true,
    },
    about: {
      title: 'Nossa História',
      text: '',
      is_visible: true,
    },
    menu: {
      subtitle: 'O que oferecemos',
      title: 'Nosso Cardápio',
    },
    gallery: {
      title: 'Galeria',
    },
    promotions: {
      title: 'Experiências Especiais',
    },
    promo_popup: {
      is_enabled: false,
      image_url: '',
      title: 'Oferta Especial!',
      description: 'Confira nossas promoções exclusivas da semana.',
      button_text: 'Ver Promoções',
    },
    contact: {
      title: 'Visite-nos',
    },
    footer: {
      show_socials: true,
      copyright_text: '',
    },
    integrations: {
      google_reviews_embed: '',
    },
    cart: {
      is_enabled: false,
      button_text: 'Finalizar Pedido',
    },
  };
}

// ==========================================
// Extended types (with relations)
// ==========================================

export interface MenuCategoryWithItems extends MenuCategory {
  items: MenuItem[];
}

export interface BusinessWithMenu extends Business {
  menu_categories: MenuCategoryWithItems[];
  photos: BusinessPhoto[];
  promotions: Promotion[];
  owner?: Profile;
}

// ==========================================
// Plan Features Configuration
// ==========================================

export interface PlanFeatures {
  maxPhotos: number;
  canEditBanner: boolean;
  canCreatePromotions: boolean;
  canEditTheme: boolean;
  hasGoogleReviews: boolean;
  hasSEO: boolean;
  hasFullEditor: boolean;
  hasCart: boolean;
}

export const PLAN_FEATURES: Record<PlanType, PlanFeatures> = {
  essential: {
    maxPhotos: 10,
    canEditBanner: false,
    canCreatePromotions: false,
    canEditTheme: false,
    hasGoogleReviews: false,
    hasSEO: false,
    hasFullEditor: false,
    hasCart: false,
  },
  professional: {
    maxPhotos: 15,
    canEditBanner: true,
    canCreatePromotions: true,
    canEditTheme: true,
    hasGoogleReviews: true,
    hasSEO: true,
    hasFullEditor: true,
    hasCart: true,
  },
};

export const PLAN_LABELS: Record<PlanType, string> = {
  essential: 'Essencial',
  professional: 'Profissional',
};

export const PLAN_PRICES: Record<PlanType, number> = {
  essential: 49,
  professional: 79,
};

