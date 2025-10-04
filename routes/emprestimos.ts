import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const router = express.Router();
const prisma = new PrismaClient();

const emprestimoSchema = z.object({
  usuarioId: z.string().regex(/^\d+$/, 'ID do usuário deve ser um número').or(z.number()),
  livroId: z.string().regex(/^\d+$/, 'ID do livro deve ser um número').or(z.number())
});

// GET /api/emprestimos - Listar todos os empréstimos com paginação e filtros
router.get('/', async (req: Request, res: Response) => {
  try {
    const { ativo, usuarioId, livroId, page = '1', limit = '10' } = req.query;
    const where: any = {};
    if (ativo !== undefined) where.devolvido = ativo === 'false';
    if (usuarioId) where.usuarioId = Number(usuarioId);
    if (livroId) where.livroId = Number(livroId);
    const pageNumber = parseInt(page as string) > 0 ? parseInt(page as string) : 1;
    const limitNumber = parseInt(limit as string) > 0 ? parseInt(limit as string) : 10;
    const [emprestimos, total] = await Promise.all([
      prisma.emprestimo.findMany({
        where,
        skip: (pageNumber - 1) * limitNumber,
        take: limitNumber,
        include: {
          usuario: true,
          livro: true
        },
        orderBy: { dataEmprestimo: 'desc' }
      }),
      prisma.emprestimo.count({ where })
    ]);
    res.json({
      data: emprestimos,
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber)
    });
  } catch (error) {
    console.error('Erro ao buscar empréstimos:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// GET /api/emprestimos/:id - Buscar empréstimo por ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const emprestimo = await prisma.emprestimo.findUnique({
      where: { id: parseInt(id) },
      include: {
        usuario: true,
        livro: true
      }
    });

    if (!emprestimo) {
      return res.status(404).json({ erro: 'Empréstimo não encontrado' });
    }

    res.json(emprestimo);
  } catch (error) {
    console.error('Erro ao buscar empréstimo:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// POST /api/emprestimos - Criar novo empréstimo
router.post('/', async (req: Request, res: Response) => {
  try {
    const parseResult = emprestimoSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ erro: parseResult.error.issues.map((e: any) => e.message).join(', ') });
    }
    const { usuarioId, livroId } = parseResult.data;
    const usuarioIdNum = typeof usuarioId === 'string' ? parseInt(usuarioId) : usuarioId;
    const livroIdNum = typeof livroId === 'string' ? parseInt(livroId) : livroId;

    if (!usuarioId || !livroId) {
      return res.status(400).json({ erro: 'ID do usuário e ID do livro são obrigatórios' });
    }

    // Verificar se o usuário existe
    const usuario = await prisma.usuario.findUnique({
      where: { id: usuarioIdNum }
    });

    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }

    // Verificar se o livro existe e está disponível
    const livro = await prisma.livro.findUnique({
      where: { id: livroIdNum }
    });

    if (!livro) {
      return res.status(404).json({ erro: 'Livro não encontrado' });
    }

    if (!livro.disponivel) {
      return res.status(400).json({ erro: 'Livro não está disponível para empréstimo' });
    }

    // Verificar se o usuário já tem esse livro emprestado
    const emprestimoExistente = await prisma.emprestimo.findFirst({
      where: {
        usuarioId: usuarioIdNum,
        livroId: livroIdNum,
        devolvido: false
      }
    });

    if (emprestimoExistente) {
      return res.status(400).json({ erro: 'Usuário já possui este livro emprestado' });
    }

    // Criar empréstimo e atualizar disponibilidade do livro
    const resultado = await prisma.$transaction(async (tx: any) => {
      const emprestimo = await tx.emprestimo.create({
        data: {
          usuarioId: usuarioIdNum,
          livroId: livroIdNum
        },
        include: {
          usuario: true,
          livro: true
        }
      });

      await tx.livro.update({
        where: { id: livroIdNum },
        data: { disponivel: false }
      });

      return emprestimo;
    });

    res.status(201).json(resultado);
  } catch (error) {
    console.error('Erro ao criar empréstimo:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// PUT /api/emprestimos/:id/devolver - Devolver livro
router.put('/:id/devolver', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const emprestimo = await prisma.emprestimo.findUnique({
      where: { id: parseInt(id) },
      include: {
        livro: true,
        usuario: true
      }
    });

    if (!emprestimo) {
      return res.status(404).json({ erro: 'Empréstimo não encontrado' });
    }

    if (emprestimo.devolvido) {
      return res.status(400).json({ erro: 'Livro já foi devolvido' });
    }

    // Marcar como devolvido e liberar o livro
    const resultado = await prisma.$transaction(async (tx: any) => {
      const emprestimoAtualizado = await tx.emprestimo.update({
        where: { id: parseInt(id) },
        data: { devolvido: true },
        include: {
          usuario: true,
          livro: true
        }
      });

      await tx.livro.update({
        where: { id: emprestimo.livroId },
        data: { disponivel: true }
      });

      return emprestimoAtualizado;
    });

    res.json(resultado);
  } catch (error: any) {
    console.error('Erro ao devolver livro:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({ erro: 'Empréstimo não encontrado' });
    }
    
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// GET /api/emprestimos/usuario/:usuarioId - Buscar empréstimos por usuário
router.get('/usuario/:usuarioId', async (req: Request, res: Response) => {
  try {
    const { usuarioId } = req.params;
    const { ativo } = req.query;
    
    const emprestimos = await prisma.emprestimo.findMany({
      where: {
        usuarioId: parseInt(usuarioId),
        ...(ativo !== undefined && { devolvido: ativo === 'false' })
      },
      include: {
        livro: true,
        usuario: true
      },
      orderBy: {
        dataEmprestimo: 'desc'
      }
    });

    res.json(emprestimos);
  } catch (error) {
    console.error('Erro ao buscar empréstimos do usuário:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// GET /api/emprestimos/livro/:livroId - Buscar empréstimos por livro
router.get('/livro/:livroId', async (req: Request, res: Response) => {
  try {
    const { livroId } = req.params;
    
    const emprestimos = await prisma.emprestimo.findMany({
      where: {
        livroId: parseInt(livroId)
      },
      include: {
        usuario: true,
        livro: true
      },
      orderBy: {
        dataEmprestimo: 'desc'
      }
    });

    res.json(emprestimos);
  } catch (error) {
    console.error('Erro ao buscar empréstimos do livro:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

// DELETE /api/emprestimos/:id - Deletar empréstimo (apenas se não devolvido)
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const emprestimo = await prisma.emprestimo.findUnique({
      where: { id: parseInt(id) }
    });

    if (!emprestimo) {
      return res.status(404).json({ erro: 'Empréstimo não encontrado' });
    }

    if (!emprestimo.devolvido) {
      return res.status(400).json({ 
        erro: 'Não é possível deletar empréstimo ativo. Primeiro devolva o livro.' 
      });
    }

    await prisma.emprestimo.delete({
      where: { id: parseInt(id) }
    });

    res.status(204).send();
  } catch (error: any) {
    console.error('Erro ao deletar empréstimo:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({ erro: 'Empréstimo não encontrado' });
    }
    
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
});

export default router;