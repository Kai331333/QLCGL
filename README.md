# DDM Portfolio Web

React + TypeScript + Tailwind CSS + shadcn/ui structural prototype for Portfolio Home IA.

## Run

```bash
cd web
npm install
npm run dev
```

Open `http://127.0.0.1:5173/`.

## Architecture

- Shared dataset: `src/data/projects.ts`
- Portfolio views: lifecycle / stage-board / timeline / list
- Shared Inspector Sheet for project/stage selection
- Drill-down routes:
  - `/` Portfolio
  - `/projects/:projectId` Project workspace (skeleton)
  - `/projects/:projectId/stages/:stageId` Stage workspace (skeleton)
  - `/projects/:projectId/stages/:stageId/objects/:objectId` Work object (skeleton)
