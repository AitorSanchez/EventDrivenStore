import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../App';

const mockUseAuth = jest.fn();

jest.mock('../features/catalog', () => ({
  CatalogList: (props: {
    onAddToCart: unknown;
    getInCartQuantity: unknown;
    onProductsLoaded?: unknown;
  }) => (
    <div data-testid="catalog-list-mock">
      Catalog List Component
      <span data-testid="catalog-props">
        {typeof props.onAddToCart}/{typeof props.getInCartQuantity}/{typeof props.onProductsLoaded}
      </span>
    </div>
  ),
}));

jest.mock('../features/cart', () => ({
  ...jest.requireActual('../features/cart'),
  CartPage: () => <div data-testid="cart-page-mock">Cart Page Component</div>,
}));

jest.mock('../features/auth', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => mockUseAuth(),
  LoginPage: ({ onSuccess }: { onSuccess?: () => void }) => (
    <div data-testid="login-page-mock">
      <button type="button" onClick={onSuccess}>
        Complete Login
      </button>
    </div>
  ),
}));

jest.mock('../features/admin', () => ({
  AdminStockPage: () => <div data-testid="admin-page-mock">Admin Stock Page</div>,
}));

describe('App', () => {
  const mockLogout = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      isAdmin: false,
      login: jest.fn(),
      logout: mockLogout,
    });
  });

  it('should render header navigation and switch between Catalog, Cart, and Login pages', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'EventDrivenStore' })).toBeInTheDocument();
    expect(screen.getByTestId('catalog-list-mock')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cart \(0\)/i }));
    expect(screen.getByTestId('cart-page-mock')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    expect(screen.getByTestId('login-page-mock')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Catalog' }));
    expect(screen.getByTestId('catalog-list-mock')).toBeInTheDocument();
  });

  it('should wire the cart behaviour into the catalog page', () => {
    render(<App />);

    expect(screen.getByTestId('catalog-props')).toHaveTextContent('function/function/function');
  });

  it('should show Admin and Logout buttons for admins and navigate cleanly', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'u1', email: 'admin@example.com', role: 'admin' },
      loading: false,
      isAdmin: true,
      login: jest.fn(),
      logout: mockLogout,
    });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Admin' }));
    expect(screen.getByTestId('admin-page-mock')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
