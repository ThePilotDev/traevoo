/* =========================================================
   TRAEVOO — build estático para Cloudflare Pages
   Uso:
     node tools/build.mjs                 → producción
     node tools/build.mjs --env=staging   → staging (noindex + badge)
   ========================================================= */
import { rm, mkdir, cp, readdir, stat, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const envArg = process.argv.find((a) => a.startsWith('--env='));
const envName = (envArg ? envArg.split('=')[1] : 'production').trim();
if (!['production', 'staging'].includes(envName)) {
  console.error('Entorno no válido: ' + envName);
  process.exit(1);
}

const FILES = ['index.html', 'manifest.webmanifest', '404.html'];

async function main() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  for (const f of FILES) {
    if (existsSync(join(root, f))) await cp(join(root, f), join(dist, f));
  }

  await cp(join(root, 'assets'), join(dist, 'assets'), { recursive: true });

  await mkdir(join(dist, 'brand'), { recursive: true });
  await cp(join(root, 'brand', 'isotype.svg'), join(dist, 'brand', 'isotype.svg'));
  if (existsSync(join(root, 'brand', 'isotype-inverse.svg'))) {
    await cp(join(root, 'brand', 'isotype-inverse.svg'), join(dist, 'brand', 'isotype-inverse.svg'));
  }
  await cp(join(root, 'brand', 'icons'), join(dist, 'brand', 'icons'), { recursive: true });

  // Cloudflare Pages Functions (API)
  if (existsSync(join(root, 'functions'))) {
    await cp(join(root, 'functions'), join(dist, 'functions'), { recursive: true });
  }

  // entorno
  await cp(join(root, 'env', envName + '.js'), join(dist, 'env.js'));

  // sello de versión: cambia la URL de cada asset en cada build
  const buildId = Date.now().toString(36);
  const indexPath = join(dist, 'index.html');
  let html = await readFile(indexPath, 'utf8');
  html = html.replace(/(src|href)="((?:assets\/|env\.js|brand\/icons\/)[^"]*)"/g, function (m, attr, p) {
    return attr + '="' + p + '?v=' + buildId + '"';
  });
  await writeFile(indexPath, html, 'utf8');

  // cabeceras (y noindex en staging)
  let headers = await readFile(join(root, 'tools', '_headers'), 'utf8');
  if (envName === 'staging') {
    headers = headers.replace('/*\n', '/*\n  X-Robots-Tag: noindex, nofollow\n');
  }
  await writeFile(join(dist, '_headers'), headers, 'utf8');

  // sitemap y robots
  const site = envName === 'staging' ? 'https://traevoo-staging.pages.dev' : 'https://traevoo.pages.dev';
  const dataSrc = await readFile(join(root, 'assets', 'js', 'data.js'), 'utf8');
  const slugs = Array.from(dataSrc.matchAll(/slug: '([^']+)'/g)).map(function (m) { return m[1]; });
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: site + '/', pri: '1.0' },
    { loc: site + '/tienda', pri: '0.9' },
    { loc: site + '/novedades', pri: '0.8' },
    { loc: site + '/ofertas', pri: '0.8' },
    { loc: site + '/ayuda', pri: '0.5' },
    { loc: site + '/legal', pri: '0.3' }
  ].concat(slugs.map(function (sl) { return { loc: site + '/p/' + sl, pri: '0.7' }; }));

  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(function (u) {
      return '  <url><loc>' + u.loc + '</loc><lastmod>' + today + '</lastmod><priority>' + u.pri + '</priority></url>';
    }).join('\n') + '\n</urlset>\n';
  await writeFile(join(dist, 'sitemap.xml'), sitemap, 'utf8');

  if (envName !== 'staging') {
    await writeFile(join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ' + site + '/sitemap.xml\n', 'utf8');
  } else {
    await writeFile(join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n', 'utf8');
  }

  // fallback SPA: las rutas limpias se sirven con index.html
  await writeFile(join(dist, '_redirects'), '/* /index.html 200\n', 'utf8');

  let bytes = 0, count = 0;
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else { bytes += (await stat(full)).size; count++; }
    }
  }
  await walk(dist);
  console.log(`dist [${envName}] listo: ${count} archivos · ${(bytes / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((e) => { console.error(e); process.exit(1); });
