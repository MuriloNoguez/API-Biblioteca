import request from 'supertest';
import app from '../index';

describe('Rotas de Empréstimos', () => {
  it('deve listar empréstimos paginados', async () => {
    const res = await request(app).get('/api/emprestimos?limit=2&page=1');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
