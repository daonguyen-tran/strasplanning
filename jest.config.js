module.exports = {
  // Root directories
  roots: ['<rootDir>/tests', '<rootDir>/src'],
  
  // Test match patterns - include both src and tests directories
  testMatch: [
    '**/__tests__/**/*.{js,jsx,ts,tsx}',
    '**/*.{spec,test}.{js,jsx,ts,tsx}'
  ],
  
  // Ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/',
    '/build/',
    '/release/',
    '/public/',
    '/scripts/',
    '/prisma/'
  ],
  
  // Module paths to ignore for haste map
  modulePathIgnorePatterns: [
    '<rootDir>/release/',
    '<rootDir>/build/'
  ],
  
  // Test environment - node for handlers
  testEnvironment: 'node',
  
  // Coverage collection
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/index.js',
    '!src/setupTests.js',
    '!src/reportWebVitals.js'
  ],
  
  // Transform files using babel
  transform: {
    '^.+\\.(js|jsx|mjs|cjs|ts|tsx)$': require.resolve('babel-jest')
  },
  
  // Ignore transform for these patterns
  transformIgnorePatterns: [
    '[/\\\\]node_modules[/\\\\].+\\.(js|jsx|mjs|cjs|ts|tsx)$'
  ]
};
