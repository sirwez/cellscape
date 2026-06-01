# Cellscape — refatoração do HemoAtlas

Cellscape é uma plataforma educacional de imagens, análises e casos clínicos/laboratoriais com acesso por assinatura.

## Arquitetura

- Frontend: GitHub Pages, HTML/CSS/JavaScript puro, Tailwind CDN.
- Backend as a Service: Supabase Auth, Database, Storage, RLS.
- Pagamentos: Asaas via Supabase Edge Functions.
- Segurança: RLS no banco + secrets nas Edge Functions.

## Arquivos principais

### Páginas públicas

- `index.html`
- `catalogo.html`
- `imagem.html`
- `casos.html`
- `caso.html`
- `assinatura.html`
- `login.html`
- `perfil.html`
- `favoritos.html`
- `privacidade.html`
- `termos.html`

### Páginas administrativas

- `admin.html`
- `admin-imagens.html`
- `admin-casos.html`
- `admin-usuarios.html`
- `admin-assinaturas.html`
- `admin-pagamentos.html`

### Removidos do modelo antigo

- LGPD como módulo administrativo.
- Upload público por usuários.
- Curadoria de submissão de usuário.
- Reports de remoção.
- `privacy_hold`.
- `lgpd_requests`.
- `privacy_audit_logs`.

## Configuração do Supabase

### 1. Criar projeto

Crie um projeto no Supabase e copie:

- Project URL
- Anon/Public Key

Edite:

```js
// js/supabase.js
SUPABASE_URL: 'https://SEU_PROJECT_REF.supabase.co',
SUPABASE_ANON_KEY: 'SUA_ANON_PUBLIC_KEY'
```

### 2. Rodar SQL

No SQL Editor do Supabase, rode nesta ordem:

```sql
-- sql/00_reset_old_hemoatlas.sql
-- sql/01_cellscape_schema.sql
-- sql/02_cellscape_rls.sql
-- sql/03_cellscape_seed_plans.sql
-- sql/04_cellscape_storage.sql
```

Ou rode o arquivo único:

```sql
-- sql/cellscape_full_setup.sql
```

### 3. Criar primeiro admin

Depois de criar seu usuário no Auth:

```sql
update public.profiles
set role = 'admin'
where email = 'SEU_EMAIL@EXEMPLO.COM';
```

## Supabase Auth

Em `Authentication > Providers > Email`:

- Enable Email provider: ON
- Confirm email: opcional. Para teste, pode deixar OFF.

Em `Authentication > URL Configuration`, adicione:

```txt
http://127.0.0.1:5500/**
http://localhost:5500/**
https://SEU_USUARIO.github.io/**
```

## Supabase CLI

### Instalar

Veja a documentação oficial do Supabase CLI conforme seu sistema operacional.

### Login e link

```bash
supabase login
supabase link --project-ref SEU_PROJECT_REF
```

### Criar functions

Já estão incluídas no projeto, mas estes seriam os comandos:

```bash
supabase functions new create-asaas-checkout
supabase functions new asaas-webhook
supabase functions new get-subscription-status
```

### Secrets

Nunca coloque essas chaves no frontend.

```bash
supabase secrets set ASAAS_API_KEY="SUA_CHAVE_ASAAS"
supabase secrets set ASAAS_WEBHOOK_TOKEN="UM_TOKEN_FORTE"
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="SUA_SERVICE_ROLE_KEY"
supabase secrets set APP_URL="https://SEU_USUARIO.github.io/SEU_REPOSITORIO"
supabase secrets set ASAAS_BASE_URL="https://api.asaas.com/v3"
```

Para sandbox/homologação do Asaas, ajuste `ASAAS_BASE_URL` conforme o ambiente indicado pela conta/documentação do Asaas.

### Deploy

```bash
supabase functions deploy create-asaas-checkout
supabase functions deploy asaas-webhook
supabase functions deploy get-subscription-status
```

## Configuração do Asaas

### 1. Obter API Key

No painel Asaas:

```txt
Integrações > API Key > Gerar nova chave
```

Guarde essa chave apenas no Supabase Secrets.

### 2. Configurar webhook

Crie um webhook no painel Asaas apontando para:

```txt
https://SEU_PROJECT_REF.supabase.co/functions/v1/asaas-webhook
```

Configure um token de autenticação forte. Esse token precisa ser igual ao valor configurado em:

```bash
supabase secrets set ASAAS_WEBHOOK_TOKEN="..."
```

Eventos recomendados para acompanhar assinatura/cobranças:

