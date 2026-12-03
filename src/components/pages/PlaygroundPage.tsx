import type { FC, ReactNode } from 'react'
import { Tabs } from 'antd'
import { AskPanel } from '@components/molecules/AskPanel'
import { EmbeddingPanel } from '@components/molecules/EmbeddingPanel'

export const PlaygroundPage: FC = (): ReactNode => (
  <Tabs
    defaultActiveKey="ask"
    items={[
      { key: 'ask', label: 'Ask the model', children: <AskPanel /> },
      {
        key: 'embedding',
        label: 'Create embedding',
        children: <EmbeddingPanel />,
      },
    ]}
  />
)
