import { defineConfig } from 'vite';
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = dirname(fileURLToPath(import.meta.url));

// Os sprites retrabalhados (elfos/anões/meio-orcs, traço cel unificado) são
// versionados como base64 em .art-restyle-b64/ porque a rota de escrita
// disponível só aceita UTF-8. No build, decodificamos para os mesmos nomes
// .webp em MasterRolePlay/assets/sprites/ antes de o Rollup resolver os
// new URL(...) — nomes, referências e código do jogo não mudam.
// Ver .art-restyle-b64/README.md para o porquê e como reverter.
function decodeArtRestyle() {
  return {
    name: 'decode-art-restyle',
    apply: 'build',
    buildStart() {
      const srcDir = join(rootDir, '.art-restyle-b64');
      const destDir = join(rootDir, 'MasterRolePlay', 'assets', 'sprites');
      if (!existsSync(srcDir)) return;
      let count = 0;
      for (const file of readdirSync(srcDir)) {
        if (!file.endsWith('.webp.b64')) continue;
        const data = Buffer.from(readFileSync(join(srcDir, file), 'utf8'), 'base64');
        writeFileSync(join(destDir, file.slice(0, -4)), data);
        count++;
      }
      console.log(`[decode-art-restyle] ${count} sprites decodificados para MasterRolePlay/assets/sprites/`);
    },
  };
}

export default defineConfig({
  base: '/Oraculo/',
  plugins: [decodeArtRestyle()],
  build: {
    rollupOptions: {
      input: ['index.html', 'MindRolePlay/index.html', 'RollMaster/index.html', 'MasterRolePlay/index.html'],
    },
  },
});
