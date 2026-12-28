import { Link } from 'react-router-dom'
import { Bar, Cover } from '../components/Parts'
import { useStudy } from '../features/study'
import { useI18n } from '../i18n'
import { Icon, ICONS } from '../lib/icons'
import { subjectPath } from '../lib/paths'
import { subjectStats } from '../lib/stats'
import type { Subject } from '../types'

const mathIds = ['linear-algebra', 'math-analysis', 'math-practicum']

// Group only the catalogue. Entries keep their original subject and progress keys.
export function catalogue(subjects: Subject[]) {
  const sections = mathIds.flatMap((id) => subjects.filter((s) => s.id === id))
  const math: Subject = {
    schemaVersion: 2,
    id: 'higher-math',
    title: 'Высшая математика',
    description: 'Векторная алгебра и матрицы, математический анализ и практикум.',
    icon: 'calculator',
    groups: [],
    items: sections.flatMap((s) => s.items),
  }
  const courses = subjects.filter((s) => !sections.includes(s))
  if (sections.length) courses.splice(subjects.indexOf(sections[0]), 0, math)
  return { courses, math, sections }
}

export function SubjectGrid({ subjects }: { subjects: Subject[] }) {
  const { t, count } = useI18n()
  const study = useStudy()
  return (
    <div className="lx-grid">
      {subjects.map((s, i) => {
        const st = subjectStats(s, study.cards)
        const qa = s.items[0]?.kind === 'qa'
        return (
          <Link key={s.id} className="lx-card course" to={subjectPath(s.id)}>
            <Cover subject={s} index={i} label={t(qa ? 'kind.qa' : 'kind.lesson')} />
            <h2>{s.id === 'math-practicum' ? 'Практикум' : s.title}</h2>
            <div className="lx-meta">
              <span>
                <Icon d={ICONS.courses} />
                {count(qa ? 'plural.questions' : 'plural.topics', st.total)}
              </span>
              <b>{st.pct}%</b>
            </div>
            <Bar pct={st.pct} label={t('subj.progress', { done: st.known, total: st.total })} />
          </Link>
        )
      })}
    </div>
  )
}
