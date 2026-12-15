import '@testing-library/jest-dom';

// Isolate tests: the cart is persisted in localStorage, so clear it between tests.
beforeEach(() => {
  window.localStorage.clear();
});
