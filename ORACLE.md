# Giga Tech na Oracle Cloud (Always Free) + Coolify

Guia passo a passo para hospedar a Giga Tech (loja de tecnologia, frete por
CEP) numa VM gratuita da Oracle, sem desligar a Vercel até tudo estar
validado. Nada aqui foi executado ainda: é só o roteiro. **Não crie conta,
VM ou deploy sem revisar cada tela** — a Oracle pede cartão para validar a
conta (Always Free não cobra, mas recurso fora do limite gratuito pode
cobrar; confira o selo "Always Free eligible" em cada recurso).

Arquivos já preparados neste projeto:

| Arquivo | Para quê |
|---|---|
| `Dockerfile` | Imagem multi-stage (Next standalone), roda em ARM64 e x86_64 |
| `.dockerignore` | Impede segredos/lixo local de entrar no build |
| `docker-compose.yml` | Exemplo p/ rodar sem Coolify + serviço de migrations |
| `.env.oracle.example` | Nomes das variáveis, sem valores |
| `src/app/api/health/route.ts` | Healthcheck leve (`GET /api/health` → `{"status":"ok"}`) |
| `next.config.ts` | `output: 'standalone'` só quando `NEXT_OUTPUT_STANDALONE=1` (Docker). Na Vercel, nada muda |

O banco continua sendo o **Neon** (não precisa migrar dados): a VM roda só
o app. Pagamento real continua desligado até você configurar as
credenciais — o checkout bloqueia de propósito sem elas.

---

## 1. Conta Oracle e região

1. Crie a conta em oracle.com/cloud/free (você mesmo, com seu e-mail).
2. **Região inicial (home region): São Paulo** (`sa-saopaulo-1`). Ela não
   pode ser trocada depois, e é onde o Always Free vale. Vinhedo
   (`sa-vinhedo-1`) é alternativa próxima se São Paulo estiver sem
   capacidade — mas decida na criação da conta.
3. Logo após entrar: **Billing → Budgets** e crie um alerta de orçamento
   (ex.: R$ 1) para ser avisado se algo sair do gratuito.

## 2. VM A1 (ARM) Always Free

1. Compute → Instances → Create instance.
2. Imagem: **Ubuntu 24.04** (a versão ARM64/aarch64).
3. Shape: **VM.Standard.A1.Flex** com **2 OCPU e 12 GB de RAM**
   (dentro do Always Free; confira o limite vigente no console, ele pode
   mudar). Disco de boot: 50 GB (dentro dos 200 GB gratuitos de block
   volume).
4. Chave SSH: gere um par no seu PC (`ssh-keygen -t ed25519`) e cole só a
   chave **pública**. Guarde a privada fora do git/chat.
5. Rede: use a VCN padrão criada pelo assistente e **reserve o IP público**
   (Networking → Reserved public IPs) para o IP não mudar ao reiniciar.
6. Se der "Out of host capacity": é falta temporária de máquina ARM na
   região. Tente outro Availability Domain/horário. Não aceite shape pago
   sem perceber.

## 3. Portas (duas camadas!)

Na Oracle a porta precisa abrir em **dois lugares**: a Security List/NSG da
VCN **e** o firewall do Ubuntu. Abrir só um deles é o erro mais comum.

Na Security List da subnet (Ingress, origem `0.0.0.0/0`):

| Porta | Uso | Observação |
|---|---|---|
| 22 | SSH | Se puder, restrinja à origem do seu IP |
| 80 | HTTP (proxy do Coolify + certificado) | Pública |
| 443 | HTTPS da loja | Pública |
| 8000 | Painel do Coolify | **Temporária**: depois restrinja ao seu IP ou feche e acesse por domínio/SSH tunnel |

Não abra a 3000: o app só escuta dentro do Docker/localhost e quem expõe é
o proxy do Coolify.

No Ubuntu, depois do primeiro SSH:

