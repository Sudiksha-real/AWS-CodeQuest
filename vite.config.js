import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                main: resolve(process.cwd(), 'index.html'),
                login: resolve(process.cwd(), 'login.html'),
                dashboard: resolve(process.cwd(), 'dashboard.html'),
                verify: resolve(process.cwd(), 'verify.html')
            }
        }
    }
});