import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('src/concepts/concept05')

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(p)
  }
  return out
}

const updated = []
for (const file of walk(root)) {
  if (path.basename(file) === 'Concept05Provider.tsx') continue
  let c = fs.readFileSync(file, 'utf8')
  const orig = c

  c = c.replace(
    "import { usePortfolio, type ListSortKey } from '@/state/portfolio-context'",
    "import { useConcept05 } from '@/concepts/concept05/Concept05Provider'\nimport type { ListSortKey } from '@/state/portfolio-context'",
  )
  c = c.replace("from '@/state/portfolio-context'", "from '@/concepts/concept05/Concept05Provider'")
  c = c.replace("from '../Command04Context'", "from '../Concept05HomeNavContext'")
  c = c.replace("from './Command04Context'", "from './Concept05HomeNavContext'")
  c = c.replace("from '../../views/ExpandableGanttView'", "from './views/ExpandableGanttView'")
  c = c.replace("from '../../views/PortfolioLifecycleView'", "from './views/PortfolioLifecycleView'")
  c = c.replace("from '../../views/ProjectLandscapeCanvas'", "from './views/ProjectLandscapeCanvas'")
  c = c.replace("from '../../views/ProjectListView'", "from './views/ProjectListView'")
  c = c.replace("from '../../views/StageBoardView'", "from './views/StageBoardView'")
  c = c.replace("from '../../UpcomingMilestoneRail'", "from './UpcomingMilestoneRail'")
  c = c.replaceAll('/projects/', '/concept-05/projects/')
  c = c.replaceAll('/concept-05/concept-05/projects/', '/concept-05/projects/')
  c = c.replaceAll('usePortfolio', 'useConcept05')

  if (c !== orig) {
    fs.writeFileSync(file, c)
    updated.push(path.relative(root, file))
  }
}

console.log(`updated ${updated.length}`)
for (const u of updated) console.log(u)
