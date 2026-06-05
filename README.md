# Aerocode 

Backend da aplicação web de gestão da produção de aeronaves.

**Stack:** Node.js · TypeScript · Express · Prisma ORM · MySQL

---

## Pré-requisitos

- Node.js 18 ou superior
- MySQL 8.0 ou superior (rodando localmente ou em servidor)
- npm

---

## Instalação e configuração

### 1. Instalar dependências

```bash
cd app/backend
npm install
```

### 2. Configurar variáveis de ambiente

Copie o arquivo de exemplo e edite com suas credenciais:

```bash
copy .env.example .env
```

Edite o arquivo `.env`:

```env
DATABASE_URL="mysql://root:senha@localhost:3306/aerocode"
JWT_SECRET="sua-chave"
PORT=3001
FRONTEND_URL="http://localhost:5173"
```

### 3. Criar o banco de dados no MySQL

Execute no MySQL Workbench:

```sql
CREATE DATABASE aerocode CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Rodar as migrations

```bash
npm run db:migrate
```

Quando solicitado, dê um nome para a migration, por exemplo: `initial`

### 5. Popular o banco com dados iniciais

```bash
npm run db:seed
```

---

## Executando o servidor

### Modo desenvolvimento:

```bash
npm run dev
```

### Modo produção:

```bash
npm run build
npm start
```

O servidor estará disponível em `http://localhost:3001`

---

## Configurar o Frontend

No diretório do frontend instale as dependências:

```bash
cd app/frontend
npm install
```

No diretório do frontend (`app/frontend`), crie um arquivo `.env`:

```env
VITE_API_URL=http://localhost:3001/api
```

Execute com ```npm run dev``` para rodar o frontend em modo desenvolvimento.

---

## Métricas de Qualidade

O sistema coleta automaticamente três métricas em cada requisição:

- **Latência** — estimativa do atraso de rede (ida + volta) / 2
- **Tempo de processamento** — tempo gasto dentro do servidor
- **Tempo de resposta** — tempo total percebido pelo usuário

Acesse `GET /api/metrics` para obter os dados agregados por número de usuários simultâneos (1, 5 e 10), prontos para gerar os gráficos do relatório de qualidade.

---

## Usuários de demonstração

| Login | Senha | Nível |
|-------|-------|-------|
| admin | 1234 | Administrador |
| joao | 1234 | Engenheiro |
| maria | 1234 | Operador |
| carlos | 1234 | Engenheiro |

---

## Compatibilidade

- Windows 10 ou superior
- Linux Ubuntu 24.04.03 ou superior
- Distribuições Linux derivadas do Ubuntu
