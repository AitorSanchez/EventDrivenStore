import React, { useState } from 'react';
import { CatalogList } from './features/catalog';
import { CartProvider, CartPage, useCart } from './features/cart';

type ActivePage = 'catalog' | 'cart';

const AppShell: React.FC = () => {
  const [activePage, setActivePage] = useState<ActivePage>('catalog');
  const { totalItems } = useCart();

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title">EventDrivenStore</h1>
        <nav className="app-nav" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-button ${activePage === 'catalog' ? 'nav-button-active' : ''}`}
            onClick={() => setActivePage('catalog')}
          >
            Catalog
          </button>
          <button
            type="button"
            className={`nav-button ${activePage === 'cart' ? 'nav-button-active' : ''}`}
            onClick={() => setActivePage('cart')}
          >
            Cart ({totalItems})
          </button>
        </nav>
      </header>
      <main>
        {activePage === 'catalog' ? <CatalogList /> : <CartPage />}
      </main>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <CartProvider>
      <AppShell />
    </CartProvider>
  );
};

export default App;
