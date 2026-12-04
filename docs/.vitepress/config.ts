import { existsSync, readFileSync } from 'node:fs'
import { type DefaultTheme, defineConfig, postcssIsolateStyles } from 'vitepress'
import brand from '../../brand.json'
import pages from './pages.json'

/**
 * Sidebar of the generated API reference (docs/scripts/api.mjs, run before
 * `dev` and `build`). Empty when the reference has not been generated.
 */
function apiSidebar(): DefaultTheme.SidebarItem[] {
  const file = new URL('../api/typedoc-sidebar.json', import.meta.url)
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
}

type Lang = 'en' | 'uz' | 'ru'

/** Text of the navigation and of VitePress's own UI, per language. */
const text = {
  en: {
    guide: 'Guide',
    recipes: 'Recipes',
    api: 'API',
    releases: 'Releases',
    packages: 'Packages',
    pages: {
      'getting-started': 'Getting started',
      concepts: 'Core concepts',
      'basic-and-advanced': 'Basic and advanced',
      saving: 'Saving and loading',
      ssr: 'Server-side rendering',
      frameworks: 'Other frameworks',
      element: 'Web component',
      security: 'Security',
      accessibility: 'Accessibility',
      kit: 'Default kit',
      'headless-ui': 'Headless UI',
      ai: 'Working with AI',
      'whats-new': 'What’s new',
      stability: 'Stability',
      'upgrade-1': 'Upgrading to 1.0',
      'upload-s3': 'Image uploads to S3',
      mentions: 'Mentions from your backend',
      'image-size': 'Image sizes',
      video: 'Videos',
      'custom-blocks': 'Custom blocks',
      'custom-extension': 'Your own extension',
      'custom-toolbar': 'Your own toolbar',
      'existing-html': 'Moving existing HTML',
    },
  },
  uz: {
    guide: "Qo'llanma",
    recipes: 'Retseptlar',
    api: 'API',
    releases: 'Relizlar',
    packages: 'Paketlar',
    pages: {
      'getting-started': 'Boshlash',
      concepts: 'Asosiy tushunchalar',
      'basic-and-advanced': 'Oddiy va kengaytirilgan',
      saving: 'Saqlash va yuklash',
      ssr: 'Serverda render qilish',
      frameworks: "Boshqa framework'lar",
      element: 'Web komponent',
      security: 'Xavfsizlik',
      accessibility: 'Qulaylik (accessibility)',
      kit: 'Standart kit',
      'headless-ui': 'Headless UI',
      ai: 'AI bilan ishlash',
      'whats-new': 'Nima yangi',
      stability: 'Barqarorlik',
      'upgrade-1': "1.0 ga o'tish",
      'upload-s3': "Rasmlarni S3'ga yuklash",
      mentions: "Backend'ingizdan mention'lar",
      'image-size': "Rasm o'lchami",
      video: 'Video',
      'custom-blocks': 'Maxsus bloklar',
      'custom-extension': "O'z extension'ingiz",
      'custom-toolbar': "O'z toolbar'ingiz",
      'existing-html': "Mavjud HTML'ni ko'chirish",
    },
  },
  ru: {
    guide: 'Руководство',
    recipes: 'Рецепты',
    api: 'API',
    releases: 'Релизы',
    packages: 'Пакеты',
    pages: {
      'getting-started': 'Начало работы',
      concepts: 'Основные понятия',
      'basic-and-advanced': 'Базовые и расширенные возможности',
      saving: 'Сохранение и загрузка',
      ssr: 'Рендеринг на сервере',
      frameworks: 'Другие фреймворки',
      element: 'Веб-компонент',
      security: 'Безопасность',
      accessibility: 'Доступность',
      kit: 'Kit по умолчанию',
      'headless-ui': 'Headless UI',
      ai: 'Работа с AI',
      'whats-new': 'Что нового',
      stability: 'Стабильность',
      'upgrade-1': 'Переход на 1.0',
      'upload-s3': 'Загрузка изображений в S3',
      mentions: "Mention'ы с вашего бэкенда",
      'image-size': 'Размер изображений',
      video: 'Видео',
      'custom-blocks': 'Свои блоки',
      'custom-extension': 'Собственный extension',
      'custom-toolbar': 'Собственный toolbar',
      'existing-html': 'Перенос существующего HTML',
    },
  },
} satisfies Record<Lang, unknown>

// Page order, shared with docs/scripts/llms.mjs.
const { guide: guidePages, recipes: recipePages } = pages as {
  guide: (keyof typeof text.en.pages)[]
  recipes: (keyof typeof text.en.pages)[]
}

/** The English site also shows the reference, under /api/; it is English only. */
function withApi(lang: Lang, sidebar: DefaultTheme.SidebarItem[]): DefaultTheme.Sidebar {
  if (lang !== 'en') return sidebar
  return {
    '/api/': [
      { text: text.en.api, items: [{ text: text.en.packages, link: '/api/' }] },
      ...apiSidebar(),
    ],
    '/': sidebar,
  }
}

function themeFor(lang: Lang): DefaultTheme.Config {
  const t = text[lang]
  const base = lang === 'en' ? '' : `/${lang}`
  return {
    footer: footer[lang],
    nav: [
      { text: t.guide, link: `${base}/guide/getting-started` },
      { text: t.recipes, link: `${base}/recipes/upload-s3` },
      { text: t.api, link: `${base}/api/` },
      { text: t.releases, link: `${base}/releases` },
    ],
    sidebar: withApi(lang, [
      {
        text: t.guide,
        items: guidePages.map((page) => ({ text: t.pages[page], link: `${base}/guide/${page}` })),
      },
      {
        text: t.recipes,
        items: recipePages.map((page) => ({
          text: t.pages[page],
          link: `${base}/recipes/${page}`,
        })),
      },
      { text: t.api, items: [{ text: t.packages, link: `${base}/api/` }] },
    ]),
  }
}

