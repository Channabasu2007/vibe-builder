'use client';

import { useEffect, useState, useCallback } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// useHtmlPreview
// Instant srcdoc preview for html-css-js projects — no WebContainer needed.
// Inlines style.css and script.js into index.html and updates live as AI streams.
// ─────────────────────────────────────────────────────────────────────────────

export function useHtmlPreview(files, techTag) {
  const [srcdoc, setSrcdoc] = useState('');
  const isHtml = techTag === 'html-css-js';

  const buildSrcdoc = useCallback((f) => {
    if (!f) return '';

    const html = f['index.html'] || '';
    const css = f['style.css'] || '';
    const js = f['script.js'] || '';

    if (!html) return '';

    let doc = html;

    // Inline CSS before </head>
    if (css) {
      const styleTag = `<style>\n${css}\n</style>`;
      doc = doc.includes('</head>')
        ? doc.replace('</head>', `${styleTag}\n</head>`)
        : styleTag + doc;
    }

    // Inline JS before </body>
    if (js) {
      const scriptTag = `<script>\n${js}\n<\/script>`;
      doc = doc.includes('</body>')
        ? doc.replace('</body>', `${scriptTag}\n</body>`)
        : doc + scriptTag;
    }

    // Strip local <link> tags regardless of attribute order
    // Keeps CDN links (href starts with http/https//)
    doc = doc.replace(
      /<link\s+[^>]*href="(?!https?:\/\/|\/\/)[^"]*"[^>]*\/?>/gi,
      ''
    );

    // Strip local <script src="..."> tags (non-CDN)
    doc = doc.replace(
      /<script\s+[^>]*src="(?!https?:\/\/|\/\/)[^"]*"[^>]*><\/script>/gi,
      ''
    );

    return doc;
  }, []);

  useEffect(() => {
    if (!isHtml || !files) return;
    const doc = buildSrcdoc(files);
    if (doc) setSrcdoc(doc);
  }, [files, isHtml, buildSrcdoc]);

  return { srcdoc, isHtml };
}