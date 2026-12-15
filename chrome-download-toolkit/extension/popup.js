const scanButton = document.getElementById('scan');
const selectAllButton = document.getElementById('selectAll');
const downloadButton = document.getElementById('download');
const imagesOnly = document.getElementById('imagesOnly');
const resultsList = document.getElementById('results');
const statusBox = document.getElementById('status');
const countLabel = document.getElementById('count');
const chooseHtmlButton = document.getElementById('chooseHtml');
const chooseFolderButton = document.getElementById('chooseFolder');
const htmlInput = document.getElementById('htmlInput');
const folderInput = document.getElementById('folderInput');
const localPanel = document.getElementById('localPanel');
const localFilesSelect = document.getElementById('localFiles');
const openLocalButton = document.getElementById('openLocal');
const scanLocalButton = document.getElementById('scanLocal');
const localInfo = document.getElementById('localInfo');
let discovered = [];
let localFileMap = new Map();
let localHtmlFiles = [];
let objectUrls = new Map();

scanButton.addEventListener('click', scanPage);
selectAllButton.addEventListener('click', () => {
  const boxes = [...resultsList.querySelectorAll('input[type="checkbox"]')];
  const allChecked = boxes.length && boxes.every(box => box.checked);
  boxes.forEach(box => box.checked = !allChecked);
  updateDownloadButton();
});
imagesOnly.addEventListener('change', renderResults);
downloadButton.addEventListener('click', downloadSelected);
chooseHtmlButton.addEventListener('click', () => htmlInput.click());
chooseFolderButton.addEventListener('click', () => folderInput.click());
htmlInput.addEventListener('change', () => loadLocalFiles([...htmlInput.files]));
folderInput.addEventListener('change', () => loadLocalFiles([...folderInput.files]));
openLocalButton.addEventListener('click', openSelectedLocalHtml);
scanLocalButton.addEventListener('click', scanSelectedLocalHtml);

