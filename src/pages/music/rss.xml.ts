import type { APIContext } from 'astro';
import { rssResponse } from '@/lib/rss-feed';

export const GET = ({ site }: APIContext) => rssResponse('music', site);
