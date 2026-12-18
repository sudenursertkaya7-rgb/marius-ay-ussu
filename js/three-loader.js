// Three.js'i önce projenin içinden (vendor/), bulamazsa internetten yükler.
// vendor/ kopyası internet olmadan çalışan yedek demo için gereklidir.
// İndirme: README.md → "Three.js'i projeye ekleme".
const VERSION = '0.170.0';
const LOCAL = new URL('../vendor/three.module.js', import.meta.url).href;
const CDN = `https://cdn.jsdelivr.net/npm/three@${VERSION}/build/three.module.js`;

async function load() {
  try {
    return await import(LOCAL);
  } catch (e) {
    console.warn('vendor/three.module.js bulunamadı, CDN deneniyor…');
    return await import(CDN);
  }
}

export const THREE = await load();
