-- ==========================================
-- Alpha Project — Database Schema
-- Run this in Supabase SQL Editor
-- ==========================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- ENUMS
-- ==========================================

CREATE TYPE plan_type AS ENUM ('essential', 'professional');
CREATE TYPE business_type AS ENUM ('restaurant');
CREATE TYPE user_role AS ENUM ('super_admin', 'owner');

-- ==========================================
-- PROFILES TABLE
-- Extends auth.users with app-specific data
-- ==========================================

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  role user_role NOT NULL DEFAULT 'owner',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- BUSINESSES TABLE
-- Core table — each business has its own page
-- ==========================================

CREATE TABLE businesses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  plan plan_type NOT NULL DEFAULT 'essential',
  business_type business_type NOT NULL DEFAULT 'restaurant',
  name TEXT NOT NULL,
  description TEXT,
  phone_whatsapp TEXT,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  opening_hours JSONB,
  logo_url TEXT,
  banner_url TEXT,
  theme_color TEXT NOT NULL DEFAULT '#7C3AED',
  appearance_config JSONB,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_businesses_slug ON businesses(slug);
CREATE INDEX idx_businesses_owner ON businesses(owner_id);

-- ==========================================
-- MENU CATEGORIES
-- ==========================================

CREATE TABLE menu_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_menu_categories_business ON menu_categories(business_id);

-- ==========================================
-- MENU ITEMS
-- ==========================================

CREATE TABLE menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  image_url TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_menu_items_category ON menu_items(category_id);
CREATE INDEX idx_menu_items_business ON menu_items(business_id);

-- ==========================================
-- PROMOTIONS (Professional plan only)
-- ==========================================

CREATE TABLE promotions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_promotions_business ON promotions(business_id);

-- ==========================================
-- BUSINESS PHOTOS
-- ==========================================

CREATE TABLE business_photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  caption TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_business_photos_business ON business_photos(business_id);

-- ==========================================
-- FUNCTIONS
-- ==========================================

-- Helper: get user role without triggering RLS (prevents infinite recursion)
CREATE OR REPLACE FUNCTION public.get_user_role(user_id UUID)
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE id = user_id;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'owner')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for auto-creating profile
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_businesses_updated_at
  BEFORE UPDATE ON businesses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_menu_items_updated_at
  BEFORE UPDATE ON menu_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_photos ENABLE ROW LEVEL SECURITY;

-- PROFILES policies (uses get_user_role() to avoid infinite recursion)
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Super admins can view all profiles"
  ON profiles FOR SELECT
  USING (public.get_user_role(auth.uid()) = 'super_admin');

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Super admins can manage all profiles"
  ON profiles FOR ALL
  USING (public.get_user_role(auth.uid()) = 'super_admin');

-- BUSINESSES policies
CREATE POLICY "Anyone can view active businesses"
  ON businesses FOR SELECT
  USING (is_active = true);

CREATE POLICY "Owners can view their own businesses"
  ON businesses FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "Owners can update their own businesses"
  ON businesses FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "Super admins can manage all businesses"
  ON businesses FOR ALL
  USING (public.get_user_role(auth.uid()) = 'super_admin');

-- MENU CATEGORIES policies
CREATE POLICY "Anyone can view menu categories of active businesses"
  ON menu_categories FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM businesses WHERE id = business_id AND is_active = true
    )
  );

CREATE POLICY "Owners can manage their menu categories"
  ON menu_categories FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM businesses WHERE id = business_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Super admins can manage all menu categories"
  ON menu_categories FOR ALL
  USING (public.get_user_role(auth.uid()) = 'super_admin');

-- MENU ITEMS policies
CREATE POLICY "Anyone can view menu items of active businesses"
  ON menu_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM businesses WHERE id = business_id AND is_active = true
    )
  );

CREATE POLICY "Owners can manage their menu items"
  ON menu_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM businesses WHERE id = business_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Super admins can manage all menu items"
  ON menu_items FOR ALL
  USING (public.get_user_role(auth.uid()) = 'super_admin');

-- PROMOTIONS policies
CREATE POLICY "Anyone can view active promotions of active businesses"
  ON promotions FOR SELECT
  USING (
    is_active = true AND
    EXISTS (
      SELECT 1 FROM businesses WHERE id = business_id AND is_active = true
    )
  );

CREATE POLICY "Owners can manage their promotions"
  ON promotions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM businesses WHERE id = business_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Super admins can manage all promotions"
  ON promotions FOR ALL
  USING (public.get_user_role(auth.uid()) = 'super_admin');

-- BUSINESS PHOTOS policies
CREATE POLICY "Anyone can view photos of active businesses"
  ON business_photos FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM businesses WHERE id = business_id AND is_active = true
    )
  );

CREATE POLICY "Owners can manage their photos"
  ON business_photos FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM businesses WHERE id = business_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Super admins can manage all photos"
  ON business_photos FOR ALL
  USING (public.get_user_role(auth.uid()) = 'super_admin');

-- ==========================================
-- STORAGE BUCKETS
-- ==========================================

INSERT INTO storage.buckets (id, name, public) VALUES ('business-assets', 'business-assets', true);

CREATE POLICY "Anyone can view business assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'business-assets');

CREATE POLICY "Authenticated users can upload business assets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'business-assets' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "Users can update their own uploads"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'business-assets' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own uploads"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'business-assets' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
