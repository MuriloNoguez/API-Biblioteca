import request from 'supertest';
import app from '../index';

describe('Usuários API', () => {
  it('deve criar um usuário válido', async () => {
    const res = await request(app)
      .post('/api/usuarios')
      .send({ nome: 'Teste Jest', email: 'jest@example.com' });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.nome).toBe('Teste Jest');
    expect(res.body.email).toBe('jest@example.com');
  });

  it('deve rejeitar usuário com email inválido', async () => {
    const res = await request(app)
      .post('/api/usuarios')
      .send({ nome: 'Teste', email: 'email-invalido' });
    expect(res.statusCode).toBe(400);
    expect(res.body.erro).toMatch(/Email inválido/);
  });

  it('deve listar usuários paginados', async () => {
    const res = await request(app)
      .get('/api/usuarios?page=1&limit=2');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body).toHaveProperty('total');
    expect(res.body).toHaveProperty('page');
    expect(res.body).toHaveProperty('limit');
  });

  it('deve criar um novo usuário', async () => {
    const emailUnico = `jest${Date.now()}@mail.com`;
    const res = await request(app)
      .post('/api/usuarios')
      .send({ nome: 'Teste Jest', email: emailUnico });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.nome).toBe('Teste Jest');
    expect(res.body.email).toBe(emailUnico);
  });

  it('deve listar usuários paginados', async () => {
    const res = await request(app).get('/api/usuarios?limit=2&page=1');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
