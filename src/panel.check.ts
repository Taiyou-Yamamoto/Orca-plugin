// `orca plugin check` / `orca plugin shot --scenario` で描画する場面
import { defineCheck } from 'orca/testing'

const row = (id: string, name: string) => ({
  id,
  kind: 'worktree',
  name,
  project: 'Orca-plugin',
  path: `/tmp/${id}`,
  branch: `refs/heads/${name}`,
  hostId: 'local'
})

export default defineCheck({
  empty: { results: { 'workspace.list': { workspaces: [], truncated: false } } },
  sorted: {
    results: {
      'workspace.list': {
        workspaces: [
          row('a', 'docs'),
          row('b', '3 refactor'),
          row('c', '1 fix-login'),
          row('d', '2 a-very-long-workspace-name-that-does-not-fit')
        ],
        truncated: false
      }
    }
  }
})
