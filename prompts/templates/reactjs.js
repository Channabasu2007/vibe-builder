export const REACT_FOUNDATION = `<vibeartefact id="react-foundation" title="React + Vite">
  <vibeaction type="file" filePath="package.json" stepId="1">{
  "name": "react-app",
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --host 0.0.0.0 --port 3000",
    "build": "vite build"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "vite": "^5.4.2",
    "@vitejs/plugin-react": "^4.3.1",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}</vibeaction>
  <vibeaction type="file" filePath="vite.config.js" stepId="1">import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: { host: '0.0.0.0', port: 3000 },
});</vibeaction>
  <vibeaction type="file" filePath="tailwind.config.js" stepId="1">export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {} },
  plugins: [],
};</vibeaction>
  <vibeaction type="file" filePath="postcss.config.js" stepId="1">export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};</vibeaction>
  <vibeaction type="file" filePath="index.html" stepId="1"><!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html></vibeaction>
  <vibeaction type="file" filePath="src/index.css" stepId="1">@tailwind base;
@tailwind components;
@tailwind utilities;</vibeaction>
  <vibeaction type="shell" stepId="1">pnpm install</vibeaction>
  <vibeaction type="file" filePath="src/main.jsx" stepId="2">// SKELETON: React entry point — renders <App /> into #root</vibeaction>
  <vibeaction type="file" filePath="src/App.jsx" stepId="2">// SKELETON: Root App component</vibeaction>
</vibeartefact>`;