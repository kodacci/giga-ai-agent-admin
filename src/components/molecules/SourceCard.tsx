import { useState } from 'react'
import type { FC, ReactNode } from 'react'
import { Button, Card, Popconfirm, Progress, Tag, Typography } from 'antd'
import type { SourceWithTagsDto } from '@api/sources'
import { useApi } from '@hooks/useApi'
import { useApiMutation } from '@hooks/useApiMutation'
import { useApiQuery } from '@hooks/useApiQuery'

const POLL_INTERVAL_MS = 2000

export const toProgressPercent = (progress: number): number =>
  Math.min(100, Math.max(0, Math.round(progress)))

export const SourceCard: FC<{
  source: SourceWithTagsDto
  selectedTags?: string[]
  onTagToggle?: (tag: string) => void
}> = ({ source, selectedTags = [], onTagToggle }): ReactNode => {
  const { enqueueRecalculation, getRecalculationTask } = useApi()
  const [taskId, setTaskId] = useState<number | null>(null)

  const enqueue = useApiMutation({
    ...enqueueRecalculation,
    onSuccess: (response): void => {
      setTaskId(response.taskId)
    },
  })

  const task = useApiQuery({
    ...getRecalculationTask(taskId ?? 0),
    enabled: taskId !== null,
    refetchInterval: (query): number | false =>
      query.state.data?.status === 'STARTED' ? POLL_INTERVAL_MS : false,
  })

  const title = source.name ?? `Source ${source.id ?? 'unknown'}`
  const tags = source.tags ?? []
  const canRecalculate = source.id != null
  const taskStatus = task.data?.status
  const isRunning =
    enqueue.isPending ||
    (taskId !== null && taskStatus !== 'SUCCESS' && taskStatus !== 'ERROR')

  const handleConfirm = (): void => {
    if (source.id == null) {
      return
    }
    enqueue.mutate({ sourceId: source.id })
  }

  return (
    <Card
      data-testid="source-card"
      className="flex h-full flex-col"
      styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column' } }}
    >
      <div className="flex flex-1 flex-col gap-2">
        <Typography.Paragraph
          strong
          ellipsis={{ rows: 2, tooltip: title }}
          className="mb-0"
        >
          {title}
        </Typography.Paragraph>
        {source.description ? (
          <Typography.Paragraph
            type="secondary"
            ellipsis={{ rows: 3, tooltip: source.description }}
            className="mb-0"
          >
            {source.description}
          </Typography.Paragraph>
        ) : null}
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {tags.map((tag): ReactNode => (
              <Tag
                key={tag}
                {...(selectedTags.indexOf(tag) !== -1
                  ? { color: 'processing' }
                  : {})}
                {...(onTagToggle
                  ? {
                      className: 'cursor-pointer',
                      onClick: (): void => {
                        onTagToggle(tag)
                      },
                    }
                  : {})}
              >
                {tag}
              </Tag>
            ))}
          </div>
        ) : null}
        <div className="mt-auto flex flex-col gap-2">
          {isRunning ? (
            <Progress
              percent={toProgressPercent(
                enqueue.isPending ? 0 : (task.data?.progress ?? 0)
              )}
              size="small"
              status="active"
            />
          ) : null}
          {!isRunning && taskStatus === 'SUCCESS' ? (
            <Typography.Text type="success">
              Recalculation complete
            </Typography.Text>
          ) : null}
          {!isRunning && taskStatus === 'ERROR' ? (
            <Typography.Text type="danger">
              Recalculation failed
            </Typography.Text>
          ) : null}
          <Popconfirm
            title="Recalculate embeddings?"
            description={`"${title}" will be re-embedded. This may take a while.`}
            okText="Recalculate"
            cancelText="Cancel"
            onConfirm={handleConfirm}
            disabled={!canRecalculate || isRunning}
          >
            <Button
              disabled={!canRecalculate || isRunning}
              loading={enqueue.isPending}
              block
            >
              Recalculate embeddings
            </Button>
          </Popconfirm>
        </div>
      </div>
    </Card>
  )
}
