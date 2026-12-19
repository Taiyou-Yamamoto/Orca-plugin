import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { parseName, withPriority } from './priority'
import * as main from './worker'

const row = (id: string, name: string) => ({
  id,
  kind: 'worktree',
  name,
  path: `/tmp/${id}`,
  branch: 'docs',
  hostId: 'local'
})

test('reads and writes the priority number in a name', () => {
  assert.deepEqual(parseName('1 creat'), { priority: 'high', name: 'creat' })
  assert.deepEqual(parseName('10 creat'), { priority: 'none', name: '10 creat' })
  assert.deepEqual(parseName('1 '), { priority: 'none', name: '1 ' })
  assert.equal(withPriority('creat', 'high'), '1 creat')
  assert.equal(withPriority('1 creat', 'low'), '3 creat')
  assert.equal(withPriority('3 creat', 'none'), 'creat')
})

test('lists, opens and renames workspaces for the panel', async () => {
  const host = mockHost({
    results: {
      'workspace.list': { workspaces: [row('a', '1 docs')], truncated: false },
      'workspace.open': { opened: true },
      'workspace.rename': ({ name }: { name: string }) => ({ name })
    }
  })
  const worker = await mountWorker(main, { host })
  assert.deepEqual(await worker.request('workspaces.list'), [
    { id: 'a', name: 'docs', priority: 'high', project: null, branch: 'docs' }
  ])
  await worker.request('workspaces.open', { id: 'a' })
  assert.deepEqual(host.callsOf('workspace.open'), [{ workspaceId: 'a' }])

  await worker.request('workspaces.setPriority', { id: 'a', priority: 'high' })
  assert.deepEqual(host.callsOf('workspace.rename'), [])
  await worker.request('workspaces.setPriority', { id: 'a', priority: 'low' })
  assert.deepEqual(host.callsOf('workspace.rename'), [{ workspaceId: 'a', name: '3 docs' }])
  await assert.rejects(worker.request('workspaces.setPriority', { id: 'gone', priority: 'low' }))
  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})
