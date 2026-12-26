// Vercel에서 도는 빌드. 키가 있으면 새 주 순위를 받고, 못 받으면 가진 순위로 만든다.
import { access } from 'node:fs/promises';
const saved = () => access(new URL('../public/data.json', import.meta.url)).then(() => true, () => false);
if (process.env.GENRANK_API_KEY) {
  try { await import('./fetch-genrank.mjs'); } catch (e) { if (!(await saved())) throw e; console.warn(`새 순위를 받지 못해 저장된 순위를 씁니다: ${e.message}`); }
} else if (!(await saved())) throw new Error('GENRANK_API_KEY가 필요합니다.');
await import('./build.mjs');
