# API da Biblioteca

API RESTful para gerenciamento de biblioteca com sistema de empréstimos de livros, desenvolvida em TypeScript com Express.js e Prisma.

## 🚀 Funcionalidades

- **Gerenciamento de Usuários**: CRUD completo para usuários
- **Gerenciamento de Livros**: CRUD completo para livros com busca por título/autor
- **Sistema de Empréstimos**: Empréstimo e devolução de livros com controle de disponibilidade
- **Validações**: Verificações de integridade e regras de negócio
- **TypeScript**: Tipagem estática para maior confiabilidade

## 📋 Pré-requisitos

- Node.js (versão 16 ou superior)
- MySQL (ou outro banco compatível com Prisma)
- npm ou yarn

## 🔧 Instalação

1. Clone o repositório e entre na pasta:
```bash
cd biblioteca-api
```

2. Instale as dependências:
```bash
npm install
```

3. Configure o banco de dados:
   - Copie o arquivo `.env.example` para `.env`
   - Configure a `DATABASE_URL` com suas credenciais do banco

4. Execute as migrações do Prisma:
```bash
npm run prisma:migrate
```

5. Gere o cliente Prisma:
```bash
npm run prisma:generate
```

## 🚀 Como usar

### Desenvolvimento
```bash
npm run dev
```

### Produção
```bash
npm run build
npm start
```

### Prisma Studio (visualizar dados)
```bash
npm run prisma:studio
```

## 📡 Endpoints da API

### Usuários
- `GET /api/usuarios` - Listar todos os usuários
- `GET /api/usuarios/:id` - Buscar usuário por ID
- `POST /api/usuarios` - Criar novo usuário
- `PUT /api/usuarios/:id` - Atualizar usuário
- `DELETE /api/usuarios/:id` - Deletar usuário

### Livros
- `GET /api/livros` - Listar todos os livros
- `GET /api/livros/:id` - Buscar livro por ID
- `GET /api/livros/buscar/:termo` - Buscar livros por título/autor
- `POST /api/livros` - Criar novo livro
- `PUT /api/livros/:id` - Atualizar livro
- `DELETE /api/livros/:id` - Deletar livro

### Empréstimos
- `GET /api/emprestimos` - Listar todos os empréstimos
- `GET /api/emprestimos/:id` - Buscar empréstimo por ID
- `GET /api/emprestimos/usuario/:usuarioId` - Empréstimos por usuário
- `GET /api/emprestimos/livro/:livroId` - Empréstimos por livro
- `POST /api/emprestimos` - Criar novo empréstimo
- `PUT /api/emprestimos/:id/devolver` - Devolver livro
- `DELETE /api/emprestimos/:id` - Deletar empréstimo

## 📄 Exemplos de uso

### Criar usuário
```bash
POST /api/usuarios
Content-Type: application/json

{
  "nome": "João Silva",
  "email": "joao@email.com"
}
```

### Criar livro
```bash
POST /api/livros
Content-Type: application/json

{
  "titulo": "1984",
  "autor": "George Orwell",
  "ano": 1949
}
```

### Fazer empréstimo
```bash
POST /api/emprestimos
Content-Type: application/json

{
  "usuarioId": 1,
  "livroId": 1
}
```

### Devolver livro
```bash
PUT /api/emprestimos/1/devolver
```

## 🏗️ Estrutura do Projeto

```
biblioteca-api/
├── prisma/
│   └── schema.prisma      # Schema do banco de dados
├── routes/
│   ├── usuarios.ts        # Rotas de usuários
│   ├── livros.ts          # Rotas de livros
│   └── emprestimos.ts     # Rotas de empréstimos
├── index.ts               # Arquivo principal da aplicação
├── package.json
├── tsconfig.json
└── .env.example           # Exemplo de configuração
```

## 🛠️ Tecnologias

- **TypeScript** - Linguagem de programação
- **Express.js** - Framework web
- **Prisma** - ORM para banco de dados
- **MySQL** - Banco de dados
- **Node.js** - Runtime JavaScript

## 📝 Regras de negócio

- Um livro só pode ser emprestado se estiver disponível
- Um usuário não pode ter o mesmo livro emprestado simultaneamente
- Não é possível deletar usuários ou livros com empréstimos ativos
- Empréstimos só podem ser deletados se o livro foi devolvido