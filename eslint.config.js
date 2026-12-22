import { configApp } from '@adonisjs/eslint-config'

export default configApp(
  {
    ignores: ['vendor/**', 'tmp/**'],
  },
  {
    name: 'Travel uses Inertia Form and Link without Tuyau',
    files: ['inertia/**/*.{ts,tsx}'],
    rules: {
      '@adonisjs/prefer-adonisjs-inertia-form': 'off',
      '@adonisjs/prefer-adonisjs-inertia-link': 'off',
    },
  }
)
