import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');

test('voltar do detalhe restaura busca/filtro e rolagem',()=>{
 const c=read('src/components/back-to-results.tsx');
 // Origem salva ao clicar em qualquer link de produto (card, carrossel,
 // balão/página do carrinho, checkout) via rastreador global no Footer.
 assert.match(c,/CatalogOriginTracker/);
 assert.match(c,/sessionStorage\.setItem\(ORIGIN_KEY/);
 assert.match(c,/scrollY:window\.scrollY/);
 assert.match(c,/location\.pathname\+location\.search/);
 assert.match(c,/\\\/produto\\\//);
 const ui=read('src/components/ui.tsx');
 assert.match(ui,/<CatalogOriginTracker\/>/);
 // Botão com rótulo conforme a origem e restauração da rolagem.
 assert.match(c,/Voltar aos resultados/);
 assert.match(c,/Voltar ao catálogo/);
 assert.match(c,/Voltar ao carrinho/);
 assert.match(c,/RESTORE_KEY/);
 assert.match(c,/window\.scrollTo\(0,r\.scrollY\)/);
 assert.match(c,/router\.push\(origin\.url,\{scroll:false\}\)/);
 // Voltar do navegador também restaura.
 assert.match(c,/popstate/);
});

test('link direto cai no catálogo da categoria, com breadcrumb',()=>{
 const c=read('src/components/back-to-results.tsx');
 assert.match(c,/o\.slug===slug/);
 assert.match(c,/\?cat=\$\{encodeURIComponent\(category\)\}#catalogo/);
 assert.match(c,/aria-label="Você está aqui"/);
 assert.match(c,/aria-current="page"/);
 assert.match(c,/min-height:44px/);
 assert.match(c,/:focus-visible/);
 const page=read('src/app/produto/[slug]/page.tsx');
 assert.match(page,/<BackToResults slug=\{p\.slug\} category=\{p\.category\}/);
});

test('catálogo lê busca/filtro da URL sem sobrescrever ao voltar',()=>{
 const home=read('src/app/page.tsx');
 assert.match(home,/catalogQuerySchema\.parse\(\{cat:sp\.cat,q:sp\.q\}\)/);
 assert.doesNotMatch(home,/defaultValue=\{q\}/); // busca única no header
 assert.match(home,/catalog-search-note/);
});
