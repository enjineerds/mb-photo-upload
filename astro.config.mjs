import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  env: {
    schema: {
      GOOGLE_CLIENT_ID: envField.string({ context: 'server', access: 'secret' }),
      GOOGLE_CLIENT_SECRET: envField.string({ context: 'server', access: 'secret' }),
      GOOGLE_REFRESH_TOKEN: envField.string({ context: 'server', access: 'secret' }),
      DRIVE_FOLDER_ID: envField.string({ context: 'server', access: 'secret' }),
      COUPLE_NAMES: envField.string({ context: 'server', access: 'public', default: 'Our Wedding' }),
      MAX_UPLOAD_MB: envField.number({ context: 'server', access: 'public', default: 50 }),
    },
  },
});
