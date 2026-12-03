# GeoXYZ — Landing page

Página de vendas do **GeoXYZ**, aplicação para georreferenciamento e topografia.
Feita em HTML, CSS e JavaScript puros, sem build e sem dependências.

## Estrutura

```
index.html        # página
css/style.css     # estilos (responsivo, respeita prefers-reduced-motion)
js/main.js        # interações
assets/favicon.svg
```

## Recursos da página

- Hero com curvas de nível animadas (canvas / marching squares) e mock do app
- Seções: recursos, demonstração, como funciona, planos, depoimentos, FAQ e contato
- Conversor interativo Geográfico → UTM (SIRGAS 2000 / GRS80) com geolocalização
- Alternância de preço mensal/anual, carrossel de depoimentos, FAQ em acordeão
- Formulário com validação e máscara de telefone (integre ao seu backend em `js/main.js`)

## Executar

Abra `index.html` no navegador, ou publique no GitHub Pages
(Settings → Pages → Branch `main` / root).
