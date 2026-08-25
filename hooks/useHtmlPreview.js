'use client';

import { useEffect, useState, useCallback } from 'react';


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

    if (css) {
      const styleTag = `<style>\n${css}\n</style>`;
      doc = doc.includes('</head>')
        ? doc.replace('</head>', `${styleTag}\n</head>`)
        : styleTag + doc;
    }

    if (js) {
      const scriptTag = `<script>\n${js}\n<\/script>`;
      doc = doc.includes('</body>')
        ? doc.replace('</body>', `${scriptTag}\n</body>`)
        : doc + scriptTag;
    }

    doc = doc.replace(
      /<link\s+[^>]*href="(?!https?:\/\/|\/\/)[^"]*"[^>]*\/?>/gi,
      ''
    );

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