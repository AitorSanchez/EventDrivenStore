import { User } from '../../../src/infrastructure/database/models/User';

describe('User Model Schema Validation', () => {
  it('validates a valid user', () => {
    const user = new User({
      email: 'Admin@Example.com',
      passwordHash: 'hashed-password',
      role: 'admin',
    });

    const err = user.validateSync();
    expect(err).toBeUndefined();
    expect(user.email).toBe('admin@example.com');
    expect(user.role).toBe('admin');
  });

  it('defaults role to customer', () => {
    const user = new User({
      email: 'customer@example.com',
      passwordHash: 'hashed-password',
    });

    const err = user.validateSync();
    expect(err).toBeUndefined();
    expect(user.role).toBe('customer');
  });

  it('fails validation when required fields are missing', () => {
    const user = new User({});
    const err = user.validateSync();

    expect(err).toBeDefined();
    expect(err?.errors['email']).toBeDefined();
    expect(err?.errors['passwordHash']).toBeDefined();
  });

  it('fails validation for an invalid role', () => {
    const user = new User({
      email: 'bad@example.com',
      passwordHash: 'hashed-password',
      role: 'superadmin',
    });

    const err = user.validateSync();
    expect(err).toBeDefined();
    expect(err?.errors['role']).toBeDefined();
  });
});