```bash
sudo apt update && sudo apt upgrade -y
sudo ufw allow 22/tcp && sudo ufw allow 80/tcp && sudo ufw allow 443/tcp
sudo ufw allow 8000/tcp   # remover/restringir depois (ver seção 8)
sudo ufw enable
```

(A imagem Ubuntu da Oracle também traz regras de iptables próprias; se algo
não responder mesmo com ufw liberado, confira `sudo iptables -L` antes de
abrir mais portas.)

## 4. Instalar o Coolify

```bash
ssh ubuntu@SEU_IP_RESERVADO
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | sudo bash
```

Ao terminar, abra `http://SEU_IP:8000`, crie o usuário administrador
(senha forte, guarde num gerenciador) e conclua o assistente
(localhost como servidor). O Coolify instala Docker + Traefik (proxy com
HTTPS automático via Let's Encrypt).

## 5. Criar o app da Giga Tech no Coolify

1. Projects → New Project → New Resource → **Application** → conecte o
   repositório Git da Giga Tech (GitHub App do Coolify ou chave de deploy
   somente leitura).
2. Build Pack: **Dockerfile** (usa o `Dockerfile` da raiz). Porta exposta:
   **3000**. Healthcheck: caminho `/api/health`, porta 3000.
3. Variáveis de ambiente (Environment Variables): cadastre as de
   `.env.oracle.example`, uma a uma, com os valores reais **só na tela do
   Coolify**:
   - `DATABASE_URL` — Neon **com pooler** para o app (mantenha
     `?sslmode=require`);
   - `AUTH_SECRET`, `ADMIN_TOKEN` — os mesmos da Vercel (trocar invalida
     sessões/ token do admin);
   - `NEXT_PUBLIC_APP_URL` — URL final com `https://`, sem barra no fim.
     Marque também como **variável de build** (é embutida no bundle);
   - Mercado Pago/Inter — só quando for ligar pagamento;
   - `ORDER_PENDING_TTL_MINUTES` — opcional (padrão 120).
4. Deploy. O build acontece na própria VM ARM, então a imagem já sai na
   arquitetura certa e o Prisma gera o engine nativo ARM64. Não reaproveite
   imagem buildada em PC x86 na VM ARM (nem o contrário): sempre builde na
   arquitetura de destino, ou use `docker buildx --platform` por plataforma.

> Sem Coolify (teste manual): `cp .env.oracle.example .env.oracle`,
> preencha, e use o `docker-compose.yml` da raiz. O app fica em
> `127.0.0.1:3000` — exponha só atrás de um proxy HTTPS.

## 6. Migrations (separadas, com backup antes)

Migration **nunca** roda no start do app (evita corrida e surpresa). A
sequência segura a cada deploy que trouxer migration nova:

1. **Backup no Neon**: crie uma branch do banco (ou confirme o
   point-in-time restore do seu plano) antes de migrar.
2. Rode o alvo `migrator` da imagem, que executa só
   `prisma migrate deploy` (aplica migrations versionadas; nunca
   `migrate dev`/`db push` em produção):
   - via compose: `docker compose --profile migrate run --rm migrate`
   - via Coolify: comando avulso/exec no servidor com a imagem
     `giga-tech-migrator` (build target `migrator`).
3. Para migrar, use a `DATABASE_URL` **direta** do Neon (host sem
   `-pooler`): o PgBouncer do pooler pode travar o `migrate deploy`. O app
   continua com a URL com pooler.
4. Só então faça o deploy da versão nova do app. Migrations devem ser
   compatíveis com a versão anterior do código (adicionar coluna é ok;
   apagar/renomear exige dois deploys), porque o rollback é voltar o app,
   não "desmigrar" o banco.

## 7. Domínio e HTTPS

1. No DNS do domínio: registro **A** do subdomínio da loja (ex.:
   `loja.seudominio.com.br`) → IP público reservado da VM. Antes da troca
   definitiva, baixe o TTL para 300s (5 min) para o rollback ser rápido.
2. No Coolify, no app: Domains → `https://loja.seudominio.com.br`. O
   Traefik pede o certificado Let's Encrypt sozinho (precisa das portas
   80/443 abertas e do DNS já propagado).
