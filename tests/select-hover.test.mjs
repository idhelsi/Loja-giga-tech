import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');

test('todos os selects sem hover de caixinha nativa',()=>{
 const css=read('src/app/globals.css');
 // padrão global cobre header, admin e selects futuros
 assert.match(css,/\nselect\{appearance:none;-webkit-appearance:none;cursor:pointer;min-height:48px;padding-right:42px;background-image:url\("data:image\/svg\+xml/);
 assert.match(css,/select:hover\{border-color:#06ed9d99;box-shadow:none;outline:none\}/);
 assert.match(css,/select:focus-visible\{border-color:#06ed9d;box-shadow:0 0 0 3px rgba\(6,237,157,\.32\);outline:none\}/);
 assert.match(css,/select:disabled\{opacity:\.55;cursor:not-allowed\}/);
 assert.match(css,/select option\{color:#f4fff9;background:#0b0f0d\}/);
 // header mantém chevron próprio, sem seta dupla nem caixinha
 assert.match(css,/\.shop-search select\{min-height:0;padding-right:18px;background-image:none\}/);
 assert.match(css,/\.shop-search select:hover[^{]*\{background-color:transparent;border:0;box-shadow:none;outline:none\}/);
});

test('arquivos com select cobertos pelo padrão global',()=>{
 for(const f of ['src/components/header.tsx','src/app/admin/page.tsx']){
  assert.match(read(f),/<select/,f);
 }
});
