globalThis.__krastyoToolkitScan = () => {
  const urls = new Map();
  const add = (url, kind, label, preview = '') => {
    try {
      const absolute = new URL(url, location.href);
      if (!['http:', 'https:', 'blob:'].includes(absolute.protocol)) return;
      if (absolute.href.startsWith('chrome://')) return;
      const key = absolute.href;
      const old = urls.get(key);
      if (!old || (kind === 'image' && old.kind !== 'image')) {
        urls.set(key, { url: key, kind, label: (label || '').trim().slice(0, 180), preview });
      }
    } catch (_) {}
  };

  document.querySelectorAll('img').forEach(img => {
    const src = img.currentSrc || img.src;
    if (src) add(src, 'image', img.alt || img.title || 'Изображение', src);
    const srcset = img.getAttribute('srcset');
    if (srcset) srcset.split(',').forEach(part => add(part.trim().split(/\s+/)[0], 'image', img.alt || 'Изображение', src));
  });

  document.querySelectorAll('picture source[srcset]').forEach(source => {
    source.srcset.split(',').forEach(part => add(part.trim().split(/\s+/)[0], 'image', 'Picture image'));
  });

  document.querySelectorAll('a[href]').forEach(a => {
    const href = a.href;
    if (!href) return;
    const path = new URL(href).pathname.toLowerCase();
    const ext = path.match(/\.(jpg|jpeg|png|gif|webp|avif|svg|pdf|zip|rar|7z|docx?|xlsx?|pptx?|csv|txt|mp4|mov|mp3|wav)$/);
    if (ext) add(href, ext[1].match(/^(jpg|jpeg|png|gif|webp|avif|svg)$/) ? 'image' : 'file', a.innerText || a.getAttribute('download') || ext[1].toUpperCase());
  });

  return Array.from(urls.values()).map(item => ({
    ...item,
    label: item.label || new URL(item.url).pathname.split('/').pop() || 'Файл'
  }));
}};