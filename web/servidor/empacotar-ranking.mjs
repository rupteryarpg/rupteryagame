// Junta servidor/ranking.js, as regras do poder e os dados dos itens num arquivo só para a Edge Function rp-ranking.
// Rode na cópia montada do build, depois de servidor/gerar-ranking.mjs. O arquivo gerado é o que vai para o servidor.
import { rolldown } from 'rolldown';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const saida = new URL('../supabase/functions/rp-ranking/ranking.js', import.meta.url);
mkdirSync(new URL('.', saida), {recursive:true});
const b = await rolldown({input:new URL('./ranking.js', import.meta.url).pathname, logLevel:'warn'});
const {output} = await b.generate({format:'esm', minify:true});
const codigo = '// GERADO por servidor/empacotar-ranking.mjs: não edite à mão.\n' + output[0].code;
let antes = ''; try { antes = readFileSync(saida, 'utf8'); } catch {}
writeFileSync(saida, codigo);
console.log('Motor do ranking empacotado: ' + Math.round(codigo.length / 1024) + ' KB · ' + createHash('sha256').update(codigo).digest('hex').slice(0, 12) + (antes && antes !== codigo ? ' (mudou: publique a Edge Function rp-ranking)' : ''));
