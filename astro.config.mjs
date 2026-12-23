import { defineConfig, envField, fontProviders } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import tailwindcss from '@tailwindcss/vite';
import { unified } from '@astrojs/markdown-remark';
import { remarkSpotifyEmbed } from './src/lib/remark-spotify-embed.ts';
import { remarkCommonplaceBreaks } from './src/lib/remark-commonplace-breaks.ts';
import { rehypeMedia } from './src/lib/rehype-media.ts';

// Fonts come from the installed Fontsource packages. Astro preloads them and
// generates metric-matched fallbacks, so text doesn't jump when they arrive.
const npmFonts = fontProviders.npm({ remote: false });

export default defineConfig({
  output: 'static',
  // Not the default `_astro`: browsers and Cloudflare may hold year-long cached
  // 404s for files under that path.
  build: { assets: '_assets' },
  fonts: [
    {
      provider: npmFonts,
      name: 'Gentium Plus',
      cssVariable: '--font-body',
      options: { package: '@fontsource/gentium-plus' },
      weights: [400],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['serif'],
    },
    {
      provider: npmFonts,
      name: 'Outfit Variable',
      cssVariable: '--font-heading',
      options: { package: '@fontsource-variable/outfit' },
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: npmFonts,
      name: 'JetBrains Mono Variable',
      cssVariable: '--font-code',
      options: { package: '@fontsource-variable/jetbrains-mono' },
      weights: ['100 800'],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['monospace'],
    },
  ],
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
