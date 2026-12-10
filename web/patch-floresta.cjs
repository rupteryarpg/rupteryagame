'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto');
const raw=fs.readFileSync('lobby-diff.b64','utf8').trim();
const patches=JSON.parse(zlib.brotliDecompressSync(Buffer.from(raw,'base64')).toString('utf8'));
const hash=s=>crypto.createHash('sha1').update(s).digest('hex');
function apply(source,patch,label){
 const old=source.split('\n'),lines=patch.split('\n'),out=[];let cursor=0,i=0,hunks=0;
 while(i<lines.length){
  const line=lines[i++];if(!line.startsWith('@@ '))continue;
  const m=/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
  if(!m)throw Error('Invalid hunk in '+label);
  const at=Number(m[2]??1)===0?Number(m[1]):Number(m[1])-1;
  if(at<cursor||at>old.length)throw Error('Invalid patch position '+label);
  out.push(...old.slice(cursor,at));cursor=at;hunks++;
  while(i<lines.length&&!lines[i].startsWith('@@ ')){
   const row=lines[i++];if(!row||row[0]==='\\')continue;
   const value=row.slice(1);
   if(row[0]===' '||row[0]==='-'){
    if(old[cursor]!==value)throw Error('Patch conflict '+label+' line '+(cursor+1));
    if(row[0]===' ')out.push(value);cursor++;
   }else if(row[0]==='+')out.push(value);
   else throw Error('Unknown operation '+label);
  }
 }
 if(!hunks)throw Error('Empty patch '+label);
 out.push(...old.slice(cursor));return out.join('\n');
}
for(const [name,diff,baseChecksum,finalChecksum] of [
 ['src/lobby/lobby.js',patches.js,'8be8728461371f71d0ae8862444785b736e8db6d','efb00fd21b42f058f05d222babfea688b65d56c0'],
 ['src/lobby/lobby.css',patches.css,'afcbfbb19dd529f1a21d34b50e695f022e5eb67b','13b528e967cfc774e606efea9b3d676bb4fffcd2']
]){
 const original=fs.readFileSync(name,'utf8');
 if(hash(original)!==baseChecksum)throw Error('Source mismatch '+name);
 const updated=apply(original,diff,name);
 if(hash(updated)!==finalChecksum)throw Error('Checksum mismatch '+name);
 fs.writeFileSync(name,updated);
 console.log('[Rupterya Floresta] '+name+' OK');
}