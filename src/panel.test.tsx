// `orca plugin test .` で動く
import { assert, hostError, mockHost, mount, test, type TestPanel } from 'orca/testing'
import * as panel from './panel'
import type { Priority } from './priority'
import type { Workspace } from './protocol'

const ws = (id: string, name: string, priority: Priority = 'none'): Workspace => ({
  id,
  name,
  priority,
  project: 'app',
  branch: name
})
const names = (view: TestPanel) =>
  view.findAll({ type: 'Select' }).map((el) => el.label?.replace('Priority of ', ''))

test('sorts by priority, then name, and asks the worker to change it', async () => {
  let list = [ws('1', 'beta'), ws('2', 'alpha'), ws('3', 'gamma', 'high')]
  const host = mockHost({
    requests: {
      'workspaces.list': () => list,
      'workspaces.setPriority': ({ id, priority }) => {
        list = list.map((item) => (item.id === id ? { ...item, priority } : item))
        return null
      }
    }
  })
  const view = await mount(panel, { host })
  assert.deepEqual(names(view), ['gamma', 'alpha', 'beta'])

  await view.select({ label: 'Priority of beta' }, 'medium')
  assert.equal(list[0].priority, 'medium')
  assert.deepEqual(names(view), ['gamma', 'beta', 'alpha'])
  assert.deepEqual(view.errors, [])
  assert.deepEqual(view.refusals, [])
  await view.unmount()
})

test('shows the error and goes back when the rename fails', async () => {
  const host = mockHost({
    requests: {
      'workspaces.list': () => [ws('1', 'beta')],
      'workspaces.setPriority': () => {
        throw hostError('action_failed', 'rename refused')
      }
    }
  })
  const view = await mount(panel, { host })
  await view.select({ label: 'Priority of beta' }, 'high')
  assert.ok(view.find({ text: /rename refused/ }))
  assert.equal(view.find({ type: 'Select' })?.props.value, 'none')
  await view.unmount()
})

test('opens a workspace and reloads when one is created', async () => {
  let list = [ws('1', 'beta')]
  const opened: string[] = []
  const host = mockHost({
    requests: {
      'workspaces.list': () => list,
      'workspaces.open': ({ id }) => {
        opened.push(id)
        return null
      }
    }
  })
  const view = await mount(panel, { host })
  await view.press({ role: 'button', text: 'beta' })
  assert.deepEqual(opened, ['1'])

  list = [...list, ws('2', 'alpha')]
  await view.emit('workspace.created', {
    workspaceId: '2',
    kind: 'worktree',
    path: '/tmp/alpha',
    branch: 'alpha'
  })
  assert.deepEqual(names(view), ['alpha', 'beta'])
  assert.deepEqual(view.refusals, [])
  await view.unmount()
})
