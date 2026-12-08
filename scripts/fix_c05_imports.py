from pathlib import Path

root = Path(r"C:\Users\PAKEX\projects\DDM-web-AI\web\src\concepts\concept05")
updated = []
for f in root.rglob("*"):
    if f.suffix not in {".ts", ".tsx"}:
        continue
    # Skip the provider itself for aggressive renames of usePortfolio → after import rewrite
    c = f.read_text(encoding="utf-8")
    orig = c

    c = c.replace(
        "import { usePortfolio, type ListSortKey } from '@/state/portfolio-context'",
        "import { useConcept05 } from '@/concepts/concept05/Concept05Provider'\nimport type { ListSortKey } from '@/state/portfolio-context'",
    )
    c = c.replace(
        "from '@/state/portfolio-context'",
        "from '@/concepts/concept05/Concept05Provider'",
    )
    c = c.replace("from '../Command04Context'", "from '../Concept05HomeNavContext'")
    c = c.replace("from './Command04Context'", "from './Concept05HomeNavContext'")
    c = c.replace("from '../../views/ExpandableGanttView'", "from './views/ExpandableGanttView'")
    c = c.replace("from '../../views/PortfolioLifecycleView'", "from './views/PortfolioLifecycleView'")
    c = c.replace("from '../../views/ProjectLandscapeCanvas'", "from './views/ProjectLandscapeCanvas'")
    c = c.replace("from '../../views/ProjectListView'", "from './views/ProjectListView'")
    c = c.replace("from '../../views/StageBoardView'", "from './views/StageBoardView'")
    c = c.replace("from '../../UpcomingMilestoneRail'", "from './UpcomingMilestoneRail'")
    c = c.replace("/projects/", "/concept-05/projects/")
    c = c.replace("/concept-05/concept-05/projects/", "/concept-05/projects/")
    c = c.replace("usePortfolio", "useConcept05")

    # Restore accidental renames inside Concept05Provider file name comments etc.
    if f.name == "Concept05Provider.tsx":
        c = orig  # never rewrite provider via this pass
        continue

    if c != orig:
        f.write_text(c, encoding="utf-8")
        updated.append(str(f.relative_to(root)))

print(f"updated {len(updated)}")
for u in updated:
    print(u)
