export const NEXTJS_FOUNDATION = `<vibeartefact id="nextjs-foundation" title="Next.js 11">
  <vibeaction type="file" filePath="package.json" stepId="1">{
  "name": "nextjs-app",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev -p 3000",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "11.1.4",
    "react": "17.0.2",
    "react-dom": "17.0.2"
  }
}</vibeaction>
  <vibeaction type="file" filePath=".babelrc" stepId="1">{ "presets": ["next/babel"] }</vibeaction>
  <vibeaction type="shell" stepId="1">pnpm install</vibeaction>
  <vibeaction type="file" filePath="pages/_document.jsx" stepId="2">// SKELETON: Custom _document — injects Tailwind CDN into <Head></vibeaction>
  <vibeaction type="file" filePath="pages/_app.jsx" stepId="2">// SKELETON: App wrapper</vibeaction>
  <vibeaction type="file" filePath="pages/index.jsx" stepId="2">// SKELETON: Home page</vibeaction>
</vibeartefact>`;