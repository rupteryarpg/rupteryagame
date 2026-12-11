// Junta servidor/motor.js e os módulos de regras do jogo num arquivo só para a Edge Function (supabase/functions/rp-jogo).
// Rode na cópia montada do build, depois de servidor/gerar-dados.mjs. O arquivo gerado é o que vai para o servidor.
import { rolldown } from 'rolldown';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const saida = new URL('../supabase/functions/rp-jogo/motor.js', import.meta.url);
const b = await rolldown({input:new URL('./motor.js', import.meta.url).pathname, logLevel:'warn'});
const {output} = await b.generate({format:'esm', minify:true});
const codigo = '// GERADO por servidor/empacotar.mjs: não edite à mão.\n' + output[0].code;
let antes = ''; try { antes = readFileSync(saida, 'utf8'); } catch {}
writeFileSync(saida, codigo);
console.log('Motor do servidor empacotado: ' + Math.round(codigo.length / 1024) + ' KB · ' + createHash('sha256').update(codigo).digest('hex').slice(0, 12) + (antes && antes !== codigo ? ' (mudou: publique a Edge Function rp-jogo de novo)' : ''));
