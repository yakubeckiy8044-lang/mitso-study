import { StrictMode, lazy, Suspense, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import '@fontsource-variable/onest'
import '@fontsource-variable/jetbrains-mono'
import './styles/base.css'
import './styles/learn.css'
import { I18nProvider } from './i18n'
import { DataProvider } from './data/store'
import { SvgDefs } from './components/Logo'
import { LearnShell } from './components/LearnShell'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import SubjectPage from './pages/Subject'
import ItemPage from './pages/ItemPage'
import SearchPage from './pages/SearchPage'
import Favorites from './pages/Favorites'
import NotFound from './pages/NotFound'

// Редко используемые страницы грузятся по требованию
const Study = lazy(() => import('./pages/Study'))
const Exam = lazy(() => import('./pages/Exam'))
const Settings = lazy(() => import('./pages/Settings'))
const Feedback = lazy(() => import('./pages/Feedback'))

const lazyPage = (el: React.ReactNode) => <Suspense fallback={null}>{el}</Suspense>

// GitHub Pages uses relative assets and hash routes under the repository prefix.
const cleanUrls = import.meta.env.PROD && import.meta.env.BASE_URL === '/'
const Router = cleanUrls ? BrowserRouter : HashRouter
if (cleanUrls && /^#\/learn(?:[/?]|$)/.test(location.hash)) {
  const legacy = new URL(location.hash.slice(1), location.origin)
  history.replaceState(null, '', legacy.pathname + legacy.search)
}

function PageMetadata() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    const url = new URL(pathname.replace(/\/?$/, '/'), location.origin)
    const indexable = ['/', '/learn/'].includes(url.pathname) || url.pathname.startsWith('/learn/s/')
    const robots = document.querySelector('meta[name="robots"]') ?? document.createElement('meta')
    if (indexable) {
      robots.remove()
    } else {
      robots.setAttribute('name', 'robots')
      robots.setAttribute('content', 'noindex')
      document.head.append(robots)
    }
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.createElement('link')
    if (canonical.href !== url.href) {
      document.querySelector('script[type="application/ld+json"]')?.remove()
      canonical.rel = 'canonical'
      canonical.href = url.href
      document.head.append(canonical)
    }
  }, [pathname])
  return null
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <DataProvider>
        <SvgDefs />
        <Router>
          {cleanUrls && <PageMetadata />}
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="learn" element={<LearnShell />}>
              <Route index element={<Dashboard />} />
              <Route path="s/:sid" element={<SubjectPage />} />
              <Route path="s/:sid/:iid" element={<ItemPage />} />
              <Route path="study" element={lazyPage(<Study />)} />
              <Route path="study/:sid" element={lazyPage(<Study />)} />
              <Route path="exam" element={lazyPage(<Exam />)} />
              <Route path="exam/:sid" element={lazyPage(<Exam />)} />
              <Route path="search" element={<SearchPage />} />
              <Route path="favorites" element={<Favorites />} />
              <Route path="settings" element={lazyPage(<Settings />)} />
              <Route path="feedback" element={lazyPage(<Feedback />)} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Router>
      </DataProvider>
    </I18nProvider>
  </StrictMode>,
)
