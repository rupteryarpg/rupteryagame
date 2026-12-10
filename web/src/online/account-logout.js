export async function salvarESair({persistir,sincronizar,sair}){
 await persistir();
 if(!await sincronizar())return false;
 await sair();
 return true;
}
