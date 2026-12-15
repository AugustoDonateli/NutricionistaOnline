// Ajustes do build web para o GitHub Pages (app de página única).
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html não encontrado. Rode "expo export -p web" antes.');
  process.exit(1);
}
// O GitHub Pages devolve 404.html para rotas desconhecidas: com uma cópia do index, o roteador do app assume.
copyFileSync(join(dist, 'index.html'), join(dist, '404.html'));
// Evita que o Jekyll ignore pastas que começam com "_" (ex.: _expo).
writeFileSync(join(dist, '.nojekyll'), '');
console.log('postexport: 404.html e .nojekyll criados');
