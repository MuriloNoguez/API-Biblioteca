import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const router = express.Router();
const prisma = new PrismaClient();

const livroSchema = z.object({
  titulo: z.string().min(2, 'Título deve ter pelo menos 2 caracteres'),
  autor: z.string().min(2, 'Autor deve ter pelo menos 2 caracteres'),
  ano: z.number().int().gte(1000, 'Ano inválido').lte(new Date().getFullYear(), 'Ano inválido'),
  disponivel: z.boolean().optional()
});

// GET /api/livros - Listar todos os livros com paginação e filtros
router.get('/', async (req: Request, res: Response) => {
  try {
    const { disponivel, titulo, autor, ano, page = '1', limit = '10' } = req.query;
    const where: any = {};
    if (disponivel !== undefined) where.disponivel = disponivel === 'true';
    if (titulo) where.titulo = { contains: String(titulo) };
    if (autor) where.autor = { contains: String(autor) };
    if (ano) where.ano = Number(ano);
    const pageNumber = parseInt(page as string) > 0 ? parseInt(page as string) : 1;
    const limitNumber = parseInt(limit as string) > 0 ? parseInt(limit as string) : 10;
    const [livros, total] = await Promise.all([
      prisma.livro.findMany({
        where,
        skip: (pageNumber - 1) * limitNumber,
        take: limitNumber,
        include: {
          emprestimos: {
            where: { devolvido: false },
            include: { usuario: true }
          }
        }
      }),
      prisma.livro.count({ where })
    ]);
    res.json({
      data: livros,
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber)
    });
  } catch (error) {
    console.error('Erro ao buscar livros:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// GET /api/livros/:id - Buscar livro por ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const livro = await prisma.livro.findUnique({
      where: { id: parseInt(id) },
      include: {
        emprestimos: {
          include: {
            usuario: true
          }
        }
      }
    });

    if (!livro) {
      return res.status(404).json({ erro: 'Livro não encontrado' });
    }

    res.json(livro);
  } catch (error) {
    console.error('Erro ao buscar livro:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// POST /api/livros - Criar novo livro
router.post('/', async (req: Request, res: Response) => {
  try {
    const parseResult = livroSchema.safeParse({
      ...req.body,
      ano: Number(req.body.ano)
    });
    if (!parseResult.success) {
      return res.status(400).json({ erro: parseResult.error.issues.map((e: any) => e.message).join(', ') });
    }
    const { titulo, autor, ano } = parseResult.data;
    const livro = await prisma.livro.create({
      data: { titulo, autor, ano, disponivel: true }
    });
    res.status(201).json(livro);
  } catch (error) {
    console.error('Erro ao criar livro:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// PUT /api/livros/:id - Atualizar livro
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const parseResult = livroSchema.partial().safeParse({
      ...req.body,
      ano: req.body.ano !== undefined ? Number(req.body.ano) : undefined
    });
    if (!parseResult.success) {
      return res.status(400).json({ erro: parseResult.error.issues.map((e: any) => e.message).join(', ') });
    }
    const { id } = req.params;
    const { titulo, autor, ano, disponivel } = parseResult.data;
    const livro = await prisma.livro.update({
      where: { id: parseInt(id) },
      data: {
        ...(titulo && { titulo }),
        ...(autor && { autor }),
        ...(ano && { ano }),
        ...(disponivel !== undefined && { disponivel })
      }
    });
    res.json(livro);
  } catch (error: any) {
    console.error('Erro ao atualizar livro:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ erro: 'Livro não encontrado' });
    }
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// DELETE /api/livros/:id - Deletar livro
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Verificar se o livro tem empréstimos ativos
    const emprestimosAtivos = await prisma.emprestimo.findMany({
      where: {
        livroId: parseInt(id),
        devolvido: false
      }
    });

    if (emprestimosAtivos.length > 0) {
      return res.status(400).json({ 
        erro: 'Não é possível deletar livro com empréstimos ativos' 
      });
    }

    await prisma.livro.delete({
      where: { id: parseInt(id) }
    });

    res.status(204).send();
  } catch (error: any) {
    console.error('Erro ao deletar livro:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({ erro: 'Livro não encontrado' });
    }
    
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// GET /api/livros/buscar/:termo - Buscar livros por título ou autor
router.get('/buscar/:termo', async (req: Request, res: Response) => {
  try {
    const { termo } = req.params;
    
    const livros = await prisma.livro.findMany({
      where: {
        OR: [
          { titulo: { contains: termo } },
          { autor: { contains: termo } }
        ]
      },
      include: {
        emprestimos: {
          where: { devolvido: false },
          include: {
            usuario: true
          }
        }
      }
    });

    res.json(livros);
  } catch (error) {
    console.error('Erro ao buscar livros:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

export default router;