function normalizeRelativePath(path) {
  const parts = [];
  for (const part of String(path || '').replace(/\\/g, '/').split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return parts.join('/');
}

function isHtmlFile(file) { return /\.html?$/i.test(file.name); }

function loadLocalFiles(files) {
  if (!files.length) return;
  localFileMap = new Map();
  for (const file of files) {
    const relative = normalizeRelativePath(file.webkitRelativePath || file.name);
    localFileMap.set(relative, file);
  }
  localHtmlFiles = files.filter(isHtmlFile).map(file => ({
    file,
    path: normalizeRelativePath(file.webkitRelativePath || file.name)
  }));
  localHtmlFiles.sort((a, b) => a.path.localeCompare(b.path, 'bg'));
  if (!localHtmlFiles.length) {
    localPanel.hidden = true;
    setStatus('В избраното няма HTML файлове. Избери .html файл или папка, която ги съдържа.');
    return;
  }
  localFilesSelect.replaceChildren();
  localHtmlFiles.forEach((entry, index) => {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = entry.path;
    localFilesSelect.append(option);
  });
  localPanel.hidden = false;
  const folderMode = files.some(file => file.webkitRelativePath);
  const assetCount = files.length - localHtmlFiles.length;
  localInfo.textContent = `${localHtmlFiles.length} HTML файла · ${assetCount} други файла. ${folderMode ? 'Относителните изображения, CSS и линкове ще се свържат от избраната папка.' : 'За изображения и ресурси до HTML файла избери цялата папка.'}`;
  setStatus(`Заредени са ${files.length} локални файла. Избери HTML и натисни „Отвори избрания HTML“.`);
}

function getObjectUrl(file) {
  if (!objectUrls.has(file)) objectUrls.set(file, URL.createObjectURL(file));
  return objectUrls.get(file);
}

function resolveLocalReference(reference, htmlPath) {
  if (!reference || /^(?:[a-z]+:|\\/\\/|#|data:|blob:)/i.test(reference)) return null;
  const clean = decodeURIComponent(reference.split('#')[0].split('?')[0]);
  const base = htmlPath.includes('/') ? htmlPath.slice(0, htmlPath.lastIndexOf('/') + 1) : '';
  const normalized = normalizeRelativePath(clean.startsWith('/') ? clean.slice(1) : base + clean);
  const file = localFileMap.get(normalized);
  return file ? getObjectUrl(file) : null;
}

function rewriteCssUrls(css, htmlPath) {
  return css.replace(/url\\(\\s*(['"]?)([^'")]+)\\1\\s*\\)/gi, (whole, quote, ref) => {
    const localUrl = resolveLocalReference(ref.trim(), htmlPath);
    return localUrl ? `url("${localUrl}")` : whole;
  });
}

function openSelectedLocalHtml() {
  const entry = localHtmlFiles[Number(localFilesSelect.value)];
  if (!entry) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = new DOMParser().parseFromString(String(reader.result || ''), 'text/html');
      parsed.querySelectorAll('script, iframe, object, embed, frame, frameset').forEach(node => node.remove());
      parsed.querySelectorAll('*').forEach(element => {
        [...element.attributes].forEach(attribute => {
          const name = attribute.name.toLowerCase();
          if (name.startsWith('on')) element.removeAttribute(attribute.name);
          else if (['src', 'href', 'poster', 'data-src', 'data-original'].includes(name)) {
            const localUrl = resolveLocalReference(attribute.value, entry.path);
            if (localUrl) element.setAttribute(attribute.name === 'data-src' || name === 'data-original' ? 'src' : attribute.name, localUrl);
            else if (name === 'href' && !/^(?:https?:|mailto:|tel:|#)/i.test(attribute.value)) element.removeAttribute('href');
          } else if (name === 'srcset') {
            const rewritten = attribute.value.split(',').map(part => {
              const bits = part.trim().split(/\\s+/);
              const localUrl = resolveLocalReference(bits[0], entry.path);
              if (localUrl) bits[0] = localUrl;
              return bits.join(' ');
            }).join(', ');
            element.setAttribute('srcset', rewritten);
          } else if (name === 'style') element.setAttribute('style', rewriteCssUrls(attribute.value, entry.path));
        });
      });
      parsed.querySelectorAll('style').forEach(style => style.textContent = rewriteCssUrls(style.textContent, entry.path));
      parsed.querySelectorAll('a[href]').forEach(anchor => {
        const localUrl = resolveLocalReference(anchor.getAttribute('href'), entry.path);
        if (localUrl) anchor.href = localUrl;
      });
      const html = '<!doctype html>\\n' + parsed.documentElement.outerHTML;
      const previewUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
      chrome.tabs.create({ url: previewUrl });
      setStatus(`Отварям локалния каталог: ${entry.path}`);
    } catch (error) {
      setStatus(`Не успях да отворя HTML файла: ${error.message || error}`);
    }
  };
  reader.onerror = () => setStatus('Грешка при прочитане на локалния HTML файл.');
  reader.readAsText(entry.file);
}

function scanSelectedLocalHtml() {
  const entry = localHtmlFiles[Number(localFilesSelect.value)];
  if (!entry) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const doc = new DOMParser().parseFromString(String(reader.result || ''), 'text/html');
      const found = new Map();
      const addReference = (raw, kind='image', label='') => {
        if (!raw) return;
        const ref = raw.trim().replace(/^['"]|['"]$/g, '');
        if (!ref || /^(?:data:|blob:|javascript:|mailto:|tel:|#)/i.test(ref)) return;
        if (/^https?:\\/\\//i.test(ref)) {
          if (!found.has(ref)) found.set(ref, { url: ref, label: label || ref.split('/').pop().split(/[?#]/)[0] || 'Файл', kind });
          return;
        }
        if (/^(?:[a-z]+:|\\/\\/)/i.test(ref)) return;
        const file = localFileMap.get(normalizeRelativePath((entry.path.includes('/') ? entry.path.slice(0, entry.path.lastIndexOf('/') + 1) : '') + ref.split('#')[0].split('?')[0]));
        if (file && !found.has(file)) found.set(file, { url: '', file, label: label || file.name, kind, local: true });
      };
      doc.querySelectorAll('img[src],source[src],video[poster],audio[src],video[src],a[href],link[href]').forEach(el => {
        const attr = el.tagName === 'A' || el.tagName === 'LINK' ? 'href' : (el.tagName === 'VIDEO' ? 'poster' : 'src');
        const val = el.getAttribute(attr);
        const kind = /^(A|LINK)$/.test(el.tagName) ? 'file' : 'image';
        addReference(val, kind, el.getAttribute('alt') || el.getAttribute('download') || '');
      });
      doc.querySelectorAll('[srcset]').forEach(el => el.getAttribute('srcset').split(',').forEach(part => addReference(part.trim().split(/\\s+/)[0], 'image')));
      doc.querySelectorAll('[data-src],[data-original]').forEach(el => addReference(el.getAttribute('data-src') || el.getAttribute('data-original'), 'image'));
      const cssTexts = [...doc.querySelectorAll('style')].map(el => el.textContent || '');
      doc.querySelectorAll('[style]').forEach(el => cssTexts.push(el.getAttribute('style') || ''));
      for (const css of cssTexts) {
        for (const match of css.matchAll(/url\\(\\s*['"]?([^'")]+)['"]?\\s*\\)/gi)) addReference(match[1], 'image');
      }
      discovered = [...found.values()];
      renderResults();
      setStatus(discovered.length ? `Локално сканиране: открити ${discovered.length} ресурса. Маркирай и натисни „Свали избраните“.` : 'Не открих локални изображения или файлови линкове. Ако ресурсите са в друга папка, избери цялата папка.');
    } catch (error) { setStatus(`Грешка при локално сканиране: ${error.message || error}`); }
  };
  reader.onerror = () => setStatus('Не успях да прочета локалния HTML файл.');
  reader.readAsText(entry.file);
}

async function scanPage() {
  setStatus('Сканирам текущата страница…');
  resultsList.replaceChildren();
  discovered = [];
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https?:/.test(tab.url || '')) throw new Error('Тази страница не позволява сканиране. Отвори обикновен уебсайт.');
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    const injection = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => typeof globalThis.__krastyoToolkitScan === 'function' ? globalThis.__krastyoToolkitScan() : []
    });
    discovered = injection?.[0]?.result || [];
    renderResults();
    setStatus(discovered.length ? 'Провери списъка и маркирай файловете, които искаш да свалиш.' : 'Сканирането приключи, но не открих директни изображения или файлови линкове.');
  } catch (error) {
    setStatus(error.message || 'Неуспешно сканиране.');
  }
}

function renderResults() {
  const items = discovered.filter(item => !imagesOnly.checked || item.kind === 'image');
  resultsList.replaceChildren();
  items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'item';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.dataset.index = String(index);
    checkbox.addEventListener('change', updateDownloadButton);
    li.append(checkbox);

    if (item.kind === 'image') {
      const img = document.createElement('img');
      img.className = 'thumb';
      img.src = item.preview || item.url;
      img.alt = '';
      img.onerror = () => { img.replaceWith(makeFileIcon('🖼️')); };
      li.append(img);
    } else {
      li.append(makeFileIcon('📄'));
    }

    const meta = document.createElement('div');
    meta.className = 'meta';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = item.label || 'Файл';
    const sub = document.createElement('span');
    sub.className = 'sub';
    sub.textContent = (item.local ? 'Локален файл' : (() => { try { return new URL(item.url).hostname; } catch (_) { return 'Файл'; } })()) + ' · ' + item.kind;
    meta.append(name, sub);
    li.append(meta);
    resultsList.append(li);
  });
  countLabel.textContent = `${items.length} открити`;
  selectAllButton.disabled = items.length === 0;
  resultsList.dataset.visibleCount = String(items.length);
  updateDownloadButton();
}

function makeFileIcon(text) {
  const span = document.createElement('span');
  span.className = 'file-icon';
  span.textContent = text;
  return span;
}

function updateDownloadButton() {
  const selected = resultsList.querySelectorAll('input[type="checkbox"]:checked').length;
  downloadButton.disabled = selected === 0;
  downloadButton.textContent = `Свали избраните (${selected})`;
}

async function downloadSelected() {
  const visible = discovered.filter(item => !imagesOnly.checked || item.kind === 'image');
  const selectedIndexes = [...resultsList.querySelectorAll('input[type="checkbox"]:checked')].map(box => Number(box.dataset.index));
  const selected = selectedIndexes.map(index => visible[index]).filter(Boolean);
  if (!selected.length) return;
  const confirmed = confirm(`Ще бъдат изпратени ${selected.length} файла за изтегляне в Downloads/Krastyo-Toolkit. Продължаваме ли?`);
  if (!confirmed) return;
  downloadButton.disabled = true;
  setStatus(`Изпращам ${selected.length} файла към Chrome Downloads…`);
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const prepared = [];
    const blobItems = selected.filter(item => item.url.startsWith('blob:'));
    let blobData = new Map();
    if (blobItems.length) {
      if (!tab?.id) throw new Error('Не мога да достъпя активния таб за прочитане на blob ресурсите.');
      const urls = blobItems.map(item => item.url);
      const injected = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        world: 'MAIN',
        func: async (blobUrls) => {
          const output = [];
          for (const url of blobUrls) {
            try {
              const response = await fetch(url);
              if (!response.ok) throw new Error(`HTTP ${response.status}`);
              const blob = await response.blob();
              const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => reject(new Error('Неуспешно прочитане на blob'));
                reader.readAsDataURL(blob);
              });
              output.push({ url, dataUrl, type: blob.type, size: blob.size });
            } catch (error) { output.push({ url, error: String(error.message || error) }); }
          }
          return output;
        },
        args: [urls]
      });
      for (const item of (injected?.[0]?.result || [])) {
        if (item.dataUrl) blobData.set(item.url, item.dataUrl);
        else blobData.set(item.url, { error: item.error || 'Неуспешно прочитане на blob' });
      }
    }
    for (const item of selected) {
      if (item.url.startsWith('blob:')) {
        const value = blobData.get(item.url);
        if (typeof value === 'string') prepared.push({ ...item, url: value, filename: item.label });
        else prepared.push({ ...item, preparationError: value?.error || 'Blob ресурсът не може да бъде прочетен.' });
      } else prepared.push(item);
    }
    const localPrepared = await Promise.all(prepared.map(async item => {
      if (!item.local || !item.file) return item;
      try {
        const dataUrl = await new Promise((resolve, reject) => {
          const fr = new FileReader(); fr.onload = () => resolve(fr.result); fr.onerror = () => reject(new Error('Неуспешно прочитане на локалния файл')); fr.readAsDataURL(item.file);
        });
        return { ...item, url: dataUrl, filename: item.file.name, local: false };
      } catch (error) { return { ...item, preparationError: error.message || String(error) }; }
    }));
    chrome.runtime.sendMessage({ type: 'DOWNLOAD_SELECTED', items: localPrepared.map(item => ({ url: item.url, label: item.label, filename: item.filename || item.file?.name, kind: item.kind, preparationError: item.preparationError })) }, response => {
      const results = response?.results || [];
      const ok = results.filter(result => result.ok).length;
      const failures = results.filter(result => !result.ok);
      const details = failures.slice(0, 3).map(result => `${result.filename || result.url}: ${result.error}`).join(' | ');
      setStatus(`Готово: ${ok} успешно, ${failures.length} неуспешни.${details ? ' Причина: ' + details : ' Провери Downloads/Krastyo-Toolkit.'}`);
      downloadButton.disabled = false;
    });
  } catch (error) {
    setStatus(`Грешка при подготовка на файловете: ${error.message || error}`);
    downloadButton.disabled = false;
  }
}

function setStatus(message) { statusBox.textContent = message; }
