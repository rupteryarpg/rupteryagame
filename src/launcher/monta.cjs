// Monta o instalador de Windows no Linux: node monta.cjs <electron-vX-win32-x64.zip já conferido com o SHASUMS256.txt oficial> <pasta de saída>
// Precisa de makensis (apt install nsis), unzip e de `npm install` nesta pasta.
'use strict'
const fs=require('fs'),path=require('path'),{execFileSync:roda}=require('child_process'),[,,zip,saida]=process.argv,V=require('./package.json').version
;(async()=>{
 const {NtExecutable,NtExecutableResource,Resource,Data}=await import('resedit'),{flipFuses,FuseVersion,FuseV1Options}=await import('@electron/fuses')
 const P=path.resolve(saida,'Rupterya');fs.rmSync(P,{recursive:true,force:true});fs.mkdirSync(P,{recursive:true});roda('unzip',['-q',path.resolve(zip),'-d',P])
 for(const f of fs.readdirSync(P+'/locales'))if(!/^(pt-BR|en-US|es|ru|zh-CN)\.pak/.test(f))fs.rmSync(P+'/locales/'+f)
 fs.rmSync(P+'/resources/default_app.asar',{force:true});const A=P+'/resources/app';fs.mkdirSync(A)
 for(const f of ['package.json','principal.js','sem-conexao.html','icone.ico','icone.png'])fs.copyFileSync(path.join(__dirname,f),A+'/'+f)
 // Nome, versão e ícone do programa.
 const X=P+'/Rupterya.exe';fs.renameSync(P+'/electron.exe',X);const exe=NtExecutable.from(fs.readFileSync(X)),res=NtExecutableResource.from(exe)
 const ico=Data.IconFile.from(fs.readFileSync(path.join(__dirname,'icone.ico')));for(const g of Resource.IconGroupEntry.fromEntries(res.entries))Resource.IconGroupEntry.replaceIconsForResource(res.entries,g.id,g.lang,ico.icons.map(i=>i.data))
 const vi=Resource.VersionInfo.fromEntries(res.entries)[0],n=V.split('.').map(Number),L=vi.getAllLanguagesForStringValues()[0]
 vi.setFileVersion(...n,0);vi.setProductVersion(...n,0);vi.setStringValues(L,{ProductName:'Rupterya',FileDescription:'Rupterya',CompanyName:'Rupterya',InternalName:'Rupterya',OriginalFilename:'Rupterya.exe',LegalCopyright:'Rupterya',FileVersion:V,ProductVersion:V});vi.outputToResourceEntries(res.entries)
 res.outputResource(exe);fs.writeFileSync(X,Buffer.from(exe.generate()))
 // Portas que o jogo não usa ficam fechadas: o programa não roda como Node nem aceita depuração pela linha de comando.
 await flipFuses(X,{version:FuseVersion.V1,[FuseV1Options.RunAsNode]:false,[FuseV1Options.EnableNodeOptionsEnvironmentVariable]:false,[FuseV1Options.EnableNodeCliInspectArguments]:false})
 const S=path.resolve(saida,'Rupterya-Instalador.exe');roda('makensis',['-V2','-INPUTCHARSET','UTF8','-DVERSAO='+V,'-DPASTA='+P,'-DSAIDA='+S,'instalador.nsi'],{cwd:__dirname,stdio:'inherit'});console.log(S,(fs.statSync(S).size/1e6).toFixed(1)+' MB')
})().catch(e=>{console.error(e);process.exit(1)})
