import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SOURCE_FILE = fs.existsSync('V_rtice - Site _standalone_.html')
  ? 'V_rtice - Site _standalone_.html'
  : 'archive/original-standalone.html';

const PROJECT_DIRS = [
  'archive',
  'assets/css',
  'assets/fonts',
  'assets/images',
  'assets/js',
  'tools',
];

const sourceHtml = fs.readFileSync(SOURCE_FILE, 'utf8');

function readBundlerBlock(type) {
  const marker = `<script type="__bundler/${type}">`;
  const start = sourceHtml.indexOf(marker);
  if (start === -1) throw new Error(`Bloco ${type} nao encontrado.`);

  const contentStart = start + marker.length;
  const end = sourceHtml.indexOf('</script>', contentStart);
  if (end === -1) throw new Error(`Fim do bloco ${type} nao encontrado.`);

  return sourceHtml.slice(contentStart, end).trim();
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

function decodeAsset(entry) {
  const bytes = Buffer.from(entry.data, 'base64');
  return entry.compressed ? zlib.gunzipSync(bytes) : bytes;
}

function extensionForMime(mime) {
  const extensions = {
    'font/woff2': '.woff2',
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/svg+xml': '.svg',
  };

  return extensions[mime] ?? '.bin';
}

function buildAssetName(uuid, entry, indexByType) {
  const extension = extensionForMime(entry.mime);
  const number = String(indexByType[entry.mime]).padStart(2, '0');

  if (entry.mime === 'font/woff2') return `font-${number}${extension}`;
  if (entry.mime?.startsWith('image/')) return `vertice-logo${extension}`;

  return `asset-${number}${extension}`;
}

function folderForMime(mime) {
  if (mime === 'font/woff2') return 'assets/fonts';
  if (mime?.startsWith('image/')) return 'assets/images';
  return 'assets';
}

function isPublicSiteAsset(entry) {
  return entry.mime === 'font/woff2' || entry.mime?.startsWith('image/');
}

function splitTemplate(template, assetMap) {
  let html = template;

  for (const [uuid, assetPath] of Object.entries(assetMap)) {
    html = html.split(uuid).join(assetPath);
  }

  html = html
    .replaceAll(' integrity="sha384-hD6/rw4ppMLGNu3tX5cjIb+uRZ7UkRJ6BPkLpg4hAu/6onKUg4lLsHAs9EBPT82L"', '')
    .replaceAll(' integrity="sha384-u6aeetuaXnQ38mYT8rp6sbXaQe3NL9t+IBXmnYxwkUI2Hw4bsp2Wvmx4yRQF1uAm"', '')
    .replaceAll(' integrity="sha384-m08KidiNqLdpJqLq95G/LEi8Qvjl/xUYll3QILypMoQ65QorJ9Lvtp2RXYGBFj1y"', '')
    .replaceAll(' crossorigin="anonymous"', '');

  const styleBlocks = [...html.matchAll(/<style>([\s\S]*?)<\/style>/gi)];
  if (styleBlocks.length === 0) {
    throw new Error('Nenhum bloco de CSS encontrado.');
  }

  let css = [
    '/*',
    '  Estilos principais do site Vértice Barbearia.',
    '  O arquivo foi separado do HTML standalone para facilitar manutenção.',
    '*/',
    '',
    ...styleBlocks.flatMap((styleBlock, index) => [
      `/* Bloco de estilos ${index + 1} extraido do HTML original. */`,
      styleBlock[1].trim(),
      '',
    ]),
    '',
  ].join('\n');

  css = css
    .replaceAll('url("assets/fonts/', 'url("../fonts/')
    .replaceAll("url('assets/fonts/", "url('../fonts/")
    .replaceAll('url("assets/images/', 'url("../images/')
    .replaceAll("url('assets/images/", "url('../images/");

  html = html.replace(styleBlocks[0][0], '<link rel="stylesheet" href="assets/css/styles.css">');
  for (const styleBlock of styleBlocks.slice(1)) {
    html = html.replace(styleBlock[0], '');
  }

  const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  if (inlineScripts.length < 2) {
    throw new Error(`Esperados scripts inline de configuracao e interacao, encontrados ${inlineScripts.length}.`);
  }

  const configScript = inlineScripts.find((match) => match[1].includes('TWEAK_DEFAULTS'));
  const mainScript = inlineScripts.find((match) => match[1].includes('applyTweaks'));

  if (!configScript || !mainScript) {
    throw new Error('Nao foi possivel localizar os scripts principais do site.');
  }

  const configJs = `// Configurações visuais que podem ser alteradas sem mexer no HTML.
const SITE_CONFIG = {
  accent: '#e8e2d5',
  showScheduling: true,
  showTeam: true,
  showGallery: true,
  showTestimonials: true,
};
`;

  const mainJs = `const MENU_SCROLL_OFFSET = 40;
const REVEAL_SELECTOR = '.reveal, .reveal-stagger';

const menuPrincipal = document.getElementById('nav');

function atualizarEstadoDoMenu() {
  if (!menuPrincipal) return;

  menuPrincipal.classList.toggle('scrolled', window.scrollY > MENU_SCROLL_OFFSET);
}

function observarElementosRevelaveis() {
  const elementosRevelaveis = document.querySelectorAll(REVEAL_SELECTOR);

  if (!('IntersectionObserver' in window)) {
    elementosRevelaveis.forEach((elemento) => elemento.classList.add('in'));
    return;
  }

  const observadorDeRevelacao = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;

      entrada.target.classList.add('in');
      observadorDeRevelacao.unobserve(entrada.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });

  elementosRevelaveis.forEach((elemento) => observadorDeRevelacao.observe(elemento));
}

function hexParaRgba(corHexadecimal, opacidade) {
  const hexadecimal = corHexadecimal.replace('#', '');
  const vermelho = parseInt(hexadecimal.slice(0, 2), 16);
  const verde = parseInt(hexadecimal.slice(2, 4), 16);
  const azul = parseInt(hexadecimal.slice(4, 6), 16);

  return \`rgba(\${vermelho},\${verde},\${azul},\${opacidade})\`;
}

function alternarVisibilidadeDaSecao(idDaSecao, deveMostrar) {
  const secao = document.getElementById(idDaSecao);
  if (!secao) return;

  secao.style.display = deveMostrar ? '' : 'none';
}

function aplicarConfiguracaoVisual(configuracao) {
  document.documentElement.style.setProperty('--accent', configuracao.accent);
  document.documentElement.style.setProperty('--accent-soft', hexParaRgba(configuracao.accent, 0.18));

  // Cada chave controla uma seção opcional da landing page.
  alternarVisibilidadeDaSecao('hoursCol', configuracao.showScheduling);
  alternarVisibilidadeDaSecao('equipe', configuracao.showTeam);
  alternarVisibilidadeDaSecao('galeria', configuracao.showGallery);
  alternarVisibilidadeDaSecao('depoimentos', configuracao.showTestimonials);
}

window.addEventListener('scroll', atualizarEstadoDoMenu);

atualizarEstadoDoMenu();
observarElementosRevelaveis();
aplicarConfiguracaoVisual(SITE_CONFIG);
`;

  html = html.replace(configScript[0], '<script src="assets/js/site-config.js"></script>');
  html = html.replace(mainScript[0], '<script src="assets/js/main.js"></script>');

  const tweaksScript = [...html.matchAll(/<script type="text\/babel">([\s\S]*?)<\/script>/gi)]
    .find((match) => match[1].includes('function Tweaks'));

  if (tweaksScript) {
    html = html.replace(tweaksScript[0], '');
  }

  html = html
    .replace('<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="">\n', '')
    .replace(/\n?<script(?: type="text\/babel")? src="[0-9a-f-]+"[\s\S]*?<\/script>/g, '')
    .replace(/\n?<div id="tweaks-root"><\/div>/g, '')
    .replace('<section class="section" data-screen-label="06 Depoimentos">', '<section class="section" id="depoimentos" data-screen-label="06 Depoimentos">')
    .replace(/<body>/, '<body>\n  <!-- Conteudo principal da landing page da barbearia. -->')
    .replaceAll('<!-- ──', '<!--')
    .replaceAll('── -->', '-->');

  return { html, css, configJs, mainJs };
}

for (const dir of PROJECT_DIRS) fs.mkdirSync(dir, { recursive: true });

const manifest = JSON.parse(readBundlerBlock('manifest'));
const template = JSON.parse(readBundlerBlock('template'));
const indexByType = {};
const assetMap = {};

for (const [uuid, entry] of Object.entries(manifest)) {
  if (!isPublicSiteAsset(entry)) continue;

  indexByType[entry.mime] = (indexByType[entry.mime] ?? 0) + 1;
  const fileName = buildAssetName(uuid, entry, indexByType);
  const assetPath = `${folderForMime(entry.mime)}/${fileName}`;
  writeFile(assetPath, decodeAsset(entry));
  assetMap[uuid] = assetPath.replaceAll('\\', '/');
}

const { html, css, configJs, mainJs } = splitTemplate(template, assetMap);

writeFile('index.html', html);
writeFile('assets/css/styles.css', css);
writeFile('assets/js/site-config.js', configJs);
writeFile('assets/js/main.js', mainJs);

writeFile('archive/original-standalone.html', sourceHtml);

console.log(JSON.stringify({
  source: SOURCE_FILE,
  output: 'index.html',
  assets: Object.keys(assetMap).length,
  folders: PROJECT_DIRS,
}, null, 2));
