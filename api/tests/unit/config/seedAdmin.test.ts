import { seedAdminUser } from '../../../src/config/seedAdmin';
import { IUserRepository } from '../../../src/ports/userRepository.port';
import { AuthService } from '../../../src/infrastructure/services/auth.service';

describe('seedAdminUser', () => {
  const originalEmail = process.env.ADMIN_EMAIL;
  const originalPassword = process.env.ADMIN_PASSWORD;

  let userRepo: jest.Mocked<IUserRepository>;
  let authService: jest.Mocked<Pick<AuthService, 'hashPassword'>>;

  beforeEach(() => {
    userRepo = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };
    authService = {
      hashPassword: jest.fn(),
    };
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;
  });

  afterAll(() => {
    if (originalEmail === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = originalEmail;
    if (originalPassword === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = originalPassword;
  });

  it('does nothing when ADMIN_EMAIL or ADMIN_PASSWORD is missing', async () => {
    process.env.ADMIN_EMAIL = 'admin@example.com';

    await seedAdminUser(userRepo, authService as unknown as AuthService);

    expect(userRepo.findByEmail).not.toHaveBeenCalled();
    expect(userRepo.create).not.toHaveBeenCalled();
  });

  it('skips creation when admin user already exists', async () => {
    process.env.ADMIN_EMAIL = 'admin@example.com';
    process.env.ADMIN_PASSWORD = 'password123';
    userRepo.findByEmail.mockResolvedValue({
      id: 'u1',
      email: 'admin@example.com',
      passwordHash: 'existing-hash',
      role: 'admin',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await seedAdminUser(userRepo, authService as unknown as AuthService);

    expect(userRepo.findByEmail).toHaveBeenCalledWith('admin@example.com');
    expect(authService.hashPassword).not.toHaveBeenCalled();
    expect(userRepo.create).not.toHaveBeenCalled();
  });

  it('hashes password and creates admin user when missing', async () => {
    process.env.ADMIN_EMAIL = 'admin@example.com';
    process.env.ADMIN_PASSWORD = 'password123';
    userRepo.findByEmail.mockResolvedValue(null);
    authService.hashPassword.mockResolvedValue('hashed-pw');
    userRepo.create.mockResolvedValue({
      id: 'u2',
      email: 'admin@example.com',
      passwordHash: 'hashed-pw',
      role: 'admin',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await seedAdminUser(userRepo, authService as unknown as AuthService);

    expect(authService.hashPassword).toHaveBeenCalledWith('password123');
    expect(userRepo.create).toHaveBeenCalledWith({
      email: 'admin@example.com',
      passwordHash: 'hashed-pw',
      role: 'admin',
    });
  });
});
