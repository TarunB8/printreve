import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://printreve.vercel.app';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/shop', '/shop/t-shirts', '/shop/hoodies', '/products/', '/bulk-orders', '/studio'],
        disallow: ['/admin', '/api/', '/account', '/cart'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
