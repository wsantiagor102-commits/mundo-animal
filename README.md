# Mundo Animal

Sistema web responsivo para gestão da clínica veterinária.

## Configuração local

1. Instale Node.js (versão LTS).
2. Execute `npm install`.
3. Copie `.env.example` para `.env`.
4. Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os dados do projeto Supabase.
5. Execute `npm run dev`.

## Publicação na Vercel

Importe este repositório na Vercel e configure as variáveis de ambiente:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Não use a chave `service_role` no navegador.
