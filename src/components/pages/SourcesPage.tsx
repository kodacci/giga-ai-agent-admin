import { useMemo, useState } from 'react'
import type { ChangeEvent, FC, ReactNode } from 'react'
import { Alert, Button, Input, Select, Skeleton, Typography } from 'antd'
import { useApi } from '@hooks/useApi'
import { useApiQuery } from '@hooks/useApiQuery'
import { SourceCard } from '@components/molecules/SourceCard'

export const SourcesPage: FC = (): ReactNode => {
  const { data, isLoading, isError, refetch } = useApiQuery(
    useApi().listSources
  )
  const [search, setSearch] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  const sources = useMemo(() => data?.sources ?? [], [data])
  const allTags = useMemo(() => {
    const distinct = new Set<string>()
    for (const source of sources) {
      for (const tag of source.tags ?? []) {
        distinct.add(tag)
      }
    }
    return Array.from(distinct).sort()
  }, [sources])
  const filteredSources = useMemo(() => {
    const query = search.trim().toLowerCase()
    return sources.filter((source) => {
      const matchesText =
        !query ||
        (source.name ?? '').toLowerCase().includes(query) ||
        (source.tags ?? []).some((tag) => tag.toLowerCase().includes(query))
      const matchesTags =
        selectedTags.length === 0 ||
        (source.tags ?? []).some((tag) => selectedTags.indexOf(tag) !== -1)
      return matchesText && matchesTags
    })
  }, [sources, search, selectedTags])

  const toggleTag = (tag: string): void => {
    setSelectedTags((current) =>
      current.indexOf(tag) !== -1
        ? current.filter((active) => active !== tag)
        : [...current, tag]
    )
  }

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading sources">
        <Skeleton active paragraph={{ rows: 4 }} />
      </div>
    )
  }

  if (isError) {
    return (
      <Alert
        type="error"
        showIcon
        title="Failed to load sources"
        description="The source list could not be retrieved from the backend."
        action={<Button onClick={(): void => void refetch()}>Retry</Button>}
      />
    )
  }

  if (sources.length === 0) {
    return <Typography.Text>No sources are available.</Typography.Text>
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Input
          allowClear
          aria-label="Search sources"
          placeholder="Search by name or tag"
          value={search}
          onChange={(event: ChangeEvent<HTMLInputElement>): void => {
            setSearch(event.target.value)
          }}
          className="max-w-sm"
        />
        <Select
          mode="multiple"
          allowClear
          aria-label="Filter by tags"
          placeholder="Filter by tags"
          value={selectedTags}
          onChange={(values: string[]): void => {
            setSelectedTags(values)
          }}
          options={allTags.map((tag) => ({ value: tag, label: tag }))}
          className="min-w-64"
        />
      </div>
      {filteredSources.length === 0 ? (
        <Typography.Text>
          No sources match your search or tag filter.{' '}
          <Button
            type="link"
            onClick={(): void => {
              setSearch('')
              setSelectedTags([])
            }}
          >
            Clear filters
          </Button>
        </Typography.Text>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4">
          {filteredSources.map((source, index): ReactNode => (
            <SourceCard
              key={source.id ?? index}
              source={source}
              selectedTags={selectedTags}
              onTagToggle={toggleTag}
            />
          ))}
        </div>
      )}
    </div>
  )
}
