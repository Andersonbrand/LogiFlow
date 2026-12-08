// Procura marcas de conflito do Git esquecidas no código (<<<<<<<, =======, >>>>>>>).
// Uso: npm run verificar   (rode antes de fazer commit/push)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const IGNORAR = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.vercel']);
const EXT = /\.(js|jsx|ts|tsx|mjs|cjs|json|css|html|md|sql|yml|yaml)$|^\.gitignore$/;
const achados = [];

(function varrer(dir) {
    for (const nome of readdirSync(dir)) {
        if (IGNORAR.has(nome)) continue;
        const p = join(dir, nome);
        if (statSync(p).isDirectory()) { varrer(p); continue; }
        if (!EXT.test(nome)) continue;
        readFileSync(p, 'utf8').split(/\r?\n/).forEach((l, i) => {
            if (/^(<<<<<<< |=======$|>>>>>>> )/.test(l)) achados.push(`${p}:${i + 1}  ${l.slice(0, 40)}`);
        });
    }
})('.');

if (achados.length) {
    console.error(`\n✖ ${achados.length} marca(s) de conflito do Git encontradas — resolva antes de publicar:\n`);
    achados.forEach(a => console.error('  ' + a));
    process.exit(1);
}
console.log('✔ Nenhuma marca de conflito do Git encontrada.');
