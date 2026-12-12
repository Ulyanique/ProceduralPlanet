module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  transform: {
    '^.+\\.js$': [
      'babel-jest',
      {
        presets: [['@babel/preset-env', { targets: { node: 'current' } }]]
      }
    ]
  },
  moduleNameMapper: {
    '^views/(.*)$': '<rootDir>/src/js/views/$1',
    '^js/(.*)$': '<rootDir>/src/js/$1',
    '^shaders/(.*)$': '<rootDir>/src/js/shaders/$1'
  },
  collectCoverageFrom: ['src/js/utils/**/*.js', 'src/js/views/RenderQueue.js']
}