- `PAYMENT_CREATED`
- `PAYMENT_CONFIRMED`
- `PAYMENT_RECEIVED`
- `PAYMENT_OVERDUE`
- `PAYMENT_REFUNDED`
- `PAYMENT_DELETED`
- eventos de assinatura/cancelamento disponíveis na sua conta

## Observação sobre Checkout Asaas

A function `create-asaas-checkout` cria uma assinatura recorrente via API. Dependendo da configuração/endpoint habilitado na sua conta Asaas, a resposta pode não retornar uma URL de checkout pronta. Nesse caso, adapte o trecho indicado no código para o endpoint de Checkout Recorrente disponível na sua conta ou use o link/URL de pagamento retornado pela cobrança gerada.

## Deploy GitHub Pages

```bash
git init
git add .
git commit -m "Cellscape initial version"
git branch -M main
git remote add origin URL_DO_REPOSITORIO
git push -u origin main
```

No GitHub:

```txt
Settings > Pages > Deploy from branch > main / root
```

## Testes obrigatórios

### Acesso público

- Visitante abre `index.html`.
- Visitante abre catálogo.
- Visitante vê conteúdo `free`.
- Visitante vê teaser de conteúdo premium.
- Visitante não carrega imagem real premium.

### Assinatura

- Usuário cria conta.
- Usuário abre `assinatura.html`.
- Usuário escolhe plano/ciclo.
- Frontend chama `create-asaas-checkout`.
- Asaas cria assinatura/cobrança.
- Webhook ativa `subscription_status = active`.

### Controle por nível

- Free acessa apenas `free`.
- Student acessa `free` + `student`.
- Professional acessa `free` + `student` + `professional`.
- Institutional acessa tudo.
- Admin/staff acessa tudo.

### Admin

- Usuário comum não acessa admin.
- Admin cria imagem.
- Admin publica imagem.
- Admin define `access_level`.
- Admin cria caso.
- Admin vincula imagem ao caso.
- Admin edita usuário/assinatura.
- Admin vê eventos de pagamento.

## Segurança

- `ASAAS_API_KEY` nunca no frontend.
- `ASAAS_WEBHOOK_TOKEN` nunca no frontend.
- `SUPABASE_SERVICE_ROLE_KEY` nunca no frontend.
- Secrets apenas em Edge Functions.
- RLS bloqueia conteúdo premium.
- Storage é privado.
- Imagens reais são acessadas via signed URL apenas quando RLS permite leitura.
- Usuário comum não cria, edita ou exclui conteúdo.
- Usuário comum não altera role.
- Usuário comum não altera assinatura.

## Limites do MVP

- O frontend continua estático.
- A integração Asaas precisa ser testada com sua conta/sandbox.
- Alguns endpoints/retornos do Asaas podem variar conforme produto contratado/habilitado.
- Para produção, revise juridicamente Termos/Privacidade e valide todos os fluxos de cobrança.

## Correções aplicadas nesta versão

Esta versão adiciona a identidade visual oficial da marca em `assets/logo/`, traduz status/eventos/planos para português, melhora os modais de criação/edição de imagens e casos, adiciona fallback para consultas de `subscriptions` e `payment_events` quando o schema cache ainda não reconhece relações com `profiles`, e inclui o footer com crédito para Walpurgis Studio.

### SQL pós-atualização

Execute no SQL Editor do Supabase:

```sql
-- arquivo: sql/05_cellscape_correcoes_ui_assinaturas.sql
```

Esse script garante slugs em `images`/`cases`, adiciona foreign keys para `subscriptions.user_id` e `payment_events.user_id`, corrige eventos antigos com status `inactive` e recarrega o schema cache do PostgREST.

### Deploy da Edge Function

Depois de atualizar `supabase/functions/asaas-webhook/index.ts`, rode:

```bash
supabase functions deploy asaas-webhook --no-verify-jwt --project-ref ngnfnvahjjzrmwqnpvgv
```

### Checklist rápido

1. Abrir o site e conferir header com a logo oficial.
2. Conferir favicon no navegador.
3. Abrir Perfil e verificar plano/status em português.
4. Abrir Admin > Assinaturas e confirmar que não aparece erro de relacionamento com `profiles`.
5. Abrir Admin > Pagamentos e confirmar eventos traduzidos.
6. Criar imagem e caso com slug automático.
7. Validar que selects substituíram campos abertos em material, sexo, faixa etária, nível de acesso, status e metadados técnicos.
8. Confirmar o crédito no footer: Projeto por Walpurgis Studio.
