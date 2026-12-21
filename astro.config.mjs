import { defineConfig, envField } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import tailwindcss from '@tailwindcss/vite';
import { unified } from '@astrojs/markdown-remark';
import { remarkSpotifyEmbed } from './src/lib/remark-spotify-embed.ts';
import { remarkCommonplaceBreaks } from './src/lib/remark-commonplace-breaks.ts';
import { rehypeMedia } from './src/lib/rehype-media.ts';

export default defineConfig({
  output: 'static',
  site: 'https://steelwagstaff.info',

  // Astro 7 defaults to 'jsx', which strips whitespace between inline
  // elements (`<a>x</a> <em>y</em>` renders as "xy"). Keep HTML-style.
  compressHTML: true,

  env: {
    schema: {
      SITE_URL: envField.string({ context: 'server', access: 'public', optional: true }),
      PUBLIC_GA_MEASUREMENT_ID: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
      }),
      PUBLIC_GTM_ID: envField.string({ context: 'client', access: 'public', optional: true }),
      GOOGLE_SITE_VERIFICATION: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
      BING_SITE_VERIFICATION: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
      PUBLIC_GOOGLE_MAPS_API_KEY: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
        default: '',
      }),
      PUBLIC_CONSENT_ENABLED: envField.boolean({
        context: 'client',
        access: 'public',
        optional: true,
        default: false,
      }),
      PUBLIC_PRIVACY_POLICY_URL: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
        default: '',
      }),
    },
  },

  image: {
    layout: 'constrained',
  },

  integrations: [mdx(), sitemap(), icon()],

  vite: {
    plugins: [tailwindcss()],
  },

  security: {
    checkOrigin: true,
  },

  markdown: {
    processor: unified({
      remarkPlugins: [remarkSpotifyEmbed, remarkCommonplaceBreaks],
      rehypePlugins: [rehypeMedia],
    }),
    shikiConfig: {
      theme: 'github-dark',
      wrap: true,
    },
  },
});
