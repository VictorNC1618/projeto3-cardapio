import { createClient } from '@/lib/supabase/server';
import { Metadata } from 'next';
import PublicBusinessPage from './PublicBusinessPage';

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getBusinessData(slug: string) {
  const supabase = await createClient();

  const { data: business } = await supabase
    .from('businesses')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single();

  if (!business) return null;

  const { data: categories } = await supabase
    .from('menu_categories')
    .select('*')
    .eq('business_id', business.id)
    .order('sort_order');

  const { data: items } = await supabase
    .from('menu_items')
    .select('*')
    .eq('business_id', business.id)
    .eq('is_available', true)
    .order('sort_order');

  const { data: photos } = await supabase
    .from('business_photos')
    .select('*')
    .eq('business_id', business.id)
    .order('sort_order');

  const { data: promotions } = await supabase
    .from('promotions')
    .select('*')
    .eq('business_id', business.id)
    .eq('is_active', true);

  const categoriesWithItems = (categories || []).map((cat) => ({
    ...cat,
    items: (items || []).filter((item) => item.category_id === cat.id),
  }));

  return {
    business,
    categories: categoriesWithItems,
    photos: photos || [],
    promotions: promotions || [],
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getBusinessData(slug);

  if (!data) {
    return { title: 'Página não encontrada' };
  }

  return {
    title: `${data.business.name} — Cardápio e Contato`,
    description: data.business.description || `Confira o cardápio e informações de ${data.business.name}. Faça seu pedido pelo WhatsApp!`,
    openGraph: {
      title: data.business.name,
      description: data.business.description || `Cardápio digital de ${data.business.name}`,
      images: data.business.banner_url ? [data.business.banner_url] : [],
    },
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  const data = await getBusinessData(slug);

  if (!data) {
    return (
      <div className="public-not-found">
        <h1>404</h1>
        <p>Esta página não existe ou está temporariamente indisponível.</p>
        <a href="/" className="btn btn-primary">
          Voltar ao início
        </a>
      </div>
    );
  }

  return (
    <PublicBusinessPage
      business={data.business}
      categories={data.categories}
      photos={data.photos}
      promotions={data.promotions}
    />
  );
}
