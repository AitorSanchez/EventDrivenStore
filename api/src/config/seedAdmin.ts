import pino from 'pino';
import { IUserRepository } from '../ports/userRepository.port';
import { AuthService } from '../infrastructure/services/auth.service';

const logger = pino({ name: 'seed-admin' });

/**
 * Seeds an initial admin user if ADMIN_EMAIL and ADMIN_PASSWORD are configured
 * and no user with that email already exists.
 */
export async function seedAdminUser(
  userRepo: IUserRepository,
  authService: AuthService
): Promise<void> {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    logger.debug('ADMIN_EMAIL or ADMIN_PASSWORD not set; skipping admin seed');
    return;
  }

  const existing = await userRepo.findByEmail(email);
  if (existing) {
    logger.info({ email: existing.email }, 'Admin user already exists; skipping seed');
    return;
  }

  const passwordHash = await authService.hashPassword(password);
  const created = await userRepo.create({
    email,
    passwordHash,
    role: 'admin',
  });

  logger.info({ userId: created.id, email: created.email }, 'Seeded admin user');
}
