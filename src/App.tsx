import { Navigate, Route, Routes } from 'react-router-dom'
import { Command04UiProvider } from '@/components/portfolio/concepts/command04/Command04UiContext'
import { PortfolioHomePage } from '@/pages/PortfolioHomePage'
import { ProjectWorkspacePage } from '@/pages/ProjectWorkspacePage'
import { StageWorkspacePage } from '@/pages/StageWorkspacePage'
import { WorkObjectPage } from '@/pages/WorkObjectPage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { PortfolioProvider } from '@/state/portfolio-context'
import { Concept05HomePage } from '@/concepts/concept05/pages/Concept05HomePage'
import { Concept05PortfolioPage } from '@/concepts/concept05/pages/Concept05PortfolioPage'
import { Concept05ProjectWorkspacePage } from '@/concepts/concept05/pages/Concept05ProjectWorkspacePage'
import { PlatformModulePage } from '@/pages/PlatformModulePage'

export default function App() {
  return (
    <PortfolioProvider>
      <Command04UiProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/concept-05" replace />} />
          <Route path="/platform/:moduleId" element={<PlatformModulePage />} />
          <Route path="/portfolio" element={<PortfolioHomePage />} />
          <Route path="/projects/:projectId" element={<ProjectWorkspacePage />} />
          <Route path="/projects/:projectId/stages/:stageId" element={<StageWorkspacePage />} />
          <Route
            path="/projects/:projectId/stages/:stageId/objects/:objectId"
            element={<WorkObjectPage />}
          />
          <Route path="/concept-05" element={<Concept05HomePage />} />
          <Route path="/concept-05/projects" element={<Concept05PortfolioPage />} />
          <Route path="/concept-05/projects/:projectId" element={<Concept05ProjectWorkspacePage />} />
          <Route path="/projects" element={<PlaceholderPage />} />
          <Route path="/tasks" element={<PlaceholderPage />} />
          <Route path="/approvals" element={<PlaceholderPage />} />
          <Route path="/hospitals" element={<PlaceholderPage />} />
          <Route path="/docs" element={<PlaceholderPage />} />
          <Route path="/analytics" element={<PlaceholderPage />} />
          <Route path="/settings" element={<PlaceholderPage />} />
          <Route path="/help" element={<PlaceholderPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Command04UiProvider>
    </PortfolioProvider>
  )
}
