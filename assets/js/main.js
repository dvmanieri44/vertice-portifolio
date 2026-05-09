const MENU_SCROLL_OFFSET = 40;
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

  return `rgba(${vermelho},${verde},${azul},${opacidade})`;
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
