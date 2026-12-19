import {
  atom,
  Box,
  Button,
  Callout,
  Heading,
  IconButton,
  on,
  plugin,
  read,
  Row,
  Select,
  set,
  Spinner,
  Stack,
  Text,
  update,
  type PanelContext
} from 'orca'
import { levelOf, LEVELS, sortByPriority, type Priority } from './priority'
import type { Workspace } from './protocol'

// ワークスペースの一覧を入れておく箱（nullは読み込み中）
const workspaces = atom<Workspace[] | null>(null)
const error = atom<string | null>(null)

async function run(action: () => Promise<void>) {
  try {
    await action()
    set(error, null)
  } catch (e) {
    set(error, e instanceof Error ? e.message : String(e))
  }
}

// workerに一覧をもらって、箱に入れる
const refresh = () =>
  run(async () => set(workspaces, await plugin.request('workspaces.list')))

const open = (id: string) =>
  run(async () => {
    await plugin.request('workspaces.open', { id })
  })

// 先に画面を変えてから改名する。失敗しても最後に取り直すので、画面は実際の名前に戻る
const setPriority = (id: string, priority: Priority) =>
  run(async () => {
    update(workspaces, (list) => list && list.map((ws) => (ws.id === id ? { ...ws, priority } : ws)))
    try {
      await plugin.request('workspaces.setPriority', { id, priority })
    } finally {
      set(workspaces, await plugin.request('workspaces.list'))
    }
  })

// パネルが開いたときに1回だけ動く
export function setup(ctx: PanelContext) {
  // ワークツリーが増えたり減ったりしたら、一覧を取り直す
  ctx.subscriptions.push(on('workspace.created', refresh), on('workspace.removed', refresh))
  void refresh()
}

function WorkspaceRow({ ws }: { ws: Workspace }) {
  const level = levelOf(ws.priority)
  const detail = [ws.project, ws.branch?.replace('refs/heads/', '')].filter(Boolean).join(' · ')
  return (
    <Box
      direction="row"
      align="center"
      justify="between"
      gap="sm"
      padding="xs"
      radius="md"
      border={level.tone}
      background={level.value === 'none' ? 'none' : level.tone}
    >
      <Box grow minWidth={0}>
        <Button variant="ghost" size="sm" onPress={() => open(ws.id)}>
          {ws.name}
        </Button>
        {detail && (
          <Box paddingX="sm">
            <Text muted size="xs" truncate>
              {detail}
            </Text>
          </Box>
        )}
      </Box>
      <Box width={104} shrink={false}>
        <Select
          label={`Priority of ${ws.name}`}
          labelHidden
          value={level.value}
          options={LEVELS.map(({ value, label }) => ({ value, label }))}
          onChange={(value) => setPriority(ws.id, value as Priority)}
        />
      </Box>
    </Box>
  )
}

// 画面
export default function Panel() {
  const list = read(workspaces)
  const message = read(error)
  return (
    <Stack gap="sm">
      <Row justify="between">
        <Heading>Priority</Heading>
        <IconButton icon="refresh" label="Refresh" variant="ghost" size="sm" onPress={refresh} />
      </Row>
      {message && <Callout tone="danger">{message}</Callout>}
      {list === null && !message && <Spinner label="Loading workspaces" />}
      {list?.length === 0 && (
        <Text muted size="xs">
          No workspaces
        </Text>
      )}
      {list && sortByPriority(list).map((ws) => <WorkspaceRow key={ws.id} ws={ws} />)}
    </Stack>
  )
}
