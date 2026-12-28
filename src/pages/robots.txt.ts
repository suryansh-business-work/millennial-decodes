import type { APIRoute } from 'astro';
import { env } from '@/lib/env';
export const GET: APIRoute = ({ locals }) => new Response(locals.isAdminHost ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nDisallow: /search\nDisallow: /newsletter/\n\nSitemap: ${env.siteUrl}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
