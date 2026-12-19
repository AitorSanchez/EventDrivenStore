import mongoose from 'mongoose';
import { MongoUserRepository } from '../../../../../src/infrastructure/database/repositories/mongoUserRepository';
import { User } from '../../../../../src/infrastructure/database/models/User';

jest.mock('../../../../../src/infrastructure/database/models/User');

describe('MongoUserRepository', () => {
  const repo = new MongoUserRepository();
  const mockId = new mongoose.Types.ObjectId();
  const now = new Date('2026-01-01T00:00:00.000Z');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findByEmail', () => {
    it('queries lowercase trimmed email and returns mapped UserData', async () => {
      (User.findOne as jest.Mock).mockResolvedValue({
        _id: mockId,
        email: 'admin@example.com',
        passwordHash: 'hashed',
        role: 'admin',
        createdAt: now,
        updatedAt: now,
      });

      const result = await repo.findByEmail('  Admin@Example.COM ');

      expect(User.findOne).toHaveBeenCalledWith({ email: 'admin@example.com' });
      expect(result).toEqual({
        id: mockId.toString(),
        email: 'admin@example.com',
        passwordHash: 'hashed',
        role: 'admin',
        createdAt: now,
        updatedAt: now,
      });
    });

    it('returns null when user does not exist', async () => {
      (User.findOne as jest.Mock).mockResolvedValue(null);

      const result = await repo.findByEmail('nobody@example.com');

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('saves a new user and returns mapped UserData', async () => {
      const saveMock = jest.fn().mockResolvedValue({
        _id: mockId,
        email: 'new@example.com',
        passwordHash: 'hashed-pw',
        role: 'admin',
        createdAt: now,
        updatedAt: now,
      });
      (User as unknown as jest.Mock).mockImplementation(() => ({
        save: saveMock,
      }));

      const result = await repo.create({
        email: '  New@Example.com ',
        passwordHash: 'hashed-pw',
        role: 'admin',
      });

      expect(User).toHaveBeenCalledWith({
        email: 'new@example.com',
        passwordHash: 'hashed-pw',
        role: 'admin',
      });
      expect(saveMock).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        id: mockId.toString(),
        email: 'new@example.com',
        passwordHash: 'hashed-pw',
        role: 'admin',
        createdAt: now,
        updatedAt: now,
      });
    });
  });
});
