// Projeto Supabase do jogo (rupteryagame, região São Paulo). As duas chaves são públicas: vão para o navegador de
// qualquer jogador e só dão o que as regras do projeto permitem. Na Vercel, as variáveis VITE_* substituem estes valores.
export const SUPABASE = {
  url: import.meta.env.VITE_SUPABASE_URL || 'https://kbyxdrogqqskjpmlxrgl.supabase.co',
  chave: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_VLhB4nn_-bN_CQxlWDsj3w_gbM5ic1n',
  // chave anon antiga (JWT): usada só se o Realtime recusar a chave publicável
  anon: import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtieXhkcm9ncXFza2pwbWx4cmdsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MDMzMjAsImV4cCI6MjExMjA3OTMyMH0.bVQQ6x3PKEUfvJ5BiDQn9faJkkfEDFq7REGhgzFS064',
};
