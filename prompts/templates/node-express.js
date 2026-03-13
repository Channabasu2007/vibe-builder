export const NODE_EXPRESS_FOUNDATION = `<vibeartefact id="node-foundation" title="Express API">
  <vibeaction type="file" filePath="package.json" stepId="1">{
  "name": "express-api",
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "node --watch index.js",
    "start": "node index.js"
  },
  "dependencies": {
    "express": "^4",
    "cors": "^2",
    "dotenv": "^16"
  }
}</vibeaction>
  <vibeaction type="shell" stepId="1">pnpm install</vibeaction>
  <vibeaction type="file" filePath="index.js" stepId="1">// SKELETON: Express server with cors on port 3000</vibeaction>
  <vibeaction type="file" filePath=".env" stepId="1">PORT=3000</vibeaction>
</vibeartefact>`;