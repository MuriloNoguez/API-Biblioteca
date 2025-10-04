import request from 'supertest';
import app from '../index';

describe('Rotas de Livros', () => {
  it('deve criar um novo livro', async () => {
    const res = await request(app)
      .post('/api/livros')
      .send({ titulo: 'Livro Jest', autor: 'Autor Jest', ano: 2020 });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.titulo).toBe('Livro Jest');
  });

  it('deve listar livros paginados', async () => {
    const res = await request(app).get('/api/livros?limit=2&page=1');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
