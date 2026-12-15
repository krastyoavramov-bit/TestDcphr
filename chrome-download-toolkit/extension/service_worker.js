chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'DOWNLOAD_SELECTED' || !Array.isArray(message.items)) return;
  (async () => {
    const results = [];
    for (const item of message.items) {
      try {
        if (item.preparationError) throw new Error(item.preparationError);
        const url = new URL(item.url);
        if (!['http:', 'https:', 'data:'].includes(url.protocol)) throw new Error(`Неподдържан адрес: ${url.protocol}`);
        const filename = buildFilename(item, url);
        const id = await chrome.downloads.download({
          url: url.href,
          filename: `ChatGPT-Toolkit/${filename}`,
          conflictAction: 'uniquify',
          saveAs: false
        });
        results.push({ url: url.protocol === 'data:' ? 'data:[скрит]' : url.href, id, filename, ok: true });
      } catch (error) {
        results.push({ url: item.url, filename: item.filename || item.label || '', ok: false, error: String(error.message || error) });
      }
    }
    sendResponse({ results });
  })();
  return true;
});

function buildFilename(item, url) {
  let name = sanitizeFilename(item.filename || item.label || 'download');
  let extension = url.protocol === 'data:' ? ((url.pathname.match(/^image\/([a-z0-9.+-]+)/i)?.[1] || '').replace('jpeg', 'jpg').split('+')[0]) : (url.pathname.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase() || '');
  if (!extension && item.kind === 'image') {
    const format = (url.searchParams.get('fm') || url.searchParams.get('format') || '').toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg'].includes(format)) extension = format;
  }
  if (!extension && item.kind === 'image') extension = 'jpg';
  if (extension && !/\.[a-z0-9]{2,5}$/i.test(name)) name += `.${extension}`;
  return name.slice(0, 180);
}

function sanitizeFilename(value) {
  let name = String(value).split(/[?#]/)[0].split('/').pop() || 'download';
  try { name = decodeURIComponent(name); } catch (_) {}
  name = name.replace(/[\\/:*?"<>|\x00-\x1F]/g, '_').trim();
  return name.slice(0, 160) || 'download';
}