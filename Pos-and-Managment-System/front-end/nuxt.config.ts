export default defineNuxtConfig({

  compatibilityDate: '2026-09-20',

  srcDir: '.',

  devtools: {
    enabled: true
  },

  app: {
    pageTransition: {
      name: 'page',
      mode: 'out-in'
    },
    layoutTransition: {
      name: 'layout',
      mode: 'out-in'
    },
    head: {
      title: 'Atelier POS — Boutique Fabric & Tailoring System',
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Kantumruy+Pro:ital,wght@0,300..700;1,300..700&family=Noto+Sans+Khmer:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap'
        }
      ]
    }
  },

  devServer: {
    port: 3000
  },

  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:4000/api/v1'
    }
  },

  modules: [
    '@nuxtjs/color-mode',
    '@nuxtjs/i18n'
  ],

  i18n: {
    locales: ['en', 'km', 'zh'],
    defaultLocale: 'en',
    strategy: 'no_prefix',
    vueI18n: '~/i18n.config.ts'
  },

  css: [
    '~/assets/css/main.css',
    'sweetalert2/dist/sweetalert2.min.css'
  ],

  postcss: {
    plugins: {
      '@tailwindcss/postcss': {},
      autoprefixer: {}
    }
  },

  colorMode: {
    classSuffix: '',
    fallback: 'light',
    preference: 'light'
  }

})