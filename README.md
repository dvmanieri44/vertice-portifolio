# Vértice Barbearia

Site estático organizado a partir do HTML standalone original.

## Estrutura

- `index.html`: marcação principal da página.
- `assets/css/styles.css`: estilos, fontes locais e responsividade.
- `assets/js/site-config.js`: configurações visuais simples.
- `assets/js/main.js`: comportamento da navegação, animações de entrada e seções opcionais.
- `assets/images/`: imagens usadas pelo site.
- `assets/fonts/`: fontes locais extraídas do export original.
- `archive/original-standalone.html`: cópia preservada do arquivo original.
- `tools/organize-standalone.mjs`: utilitário usado para refazer a extração do standalone.

## Ajustes rápidos

Edite `assets/js/site-config.js` para alterar a cor de destaque ou ocultar seções sem mexer no HTML.

```js
const SITE_CONFIG = {
  accent: '#e8e2d5',
  showScheduling: true,
  showTeam: true,
  showGallery: true,
  showTestimonials: true,
};
```
