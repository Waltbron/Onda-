import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {INDEXAR_EN_GOOGLE} from '../../scripts/indexacion.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

// Mientras ONDA no salga a Google, ninguna página del sitio puede quedar indexable.
test('antes del lanzamiento todo el sitio lleva noindex', {skip: INDEXAR_EN_GOOGLE}, () => {
  assert.match(fs.readFileSync(path.join(ROOT, 'site/index.html'), 'utf8'), /name="robots" content="noindex/);
  for (const file of ['scripts/seo-pages.mjs', 'scripts/share-pages.mjs']) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const m of src.matchAll(/name="robots" content="([^"]*)"/g)) {
      assert.match(m[1], /INDEXAR_EN_GOOGLE/, `${file}: robots sin pasar por el interruptor`);
    }
  }
});
