import { defineConfig } from 'vite';
export default defineConfig({ base: process.env.WORTHKIND_SERVICES === '1' ? '/anchor/' : '/' });
