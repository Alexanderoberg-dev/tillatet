import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // tillåtet.se, skrivet så som webbläsare och Google läser adresser med å
  site: 'https://xn--tilltet-hxa.se',
  trailingSlash: 'always',
  integrations: [sitemap()],
});
