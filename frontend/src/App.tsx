import React, { useState } from 'react';
import { AdminStockPage } from './features/admin';
import { AuthProvider, LoginPage, useAuth } from './features/auth';
import { CartPage, CartProvider, useCart } from './features/cart';
import { CatalogList } from './features/catalog';

type ActivePage = 'catalog' | 'cart' | 'login' | 'admin';

/**
 * Composition root: the only place where features are connected to each other.
 */
const AppShell: React.FC = () => {
  const [activePage, setActivePage] = useState<ActivePage>('catalog');
  const { totalItems, addItem, getItemQuantity, syncProducts } = useCart();
  const { user, isAdmin, logout } = useAuth();

  const handleLogout = async (): Promise<void> => {
    await logout();
    if (activePage === 'admin') {
      setActivePage('catalog');
    }
  };

  const renderPage = (): React.ReactElement => {
    switch (activePage) {
      case 'cart':
        return <CartPage />;
      case 'login':
        return <LoginPage onSuccess={(): void => setActivePage('admin')} />;
      case 'admin':
        return isAdmin ? (
          <AdminStockPage />
        ) : (
          <LoginPage onSuccess={(): void => setActivePage('admin')} />
        );
      default:
        return (
          <CatalogList
            onAddToCart={addItem}
            getInCartQuantity={getItemQuantity}
            onProductsLoaded={syncProducts}
          />
        );
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title">EventDrivenStore</h1>
        <nav className="app-nav" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-button ${activePage === 'catalog' ? 'nav-button-active' : ''}`}
            onClick={(): void => setActivePage('catalog')}
          >
            Catalog
          </button>
          <button
            type="button"
            className={`nav-button ${activePage === 'cart' ? 'nav-button-active' : ''}`}
            onClick={(): void => setActivePage('cart')}
          >
            Cart ({totalItems})
          </button>
          {isAdmin && (
            <button
              type="button"
              className={`nav-button ${activePage === 'admin' ? 'nav-button-active' : ''}`}
              onClick={(): void => setActivePage('admin')}
            >
              Admin
            </button>
          )}
          {user ? (
            <button type="button" className="nav-button" onClick={(): void => void handleLogout()}>
              Logout
            </button>
          ) : (
            <button
              type="button"
              className={`nav-button ${activePage === 'login' ? 'nav-button-active' : ''}`}
              onClick={(): void => setActivePage('login')}
            >
              Login
            </button>
          )}
        </nav>
      </header>
      <main>{renderPage()}</main>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <CartProvider>
        <AppShell />
      </CartProvider>
    </AuthProvider>
  );
};
