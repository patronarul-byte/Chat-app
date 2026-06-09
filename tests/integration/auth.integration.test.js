'use strict';

const request = require('supertest');

// Mock database before importing app
jest.mock('../../src/database/models', () => {
  const mockUser = {
    id: 'test-uuid-001',
    email: 'test@chatapp.com',
    username: 'testuser',
    full_name: 'Test User',
    role: 'USER',
    status: 'ACTIVE',
    password: '$2a$12$hashedpw',
    toJSON() { const v = { ...this }; delete v.password; return v; },
  };

  return {
    sequelize: { authenticate: jest.fn(), sync: jest.fn(), close: jest.fn() },
    User: {
      findOne: jest.fn().mockResolvedValue(null),
      findByPk: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue(mockUser),
      update: jest.fn().mockResolvedValue([1]),
    },
    RefreshToken: {
      create: jest.fn().mockResolvedValue({ id: 'rt-001' }),
      findOne: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue([1]),
      destroy: jest.fn().mockResolvedValue(1),
    },
    BlockedUser: {},
    Chat: {}, ChatMember: {}, Group: {}, GroupMember: {},
    Message: {}, MessageStatus: {}, Notification: {}, GroupMember: {},
  };
});

jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(), warn: jest.fn(), error: jest.fn(),
  debug: jest.fn(), http: jest.fn(),
}));

const app = require('../../src/app');

describe('Auth Integration Tests', () => {
  describe('POST /api/v1/auth/register', () => {
    it('should register successfully with valid data', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser',
          email: 'test@chatapp.com',
          password: 'SecurePass@123',
          full_name: 'Test User',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
      expect(res.body.data.user).not.toHaveProperty('password');
    });

    it('should fail with 400 for missing required fields', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ email: 'test@chatapp.com' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body).toHaveProperty('errors');
    });

    it('should fail with 400 for weak password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser',
          email: 'test@chatapp.com',
          password: 'weak',
          full_name: 'Test User',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail with 400 for invalid email', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser',
          email: 'not-an-email',
          password: 'SecurePass@123',
          full_name: 'Test User',
        });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should fail with 400 for missing fields', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'test@chatapp.com' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail with 401 for wrong credentials', async () => {
      const { User } = require('../../src/database/models');
      User.findOne.mockResolvedValueOnce(null);

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@chatapp.com', password: 'WrongPass@1' });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
    });

    it('should return 401 with malformed token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.token');

      expect(res.status).toBe(401);
    });
  });

  describe('Health Check', () => {
    it('GET /health should return 200', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'ok');
      expect(res.body).toHaveProperty('uptime');
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/v1/nonexistent-route');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
