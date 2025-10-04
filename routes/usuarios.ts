import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const router = express.Router();
const prisma = new PrismaClient();

const usuarioSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido')
});

// GET /api/usuarios - Listar todos os usuários com paginação e filtros
router.get('/', async (req: Request, res: Response) => {
  try {
    const { nome, email, page = '1', limit = '10' } = req.query;
    const where: any = {};
    if (nome) where.nome = { contains: String(nome) };
    if (email) where.email = { contains: String(email) };
    const pageNumber = parseInt(page as string) > 0 ? parseInt(page as string) : 1;
    const limitNumber = parseInt(limit as string) > 0 ? parseInt(limit as string) : 10;
    const [usuarios, total] = await Promise.all([
      prisma.usuario.findMany({
        where,
        skip: (pageNumber - 1) * limitNumber,
        take: limitNumber,
        include: {
          emprestimos: {
            include: { livro: true }
          }
        }
      }),
      prisma.usuario.count({ where })
    ]);
    res.json({
      data: usuarios,
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber)
    });
  } catch (error) {
    console.error('Erro ao buscar usuários:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// GET /api/usuarios/:id - Buscar usuário por ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const usuario = await prisma.usuario.findUnique({
      where: { id: parseInt(id) },
      include: {
        emprestimos: {
          include: {
            livro: true
          }
        }
      }
    });

    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }

    res.json(usuario);
  } catch (error) {
    console.error('Erro ao buscar usuário:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// POST /api/usuarios - Criar novo usuário
router.post('/', async (req: Request, res: Response) => {
  try {
    const parseResult = usuarioSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ erro: parseResult.error.issues.map((e: any) => e.message).join(', ') });
    }
    const { nome, email } = parseResult.data;
    const usuario = await prisma.usuario.create({
      data: { nome, email }
    });
    res.status(201).json(usuario);
  } catch (error: any) {
    console.error('Erro ao criar usuário:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ erro: 'Email já está em uso' });
    }
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// PUT /api/usuarios/:id - Atualizar usuário
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const parseResult = usuarioSchema.partial().safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ erro: parseResult.error.issues.map((e: any) => e.message).join(', ') });
    }
    const { id } = req.params;
    const { nome, email } = parseResult.data;
    const usuario = await prisma.usuario.update({
      where: { id: parseInt(id) },
      data: {
        ...(nome && { nome }),
        ...(email && { email })
      }
    });
    res.json(usuario);
  } catch (error: any) {
    console.error('Erro ao atualizar usuário:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }
    if (error.code === 'P2002') {
      return res.status(400).json({ erro: 'Email já está em uso' });
    }
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// DELETE /api/usuarios/:id - Deletar usuário
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Verificar se o usuário tem empréstimos ativos
    const emprestimosAtivos = await prisma.emprestimo.findMany({
      where: {
        usuarioId: parseInt(id),
        devolvido: false
      }
    });

    if (emprestimosAtivos.length > 0) {
      return res.status(400).json({ 
        erro: 'Não é possível deletar usuário com empréstimos ativos' 
      });
    }

    await prisma.usuario.delete({
      where: { id: parseInt(id) }
    });

    res.status(204).send();
  } catch (error: any) {
    console.error('Erro ao deletar usuário:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }
    
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

export default router;