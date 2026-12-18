#!/usr/bin/env node
// ============================================================
// Tripo ile Ay üssü modüllerini üretir ve sahneye bağlar.
//
//   node tools/tripo-uret.mjs plan            → üretilmemiş modüllerin tahmini kredisi (kredi harcamaz)
//   node tools/tripo-uret.mjs uret            → tahmini gösterir, onay ister, sırayla üretir
//   node tools/tripo-uret.mjs uret sera lab   → yalnızca bu kimlikler (Türkçe değil: greenhouse lab)
//   node tools/tripo-uret.mjs liste           → modüllerin durumu
//
// Gerekenler: Node.js 20+, bir kez `npx -y tripo-cli login --region ov`.
// Her model sırayla üretilir: kredi biterse bitenler elde kalır.
// Çıktı: varliklar/<kimlik>.glb, varliklar/manifest.json, varliklar/uretim-kaydi.md
// ============================================================
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, copyFileSync, appendFileSync, rmSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'varliklar');
const TMP = join(OUT, '.tripo-gecici');
const PROMPTS = JSON.parse(readFileSync(join(ROOT, 'tools', 'tripo-promptlar.json'), 'utf8'));
const MANIFEST = join(OUT, 'manifest.json');
const PRESET = process.env.TRIPO_FOR || 'ar-web';   // web için hafif model; 'game-pc' daha ayrıntılı

const tripo = (args) => execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['-y', 'tripo-cli', ...args],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], shell: process.platform === 'win32' });

const glbPath = (id) => join(OUT, `${id}.glb`);
const done = (id) => existsSync(glbPath(id));
const fullPrompt = (m) => `${m.prompt}, ${PROMPTS.ortak_son}`;

function manifestYaz() {
  const ids = Object.keys(PROMPTS.moduller).filter(done);
  writeFileSync(MANIFEST, JSON.stringify({ modeller: ids, guncelleme: new Date().toISOString() }, null, 2));
}

function findGlb(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { const r = findGlb(p); if (r) return r; }
    else if (f.toLowerCase().endsWith('.glb')) return p;
  }
  return null;
}

function hedefler(args) {
  const all = Object.entries(PROMPTS.moduller).filter(([, m]) => !m.atla);
  const sec = args.length ? all.filter(([id]) => args.includes(id)) : all;
  return sec.filter(([id]) => {
    if (done(id)) { console.log(`· ${id}: zaten var, atlanıyor (yeniden üretmek için dosyayı silin)`); return false; }
    return true;
  });
}

function tahmin(id, m) {
  // --dry-run kredi harcamaz; plan ve tahmini maliyeti yazdırır
  console.log(`\n── ${id} (${m.ad}) ──`);
  try { console.log(tripo(['make', fullPrompt(m), '--for', PRESET, '--dry-run']).trim()); }
  catch (e) { console.log('Tahmin alınamadı:', e.message); }
}

async function main() {
  const [cmd = 'liste', ...args] = process.argv.slice(2);
  mkdirSync(OUT, { recursive: true });

  if (cmd === 'liste') {
    for (const [id, m] of Object.entries(PROMPTS.moduller))
      console.log(`${done(id) ? '✔' : m.atla ? '–' : '○'} ${id.padEnd(11)} ${m.ad}`);
    return;
  }

  console.log('Bakiye:'); try { console.log(tripo(['balance']).trim()); } catch (e) {
    console.error('Tripo oturumu yok. Önce: npx -y tripo-cli login --region ov'); process.exit(1);
  }

  const list = hedefler(args);
  if (!list.length) { console.log('Üretilecek modül yok.'); manifestYaz(); return; }
  for (const [id, m] of list) tahmin(id, m);
  if (cmd === 'plan') return;

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ok = (await rl.question(`\n${list.length} modül sırayla üretilecek (yukarıdaki tahminler). Devam? (e/h) `)).trim().toLowerCase();
  rl.close();
  if (ok !== 'e' && ok !== 'evet') { console.log('Vazgeçildi, kredi harcanmadı.'); return; }

  for (const [id, m] of list) {
    console.log(`\n▶ ${id} üretiliyor…`);
    rmSync(TMP, { recursive: true, force: true });
    let out = '';
    try {
      out = tripo(['make', fullPrompt(m), '--for', PRESET, '--yes', '--no-open', '--name', id, '-o', TMP]);
    } catch (e) {
      console.error(`✖ ${id}: hata. Aynı isteği körlemesine tekrarlamayın; önce "npx -y tripo-cli history" ile görevin bitip bitmediğine bakın.`);
      appendFileSync(join(OUT, 'uretim-kaydi.md'), `| ${new Date().toISOString().slice(0, 16)} | ${id} | HATA | ${e.message.split('\n')[0]} |\n`);
      break;
    }
    const glb = existsSync(TMP) ? findGlb(TMP) : null;
    if (!glb) { console.error(`✖ ${id}: GLB bulunamadı (${TMP}). Çıktı:\n${out}`); break; }
    copyFileSync(glb, glbPath(id));
    let task = '';
    try { task = JSON.parse(readFileSync(join(dirname(glb), 'task.json'), 'utf8')).task_id || ''; } catch (e) { /* yok */ }
    const kayit = join(OUT, 'uretim-kaydi.md');
    if (!existsSync(kayit)) writeFileSync(kayit, '# Tripo üretim kaydı\n\n| Tarih | Yapı | Görev | Not |\n| --- | --- | --- | --- |\n');
    appendFileSync(kayit, `| ${new Date().toISOString().slice(0, 16)} | ${id} (${m.ad}) | ${task} | ${PRESET}; prompt: tools/tripo-promptlar.json |\n`);
    manifestYaz();
    console.log(`✔ ${id} → varliklar/${id}.glb`);
  }
  rmSync(TMP, { recursive: true, force: true });
  manifestYaz();
  console.log('\nBitti. Tarayıcıyı yenileyin: modeller sahnede basit şekillerin yerine geçer.');
}

main();
