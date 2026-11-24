// scripts/mongo-init.js
// ─────────────────────────────────────────────────────────────────────────────
// MongoDB startup initialization script.
// Automatically executed by the official mongo docker-entrypoint when the database
// container initializes for the first time.
// ─────────────────────────────────────────────────────────────────────────────

const dbName = 'eventstore';
const targetDb = db.getSiblingDB(dbName);

print(`[mongo-init] Checking products collection in "${dbName}" database...`);

if (targetDb.products.countDocuments() === 0) {
  targetDb.products.insertMany([
    {
      name: 'Mechanical Keyboard RGB',
      description: 'Hot-swappable tactile mechanical switches with per-key RGB backlighting.',
      price: 89.99,
      availableStock: 25,
      reservedStock: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      name: 'Wireless Ergonomic Mouse',
      description: 'Precision optical sensor with Bluetooth & 2.4GHz dual wireless connectivity.',
      price: 49.99,
      availableStock: 40,
      reservedStock: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      name: 'Ultra-Wide Gaming Monitor 34"',
      description: 'Curved 144Hz WQHD display with HDR400 and 1ms response time.',
      price: 399.99,
      availableStock: 10,
      reservedStock: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      name: 'Noise-Cancelling Headphones',
      description: 'Active noise cancellation with 40-hour battery life and spatial audio support.',
      price: 179.99,
      availableStock: 15,
      reservedStock: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);

  print('[mongo-init] Successfully seeded 4 initial sample products.');
} else {
  print(`[mongo-init] Products collection already contains ${targetDb.products.countDocuments()} documents. Skipping seed.`);
}
