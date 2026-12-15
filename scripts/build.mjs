import { mkdir, cp, copyFile, rm } from 'node:fs/promises';
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'style.css', 'app.mjs', 'planner.mjs', 'planning.mjs', 'dates.mjs', 'catalog.mjs', 'services-data.mjs']) await copyFile(file, 'dist/' + file);
await cp('assets', 'dist/assets', { recursive: true });
await copyFile('.nojekyll', 'dist/.nojekyll');
console.log('Готово: dist/');