const author = '<a href="https://github.com/mfs1011">Ma\'ruf Sheraliyev</a>'

/** Footer: who made it, and the licence. */
const footer: Record<Lang, DefaultTheme.Footer> = {
  en: { message: `Created by ${author}`, copyright: 'Released under the MIT License.' },
  uz: { message: `Muallif: ${author}`, copyright: 'MIT litsenziyasi ostida tarqatiladi.' },
  ru: { message: `Автор: ${author}`, copyright: 'Распространяется по лицензии MIT.' },
}

/** VitePress's built-in labels; English is its default. */
const uiText: Record<Exclude<Lang, 'en'>, DefaultTheme.Config> = {
  uz: {
    outline: { level: [2, 3], label: 'Shu sahifada' },
    docFooter: { prev: 'Oldingi sahifa', next: 'Keyingi sahifa' },
    darkModeSwitchLabel: "Ko'rinish",
    lightModeSwitchTitle: "Yorug' rejimga o'tish",
    darkModeSwitchTitle: "Qorong'i rejimga o'tish",
    sidebarMenuLabel: 'Menyu',
    returnToTopLabel: 'Yuqoriga',
    langMenuLabel: "Tilni o'zgartirish",
    notFound: {
      title: 'SAHIFA TOPILMADI',
      quote: "Bu manzilda sahifa yo'q.",
      linkText: 'Bosh sahifaga',
    },
  },
  ru: {
    outline: { level: [2, 3], label: 'На этой странице' },
    docFooter: { prev: 'Предыдущая страница', next: 'Следующая страница' },
    darkModeSwitchLabel: 'Оформление',
    lightModeSwitchTitle: 'Светлая тема',
    darkModeSwitchTitle: 'Тёмная тема',
    sidebarMenuLabel: 'Меню',
    returnToTopLabel: 'Наверх',
    langMenuLabel: 'Сменить язык',
    notFound: {
      title: 'СТРАНИЦА НЕ НАЙДЕНА',
      quote: 'По этому адресу ничего нет.',
      linkText: 'На главную',
    },
  },
}

export default defineConfig({
  // The project's name: brand.json (see scripts/rebrand.mjs).
  title: brand.name,
  cleanUrls: true,
  // Icons and the social card (files in docs/public).
  head: [
    ['link', { rel: 'icon', href: '/favicon.ico', sizes: '48x48' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }],
    ['link', { rel: 'manifest', href: '/site.webmanifest' }],
    ['meta', { name: 'theme-color', content: '#12666f' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: brand.name }],
    ['meta', { property: 'og:image', content: `${brand.docs}/og-image.png` }],
    ['meta', { name: 'twitter:card', content: 'summary' }],
  ],
  lastUpdated: false,
  locales: {
    root: {
      label: 'English',
      lang: 'en',
      description:
        'A framework-agnostic, headless, accessible rich text editor built on ProseMirror.',
      themeConfig: themeFor('en'),
    },
    uz: {
      label: "O'zbekcha",
      lang: 'uz',
      description:
        "ProseMirror asosidagi, framework'ga bog'liq bo'lmagan, headless va accessible rich text editor.",
      themeConfig: { ...themeFor('uz'), ...uiText.uz },
    },
    ru: {
      label: 'Русский',
      lang: 'ru',
      description:
        'Доступный headless-редактор форматированного текста на ProseMirror, не привязанный к фреймворку.',
      themeConfig: { ...themeFor('ru'), ...uiText.ru },
    },
  },
  themeConfig: {
    // The logo has the name in it, so the text title is hidden.
    logo: { light: '/logo-light.png', dark: '/logo-dark.png', alt: brand.name },
    siteTitle: false,
    outline: [2, 3],
    socialLinks: [
      {
        icon: 'github',
        link: `https://github.com/${brand.repository}`,
        ariaLabel: `${brand.name} on GitHub`,
      },
    ],
    search: {
      provider: 'local',
      options: {
        locales: {
          uz: {
            translations: {
              button: { buttonText: 'Qidirish', buttonAriaLabel: 'Qidirish' },
              modal: {
                displayDetails: "Batafsil ro'yxat",
                resetButtonTitle: 'Tozalash',
                backButtonTitle: 'Yopish',
                noResultsText: 'Hech narsa topilmadi',
                footer: {
                  selectText: 'tanlash',
                  navigateText: "o'tish",
                  closeText: 'yopish',
                },
              },
            },
          },
          ru: {
            translations: {
              button: { buttonText: 'Поиск', buttonAriaLabel: 'Поиск' },
              modal: {
                displayDetails: 'Подробный список',
                resetButtonTitle: 'Сбросить',
                backButtonTitle: 'Закрыть',
                noResultsText: 'Ничего не найдено',
                footer: {
                  selectText: 'выбрать',
                  navigateText: 'перейти',
                  closeText: 'закрыть',
                },
              },
            },
          },
        },
      },
    },
  },
  vite: {
    // Use the workspace packages' TypeScript sources, like the examples do.
    resolve: { conditions: ['@writeon/source'] },
    ssr: { noExternal: [/^@writeon\//] },
    // Keep VitePress's article styles (.vp-doc) out of the live editor (.vp-raw),
    // so the demo looks exactly like the kit does in an app. Applies to builds
    // (and `vitepress preview`); `vitepress dev` still shows the leak.
    css: { postcss: { plugins: [postcssIsolateStyles({ includeFiles: [/vp-doc\.css/] })] } },
  },
})
