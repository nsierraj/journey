// @ts-check
import { defineConfig } from 'astro/config';

// Served as a GitHub Pages project site at https://nsierraj.github.io/journey/
export default defineConfig({
  site: 'https://nsierraj.github.io',
  base: '/journey',
  trailingSlash: 'ignore',
});
