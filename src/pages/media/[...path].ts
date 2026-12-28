import type { APIRoute } from 'astro';
import { serveMedia } from '@/lib/media';
export const GET: APIRoute = ({ params, request }) => serveMedia(params.path ?? '', request);
