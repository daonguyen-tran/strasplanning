// Setup for handler tests (Node.js environment)
// No DOM-related setup needed for IPC handlers

// Optional: Suppress console logs in tests
global.console = {
  ...console,
  error: jest.fn(),
  log: jest.fn(),
};
