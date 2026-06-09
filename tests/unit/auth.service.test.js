'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ── Mock dependencies ────────────────────────────────────────────
jest.mock('../../src/database/models', () => ({
  User: { findOne: jest.fn(), findByPk: jest.fn(), create: jest.fn(), update: jest.fn() },
  RefreshToken: { create: jest.fn(), findOne: jest.fn(), update: jest.fn(), destroy: jest.fn() },
}));

jest.mock('../../src/modules/auth/repositories/auth.repository');
jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));

const authRepository = require('../../src/modules/auth/repositories/auth.repository');
const authService    = require('../../src/modules/auth/services/auth.service');
const ApiError       = require('../../src/utils/ApiError');

// ── Fixtures ─────────────────────────────────────────────────────
const mockUser = {
  id: 'uuid-1234',
  email: 'arul@example.com',
  username: 'arulpatron',
  full_name: 'Arul Kumar',
  role: 'USER',
  status: 'ACTIVE',
  password: '$2a$12$hashedpassword',
};

describe('AuthService', () => {
  beforeEach(() => jest.clearAllMocks());

  // ── register ──────────────────────────────────────────────────
  describe('register()', () => {
    it('should register a new user and return tokens', async () => {
      authRepository.findUserByEmail.mockResolvedValue(null);
      authRepository.findUserByUsername.mockResolvedValue(null);
      authRepository.createUser.mockResolvedValue(mockUser);
      authRepository.createRefreshToken.mockResolvedValue({});

      const result = await authService.register({
        email: 'arul@example.com',
        username: 'arulpatron',
        password: 'SecurePass@123',
        full_name: 'Arul Kumar',
      });

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('user');
      expect(authRepository.createUser).toHaveBeenCalledTimes(1);
    });

    it('should throw 409 if email already exists', async () => {
      authRepository.findUserByEmail.mockResolvedValue(mockUser);

      await expect(authService.register({ email: 'arul@example.com', username: 'new', password: 'x', full_name: 'X' }))
        .rejects.toMatchObject({ statusCode: 409 });
    });

    it('should throw 409 if username already exists', async () => {
      authRepository.findUserByEmail.mockResolvedValue(null);
      authRepository.findUserByUsername.mockResolvedValue(mockUser);

      await expect(authService.register({ email: 'new@x.com', username: 'arulpatron', password: 'x', full_name: 'X' }))
        .rejects.toMatchObject({ statusCode: 409 });
    });
  });

  // ── login ─────────────────────────────────────────────────────
  describe('login()', () => {
    it('should login successfully with valid credentials', async () => {
      const hashedPw = await bcrypt.hash('SecurePass@123', 12);
      authRepository.findUserByEmail.mockResolvedValue({ ...mockUser, password: hashedPw });
      authRepository.createRefreshToken.mockResolvedValue({});

      const result = await authService.login({ email: 'arul@example.com', password: 'SecurePass@123' });

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw 401 for non-existent email', async () => {
      authRepository.findUserByEmail.mockResolvedValue(null);

      await expect(authService.login({ email: 'nobody@x.com', password: 'any' }))
        .rejects.toMatchObject({ statusCode: 401 });
    });

    it('should throw 401 for wrong password', async () => {
      const hashedPw = await bcrypt.hash('RealPassword@1', 12);
      authRepository.findUserByEmail.mockResolvedValue({ ...mockUser, password: hashedPw });

      await expect(authService.login({ email: mockUser.email, password: 'WrongPass@1' }))
        .rejects.toMatchObject({ statusCode: 401 });
    });

    it('should throw 403 for banned user', async () => {
      authRepository.findUserByEmail.mockResolvedValue({ ...mockUser, status: 'BANNED' });

      await expect(authService.login({ email: mockUser.email, password: 'any' }))
        .rejects.toMatchObject({ statusCode: 403 });
    });
  });

  // ── generateAccessToken ───────────────────────────────────────
  describe('generateAccessToken()', () => {
    it('should generate a valid JWT with correct payload', () => {
      const token = authService.generateAccessToken(mockUser);
      const decoded = jwt.decode(token);

      expect(decoded).toMatchObject({ id: mockUser.id, email: mockUser.email, role: mockUser.role });
    });
  });

  // ── refreshAccessToken ────────────────────────────────────────
  describe('refreshAccessToken()', () => {
    it('should throw 401 for invalid token', async () => {
      await expect(authService.refreshAccessToken('invalid.token.here'))
        .rejects.toMatchObject({ statusCode: 401 });
    });

    it('should throw 401 for revoked token', async () => {
      const fakeToken = authService.generateRefreshToken(mockUser);
      authRepository.findRefreshToken.mockResolvedValue(null);

      await expect(authService.refreshAccessToken(fakeToken))
        .rejects.toMatchObject({ statusCode: 401 });
    });
  });

  // ── changePassword ────────────────────────────────────────────
  describe('changePassword()', () => {
    it('should throw 400 for incorrect current password', async () => {
      const hashed = await bcrypt.hash('CorrectPass@1', 12);
      authRepository.findUserById.mockResolvedValue({ ...mockUser, password: hashed });

      await expect(authService.changePassword(mockUser.id, 'WrongPass@1', 'NewPass@123'))
        .rejects.toMatchObject({ statusCode: 400 });
    });

    it('should update password successfully', async () => {
      const hashed = await bcrypt.hash('OldPass@123', 12);
      authRepository.findUserById.mockResolvedValue({ ...mockUser, password: hashed });
      authRepository.updateUser.mockResolvedValue([1]);
      authRepository.revokeAllUserTokens.mockResolvedValue(2);

      await expect(authService.changePassword(mockUser.id, 'OldPass@123', 'NewPass@123'))
        .resolves.not.toThrow();

      expect(authRepository.updateUser).toHaveBeenCalledWith(
        mockUser.id, expect.objectContaining({ password: expect.any(String) })
      );
    });
  });
});
