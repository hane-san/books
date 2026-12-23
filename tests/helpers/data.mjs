// 本番のデータ（全作品）を Node で読む
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT, readWork } from '../../tools/lib/works.mjs';

export const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

export function loadCatalog() {
  const sandbox = vm.createContext({ window: {} });
  vm.runInContext(read('data/catalog.js'), sandbox);
  return sandbox.window.BOOKS_CATALOG;
}
export const allRows = () => loadCatalog().flatMap(w => readWork(w.id).flatMap(s => s.rows));