3. Atualize `NEXT_PUBLIC_APP_URL` para esse domínio e faça redeploy
   (variável de build).
4. Teste: página inicial, produto com cálculo de frete por CEP, login,
   `/admin` (oculto), checkout bloqueando sem pagamento, e
   `https://loja.seudominio.com.br/api/health`.
5. Quando ligar pagamento, atualize as URLs de webhook no Mercado
   Pago/Inter para o domínio novo.

## 8. Segurança e atualizações

- **Painel do Coolify**: depois de configurar um domínio para ele (ou
  acessar via SSH tunnel `ssh -L 8000:localhost:8000 ubuntu@IP`), feche a
  8000 na Security List e no ufw, ou restrinja ao seu IP.
- SSH só com chave: em `/etc/ssh/sshd_config`, `PasswordAuthentication no`
  e `PermitRootLogin no`; reinicie o SSH e teste numa segunda sessão
  antes de fechar a primeira.
- Atualizações automáticas de segurança do Ubuntu:
  `sudo apt install unattended-upgrades` e ative; uma vez por mês rode
  `sudo apt update && sudo apt upgrade` e reinicie se pedir.
- Atualize o Coolify pela própria interface (Settings → Update) com
  backup antes (seção 9). Rebuild do app de tempos em tempos pega a base
  `node:22-bookworm-slim` corrigida.
- Segredos só no Coolify/`.env.oracle` local (fora do git). Certificados
  do Inter (`.pem`/`.key`) ficam em pasta do servidor montada no
  container, nunca na imagem nem no repositório.

## 9. Backup

- **Banco (Neon)**: é onde estão produtos/pedidos. Mantenha branch de
  backup antes de migration e, se o plano permitir, PITR ligado. Backup
  extra manual, de um computador confiável com a URL direta:
  `pg_dump "$DATABASE_URL" -Fc -f giga-$(date +%F).dump` (guarde fora da
  VM; a URL contém senha — não cole em chat nem deixe em histórico).
- **Servidor/Coolify**: Coolify → Settings → Backup (configuração e
  variáveis) para um S3 compatível ou baixe e guarde cifrado. Na Oracle,
  agende backup do boot volume da VM (Block Storage → Boot Volume
  Backups) dentro do limite gratuito.
- Guarde também, fora da VM: chave SSH privada, senha do Coolify e a lista
  de variáveis (valores) num gerenciador de senhas.

## 10. Monitoramento

- Healthcheck do Coolify em `/api/health` (reinicia se o processo travar).
  Ele não consulta o banco de propósito: Neon instável não deve derrubar
  o container em loop. Para enxergar banco/pagamento, monitore também
  `/api/checkout/availability` num serviço externo de uptime (ex.: Uptime
  Kuma na própria VM ou um monitor gratuito externo) com alerta no seu
  e-mail/Telegram.
- Logs: Coolify → app → Logs (o compose de exemplo já limita rotação
  10 MB × 3). Olhe após cada deploy.
- Disco/memória: `df -h` e `docker system df` de vez em quando; imagens
  antigas de build enchem o disco (`docker image prune` com calma, nunca
  `prune -a --volumes` sem saber o que sai).
- Alerta de orçamento da Oracle (seção 1) continua valendo.

## 11. Rollback para a Vercel

A Vercel continua no ar durante toda a migração — ela é o rollback:

1. Não apague o projeto Vercel nem troque as variáveis dele.
2. Se a Oracle der problema: aponte o DNS de volta para a Vercel (com TTL
   de 300s, volta em minutos). Como o banco é o mesmo Neon, produtos e
   pedidos não precisam migrar de volta.
3. Ressalva: se uma migration incompatível já tiver rodado, restaure a
   branch de backup do Neon antes de voltar o tráfego (por isso a seção 6
   pede migration compatível + backup).
4. Só considere desligar a Vercel depois de dias de Oracle estável — e
   mesmo assim, manter o projeto parado não custa nada e serve de plano B.
