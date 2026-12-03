import { useState } from 'react'
import type { ChangeEvent, FC, ReactNode } from 'react'
import { Button, Card, Input, Typography } from 'antd'
import { useApi } from '@hooks/useApi'
import { useApiMutation } from '@hooks/useApiMutation'
import { useNotification } from '@hooks/useNotification'

const MIN_TEXT_LENGTH = 20
const MAX_TEXT_LENGTH = 1200
const PREVIEW_VALUES = 8

export const EmbeddingPanel: FC = (): ReactNode => {
  const { createEmbedding } = useApi()
  const [text, setText] = useState('')
  const create = useApiMutation(createEmbedding)
  const notification = useNotification()

  const canSubmit =
    text.length >= MIN_TEXT_LENGTH &&
    text.length <= MAX_TEXT_LENGTH &&
    !create.isPending

  const handleSubmit = (): void => {
    create.mutate({ text })
  }

  const result = create.data

  const handleCopy = async (): Promise<void> => {
    if (!result) {
      return
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(result.embedding))
      notification.success({
        title: 'Embedding copied',
        description: 'The full vector JSON is on the clipboard.',
      })
    } catch {
      notification.error({
        title: 'Copy failed',
        description: 'The clipboard is not available.',
      })
    }
  }

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <Input.TextArea
        aria-label="Text to embed"
        rows={4}
        maxLength={MAX_TEXT_LENGTH}
        showCount
        placeholder="Enter text to embed (20-1200 characters)"
        value={text}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>): void => {
          setText(event.target.value)
        }}
      />
      <Button
        type="primary"
        className="self-start"
        disabled={!canSubmit}
        loading={create.isPending}
        onClick={handleSubmit}
      >
        Create embedding
      </Button>
      {result ? (
        <Card title="Embedding" data-testid="embedding-card">
          <div className="flex flex-col gap-2">
            <Typography.Text>
              Dimensions: {result.embedding.length}
            </Typography.Text>
            <Typography.Text>Used tokens: {result.usedTokens}</Typography.Text>
            <Typography.Text code data-testid="embedding-preview">
              {result.embedding.slice(0, PREVIEW_VALUES).join(', ')}
              {result.embedding.length > PREVIEW_VALUES ? ' …' : ''}
            </Typography.Text>
            <Button
              className="self-start"
              onClick={(): void => {
                void handleCopy()
              }}
            >
              Copy JSON
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  )
}
