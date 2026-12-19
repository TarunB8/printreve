import { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://printreve.vercel.app';

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/shop`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/shop/t-shirts`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/shop/hoodies`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/bulk-orders`, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/studio`, changeFrequency: 'weekly', priority: 0.8 },
  ];

  try {
    const { data: products } = await supabase
      .from('products')
      .select('slug, updated_at, is_published')
      .eq('is_published', true);

    const productRoutes: MetadataRoute.Sitemap = (products || [])
      .filter((p) => Boolean(p.slug))
      .map((p) => ({
        url: `${baseUrl}/products/${p.slug}`,
        lastModified: p.updated_at ? new Date(p.updated_at) : new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      }));

    return [...staticRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
