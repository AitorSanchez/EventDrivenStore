import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { adminProductApi } from '../../api/adminProductApi';
import { AdminStockPage } from '../AdminStockPage';

jest.mock('../../api/adminProductApi');

describe('AdminStockPage', () => {
  const sampleProducts = [
    { id: 'p1', name: 'Desk Lamp', description: 'LED lamp', price: 25, availableStock: 5 },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (adminProductApi.listProducts as jest.Mock).mockResolvedValue(sampleProducts);
  });

  it('loads products and saves updated price and stock', async () => {
    (adminProductApi.updateProduct as jest.Mock).mockResolvedValue({
      ...sampleProducts[0],
      price: 30,
      availableStock: 10,
    });

    render(<AdminStockPage />);

    expect(await screen.findByText('Desk Lamp')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Price for Desk Lamp'), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText('Stock for Desk Lamp'), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(adminProductApi.updateProduct).toHaveBeenCalledWith('p1', {
        price: 30,
        availableStock: 10,
      });
    });
    expect(await screen.findByText('Updated Desk Lamp.')).toBeInTheDocument();
  });

  it('validates and creates a new product', async () => {
    (adminProductApi.createProduct as jest.Mock).mockResolvedValue({
      id: 'p2',
      name: 'Mug',
      description: 'Ceramic',
      price: 12,
      availableStock: 4,
    });

    render(<AdminStockPage />);
    await screen.findByText('Desk Lamp');

    // Validation failure on empty form
    fireEvent.click(screen.getByRole('button', { name: 'Create Product' }));
    expect(
      screen.getByText('Provide a valid name, positive price, and non-negative stock.'),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Product name'), { target: { value: 'Mug' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Ceramic' } });
    fireEvent.change(screen.getByLabelText('New product price'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('New product stock'), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Product' }));

    await waitFor(() => {
      expect(adminProductApi.createProduct).toHaveBeenCalledWith({
        name: 'Mug',
        description: 'Ceramic',
        price: 12,
        availableStock: 4,
      });
    });
    expect(await screen.findByText('Product created.')).toBeInTheDocument();
  });

  it('shows an error banner when saving invalid stock values', async () => {
    render(<AdminStockPage />);
    await screen.findByText('Desk Lamp');

    fireEvent.change(screen.getByLabelText('Stock for Desk Lamp'), { target: { value: '-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      screen.getByText('Price must be positive and stock a non-negative integer.'),
    ).toBeInTheDocument();
    expect(adminProductApi.updateProduct).not.toHaveBeenCalled();
  });
});
