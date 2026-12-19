import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useAuth } from '../../context/AuthContext';
import { LoginPage } from '../LoginPage';

jest.mock('../../context/AuthContext');

describe('LoginPage', () => {
  const mockLogin = jest.fn();
  const mockOnSuccess = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: false,
      isAdmin: false,
      login: mockLogin,
      logout: jest.fn(),
    });
  });

  it('shows validation error when email or password is empty', () => {
    render(<LoginPage onSuccess={mockOnSuccess} />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(screen.getByText('Email and password are required.')).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('submits credentials and invokes onSuccess on valid login', async () => {
    mockLogin.mockResolvedValue({ id: 'u1', email: 'admin@example.com', role: 'admin' });

    render(<LoginPage onSuccess={mockOnSuccess} />);

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: ' admin@example.com ' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('admin@example.com', 'secret');
      expect(mockOnSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('shows an error banner when login fails', async () => {
    mockLogin.mockRejectedValue(new Error('Invalid email or password'));

    render(<LoginPage onSuccess={mockOnSuccess} />);

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(mockOnSuccess).not.toHaveBeenCalled();
  });
});
