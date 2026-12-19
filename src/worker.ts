// workspace.list / open / rename はパネルから呼べないので、workerが代わりに呼ぶ
import type { OrcaWorkerApi } from 'orca/worker'
import { parseName, withPriority } from './priority.ts'

export default function activate(orca: OrcaWorkerApi): void {
  orca.panels.handle('workspaces.list', async () => {
    const { workspaces } = await orca.host.call('workspace.list')
    return workspaces.map((ws) => ({
      id: ws.id,
      ...parseName(ws.name),
      project: ws.project ?? null,
      branch: ws.branch
    }))
  })

  orca.panels.handle('workspaces.open', async ({ id }) => {
    await orca.host.call('workspace.open', { workspaceId: id })
    return null
  })

  orca.panels.handle('workspaces.setPriority', async ({ id, priority }) => {
    // サイドバーで手で改名されているかもしれないので、今の名前を取り直す
    const { workspaces } = await orca.host.call('workspace.list')
    const current = workspaces.find((ws) => ws.id === id)
    if (!current) throw new Error('This workspace no longer exists')
    const name = withPriority(current.name, priority)
    if (name !== current.name) {
      await orca.host.call('workspace.rename', { workspaceId: id, name })
    }
    return null
  })
}
