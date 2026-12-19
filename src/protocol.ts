// パネルとworkerの間の「約束」。両方がこの型を見る
import type { Priority } from './priority'

export type Workspace = {
  id: string
  /** 優先度の番号を外した名前 */
  name: string
  priority: Priority
  project: string | null
  branch: string | null
}

declare module 'orca' {
  interface PluginRequests {
    'workspaces.list': { output: Workspace[] }
    'workspaces.open': { input: { id: string } }
    /** 表示名の先頭の番号を付け替える */
    'workspaces.setPriority': { input: { id: string; priority: Priority } }
  }
}
