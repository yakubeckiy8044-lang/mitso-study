import { homeTitle, homeIntro, subjectCopy, topicCopy } from './src/pages/searchCopy'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseSubjects, toPlain } from './src/data/parse'
import { renderMarkdown } from './src/lib/markdown'
import { itemPath, subjectPath } from './src/lib/paths'
import { catalogue } from './src/pages/SubjectGrid'

const origin = 'https://mitso-study.netlify.app'
const escapeHtml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const link = (path: string, label: string) => `<a href="${path}/">${escapeHtml(label)}</a>`
const list = (links: string[]) => `<ul>${links.map((a) => `<li>${a}</li>`).join('')}</ul>`

export function generatePages(out: string) {
  const subjects = parseSubjects(readdirSync('content').filter((name) => name.endsWith('.json')).map((file) => ({
    file, data: JSON.parse(readFileSync(join('content', file), 'utf8')),
  })))
  const { courses, sections, math } = catalogue(subjects)
  const template = readFileSync(join(out, 'index.html'), 'utf8')
  const urls = new Set<string>()

  function page(path: string, title: string, description: string, body: string, type: string) {
    const url = origin + path + '/'
    if (urls.has(url) || !/^[a-zA-Z0-9/_-]*$/.test(path)) throw new Error('Invalid page path ' + path)
    urls.add(url)
    const heading = title + ' — MITSO Study'
    const summary = description.replace(/\s+/g, ' ').trim().slice(0, 180)
    const schema = {
      '@context': 'https://schema.org', '@type': type, name: title, url,
      description: summary, inLanguage: 'ru',
      ...(type === 'LearningResource' && { isAccessibleForFree: true }),
    }
    const meta = `<base href="/">
    <title>${escapeHtml(heading)}</title>
    <link rel="canonical" href="${url}">
    <meta name="description" content="${escapeHtml(summary)}">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${escapeHtml(heading)}">
    <meta property="og:description" content="${escapeHtml(summary)}">
    <meta property="og:type" content="website">
    <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`
    const html = template
      .replace(/<title>[\s\S]*?<meta property="og:type"[^>]*>/, () => meta)
      .replace('<div id="root"></div>', () => `<div id="root"><main class="page"><h1>${escapeHtml(title)}</h1>${body}</main></div>`)
    const dir = join(out, path)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'index.html'), html)
  }

  const subjectList = list(courses.map((s) => link(subjectPath(s.id), s.title) + ' — ' + escapeHtml(subjectCopy(s).description)))
  const intro = homeIntro
  page('', homeTitle, intro, `<p>${intro}</p>${link('/learn', 'Все предметы')}${subjectList}`, 'WebSite')
  page('/learn', 'Предметы МИТСО', 'Каталог учебных материалов МИТСО по предметам. Выберите дисциплину для подготовки к сессии.', subjectList, 'CollectionPage')
  if (sections.length) {
    page(subjectPath(math.id), subjectCopy(math).title, subjectCopy(math).description, list(sections.map((s) => link(subjectPath(s.id), s.title))), 'CollectionPage')
  }
  for (const subject of subjects) {
    const path = subjectPath(subject.id)
    const topics = subject.items.map((item) => link(itemPath(subject.id, item.id), item.title))
    const { title, description } = subjectCopy(subject)
    page(path, title, description, `<p>${escapeHtml(description)}</p>${list(topics)}`, 'CollectionPage')
    for (const item of subject.items) {
      const plain = item.search || toPlain(item.body || '') || item.title
      const content = item.kind === 'pages'
        ? item.pages!.map((src, i) => `<img loading="lazy" src="${escapeHtml(src)}" alt="${escapeHtml(item.title)}, стр. ${i + 1}">`).join('')
        : renderMarkdown(item.body!)
      const body = `${link(path, subject.title)}<article class="prose">${content}</article>`
      const meta = topicCopy(subject, item, plain)
      page(itemPath(subject.id, item.id), meta.title, meta.description, body, 'LearningResource')
    }
  }
  const entries = Array.from(urls, (url) => `  <url><loc>${url}</loc></url>`).join('\n')
  writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>\n`)
  // Only application screens need a fallback. Unknown lesson URLs should return 404.
  const app = template.replace('<head>', '<head><base href="/"><meta name="robots" content="noindex">')
  writeFileSync(join(out, 'app.html'), app)
  const screens = ['study', 'exam', 'favorites', 'settings', 'feedback', 'search']
  const routes = [...screens, 'study/:sid', 'exam/:sid']
  writeFileSync(join(out, '_redirects'), routes.map((route) => `/learn/${route} /app.html 200\n`).join(''))
}
