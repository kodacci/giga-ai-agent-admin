import { useMemo, useState } from 'react'
import type { ChangeEvent, FC, ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import {
  Alert,
  Button,
  Card,
  Input,
  Select,
  Skeleton,
  Switch,
  Typography,
} from 'antd'
import type { AskModelName } from '@api/aiAgent'
import { toAskModelOptions } from '@api/models'
import { useApi } from '@hooks/useApi'
import { useApiMutation } from '@hooks/useApiMutation'
import { useApiQuery } from '@hooks/useApiQuery'

export const AskPanel: FC = (): ReactNode => {
  const { listModels, askModel } = useApi()
  const { data, isLoading, isError, refetch } = useApiQuery(listModels)
  const options = useMemo(() => toAskModelOptions(data?.models ?? []), [data])
  const [selectedModel, setSelectedModel] = useState<AskModelName | null>(null)
  const model = selectedModel ?? options[0] ?? null
  const [prompt, setPrompt] = useState('')
  const [useEmbeddings, setUseEmbeddings] = useState(false)
  const ask = useApiMutation(askModel)

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading AI models">
        <Skeleton active paragraph={{ rows: 3 }} />
      </div>
    )
  }

  if (isError) {
    return (
      <Alert
        type="error"
        showIcon
        title="Failed to load AI models"
        description="The model list could not be retrieved from the backend."
        action={<Button onClick={(): void => void refetch()}>Retry</Button>}
      />
    )
  }

  if (options.length === 0) {
    return (
      <Typography.Text>
        No models are available for asking questions.
      </Typography.Text>
    )
  }

  const canSubmit = model !== null && prompt.trim().length > 0 && !ask.isPending

  const handleSubmit = (): void => {
    if (model === null) {
      return
    }
    ask.mutate({ model, prompt, useEmbeddings })
  }

  const usage = ask.data?.usage
  const precached = usage?.precachedPromptTokens ?? 0

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <Select<AskModelName>
          aria-label="Model"
          className="min-w-64"
          showSearch
          optionFilterProp="label"
          placeholder="Select a model"
          value={model}
          onChange={(value: AskModelName): void => {
            setSelectedModel(value)
          }}
          options={options.map((name) => ({ value: name, label: name }))}
        />
        <label className="flex items-center gap-2">
          <Switch
            checked={useEmbeddings}
            onChange={(checked: boolean): void => {
              setUseEmbeddings(checked)
            }}
          />
          Use knowledge base
        </label>
      </div>
      <Input.TextArea
        aria-label="Prompt"
        rows={4}
        placeholder="Ask the model a question"
        value={prompt}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>): void => {
          setPrompt(event.target.value)
        }}
      />
      <Button
        type="primary"
        className="self-start"
        disabled={!canSubmit}
        loading={ask.isPending}
        onClick={handleSubmit}
      >
        Ask
      </Button>
      {ask.data ? (
        <Card title="Answer" data-testid="answer-card">
          {ask.data.messages.map((message, index): ReactNode => (
            <div key={index} className="markdown-answer">
              <ReactMarkdown>{message}</ReactMarkdown>
            </div>
          ))}
          <Typography.Text type="secondary" data-testid="answer-usage">
            Tokens — prompt: {usage?.promptTokens ?? 0}, completion:{' '}
            {usage?.completionTokens ?? 0}, total: {usage?.totalTokens ?? 0}
            {precached > 0 ? `, precached: ${precached}` : ''}
          </Typography.Text>
        </Card>
      ) : null}
    </div>
  )
}
