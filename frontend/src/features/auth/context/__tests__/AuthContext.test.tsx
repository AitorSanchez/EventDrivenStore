import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { authApi } from '../../api/authApi';
import { AuthProvider, useAuth } from '../AuthContext';

jest.mock('../../api/authApi');

describe('AuthContext', () => {
  const adminUser = { id: 'u1', email: 'admin@example.com', role: 'admin' as const };

  const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <AuthProvider>{children}</AuthProvider>
  );

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('throws if useAuth is called outside AuthProvider', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used within an AuthProvider',
    );
    spy.mockRestore();
  });

  it('loads session on mount, supports login and logout', async () => {
    (authApi.me as jest.Mock).mockResolvedValue(null);
    (authApi.login as jest.Mock).mockResolvedValue(adminUser);
    (authApi.logout as jest.Mock).mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.isAdmin).toBe(false);

    await act(async () => {
      await result.current.login('admin@example.com', 'secret');
    });

    expect(result.current.user).toEqual(adminUser);
    expect(result.current.isAdmin).toBe(true);

    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAdmin).toBe(false);
  });
});
