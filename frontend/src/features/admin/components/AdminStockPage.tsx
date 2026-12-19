// src/features/admin/components/AdminStockPage.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Admin-only page for creating products and updating prices/stock.
// All write calls require an authenticated admin HttpOnly session cookie.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useCallback, useEffect, useState } from 'react';
import { NotificationBanner } from '../../../shared/components/NotificationBanner';
import { useNotification } from '../../../shared/hooks/useNotification';
import { Product } from '../../catalog';
import { adminProductApi } from '../api/adminProductApi';

interface DraftValues {
  price: string;
  availableStock: string;
}

export const AdminStockPage: React.FC = () => {
  const { notification, showNotification, closeNotification } = useNotification();
  const [products, setProducts] = useState<Product[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DraftValues>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Create form state
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  const [stock, setStock] = useState<string>('0');
  const [creating, setCreating] = useState<boolean>(false);

  const loadProducts = useCallback(async (): Promise<void> => {
    try {
      const data = await adminProductApi.listProducts();
      setProducts(data);
      const nextDrafts: Record<string, DraftValues> = {};
      for (const p of data) {
        nextDrafts[p.id] = {
          price: String(p.price),
          availableStock: String(p.availableStock),
        };
      }
      setDrafts(nextDrafts);
    } catch (err: unknown) {
      showNotification(err instanceof Error ? err.message : 'Failed to load products.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showNotification]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (creating) return;

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);
    if (!name.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedStock < 0) {
      showNotification('Provide a valid name, positive price, and non-negative stock.', 'error');
      return;
    }

    setCreating(true);
    try {
      await adminProductApi.createProduct({
        name: name.trim(),
        description: description.trim(),
        price: parsedPrice,
        availableStock: Math.floor(parsedStock),
      });
      setName('');
      setDescription('');
      setPrice('');
      setStock('0');
      showNotification('Product created.', 'success');
      await loadProducts();
    } catch (err: unknown) {
      showNotification(err instanceof Error ? err.message : 'Failed to create product.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleSave = async (product: Product): Promise<void> => {
    const draft = drafts[product.id];
    if (!draft) return;

    const parsedPrice = Number(draft.price);
    const parsedStock = Number(draft.availableStock);
    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0 ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0
    ) {
      showNotification('Price must be positive and stock a non-negative integer.', 'error');
      return;
    }

    setSavingId(product.id);
    try {
      const updated = await adminProductApi.updateProduct(product.id, {
        price: parsedPrice,
        availableStock: parsedStock,
      });
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showNotification(`Updated ${updated.name}.`, 'success');
    } catch (err: unknown) {
      showNotification(err instanceof Error ? err.message : 'Failed to update product.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const updateDraft = (id: string, field: keyof DraftValues, value: string): void => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  return (
    <div className="admin-page">
      {notification.visible && (
        <NotificationBanner
          message={notification.message}
          type={notification.type}
          onClose={closeNotification}
        />
      )}

      <section className="admin-section">
        <h2>Add New Product</h2>
        <form className="admin-create-form" onSubmit={handleCreate} noValidate>
          <input
            type="text"
            placeholder="Product name"
            aria-label="Product name"
            value={name}
            onChange={(e): void => setName(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Description"
            aria-label="Description"
            value={description}
            onChange={(e): void => setDescription(e.target.value)}
          />
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder="Price"
            aria-label="New product price"
            value={price}
            onChange={(e): void => setPrice(e.target.value)}
            required
          />
          <input
            type="number"
            min="0"
            placeholder="Stock"
            aria-label="New product stock"
            value={stock}
            onChange={(e): void => setStock(e.target.value)}
            required
          />
          <button type="submit" className="buy-button" disabled={creating}>
            {creating ? 'Creating…' : 'Create Product'}
          </button>
        </form>
      </section>

      <section className="admin-section">
        <h2>Manage Stock</h2>
        {loading ? (
          <p className="catalog-status">Loading products…</p>
        ) : (
          <div className="admin-list">
            {products.map((product) => {
              const draft = drafts[product.id] ?? {
                price: String(product.price),
                availableStock: String(product.availableStock),
              };
              return (
                <div key={product.id} className="admin-item">
                  <div className="admin-item-info">
                    <h3>{product.name}</h3>
                    <span className="cart-item-price">{product.description}</span>
                  </div>
                  <div className="admin-item-controls">
                    <label>
                      Price
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        aria-label={`Price for ${product.name}`}
                        value={draft.price}
                        onChange={(e): void => updateDraft(product.id, 'price', e.target.value)}
                      />
                    </label>
                    <label>
                      Stock
                      <input
                        type="number"
                        min="0"
                        aria-label={`Stock for ${product.name}`}
                        value={draft.availableStock}
                        onChange={(e): void =>
                          updateDraft(product.id, 'availableStock', e.target.value)
                        }
                      />
                    </label>
                    <button
                      type="button"
                      className="buy-button"
                      disabled={savingId === product.id}
                      onClick={(): void => void handleSave(product)}
                    >
                      {savingId === product.id ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
