import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';

jest.mock('../features/catalog', () => ({
  CatalogList: () => <div data-testid="catalog-list-mock">Catalog List Component</div>,
}));

jest.mock('../features/cart/components/CartPage', () => ({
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
});
