import { render, screen, fireEvent } from '@testing-library/react';
import { App } from '../App';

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

describe('App', () => {
  it('should render header navigation and switch between Catalog and Cart pages', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'EventDrivenStore' })).toBeInTheDocument();
    expect(screen.getByTestId('catalog-list-mock')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cart \(0\)/i }));
    expect(screen.getByTestId('cart-page-mock')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Catalog' }));
    expect(screen.getByTestId('catalog-list-mock')).toBeInTheDocument();
  });

  it('should wire the cart behaviour into the catalog page', () => {
    render(<App />);

    expect(screen.getByTestId('catalog-props')).toHaveTextContent('function/function/function');
  });
});
