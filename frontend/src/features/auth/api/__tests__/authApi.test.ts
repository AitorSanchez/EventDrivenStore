import { httpClient } from '../../../../shared/api/httpClient';
import { authApi } from '../authApi';

jest.mock('../../../../shared/api/httpClient');

describe('authApi', () => {
  const adminUser = { id: 'u1', email: 'admin@example.com', role: 'admin' as const };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('logs in via POST /auth/login and returns user', async () => {
    (httpClient.post as jest.Mock).mockResolvedValue({ user: adminUser });

    const result = await authApi.login('admin@example.com', 'secret');

    expect(httpClient.post).toHaveBeenCalledWith('/auth/login', {
      email: 'admin@example.com',
      password: 'secret',
    });
    expect(result).toEqual(adminUser);
  });

  it('logs out via POST /auth/logout', async () => {
    (httpClient.post as jest.Mock).mockResolvedValue({ message: 'Logged out' });

    await authApi.logout();

    expect(httpClient.post).toHaveBeenCalledWith('/auth/logout', {});
  });

  it('returns current user from GET /auth/me or null on failure', async () => {
    (httpClient.get as jest.Mock).mockResolvedValueOnce({ user: adminUser });
    expect(await authApi.me()).toEqual(adminUser);

    (httpClient.get as jest.Mock).mockRejectedValueOnce(new Error('401'));
    expect(await authApi.me()).toBeNull();
  });
});
