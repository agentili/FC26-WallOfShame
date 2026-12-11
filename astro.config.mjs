// @ts-check
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';

// https://astro.build/config
export default defineConfig({
  site: 'https://94z8ppoemd4qoscr.myfritz.net:30443',
  base: '/FC26/',
  output: 'static',
  adapter: netlify(),
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler'
        }
      }
    }
  }
});