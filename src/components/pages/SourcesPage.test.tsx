import { describe, expect, it, jest, afterEach } from '@jest/globals'
import { render, screen, waitFor, within } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App as AntdApp } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SourcesPage } from './SourcesPage'
import type { SourceWithTagsDto } from '@api/sources'

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as Response

const setFetch = (mock: typeof fetch): void => {
  ;(globalThis as unknown as { fetch: typeof fetch }).fetch = mock
}

const renderPage = (): RenderResult => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <AntdApp>
      <QueryClientProvider client={queryClient}>
        <SourcesPage />
      </QueryClientProvider>
    </AntdApp>
  )
}

const sourceA: SourceWithTagsDto = {
  id: 5,
  name: 'Джошуа Блох - Джава. Эффективное программирование',
  description: 'Классический справочник по лучшим практикам.',
  tags: ['java', 'программирование'],
  hfsDocId: null,
}

const sourceB: SourceWithTagsDto = {
  id: 8,
  name: 'Паттерны объектно-ориентированного проектирования',
  description: 'Классический труд в области разработки ПО.',
  tags: ['паттерны проектирования', 'чистый код'],
  hfsDocId: 'd2fc356f-475a-41cb-8787-fe41469533f6',
}

const sources: SourceWithTagsDto[] = [sourceA, sourceB]

// antd Select options are clicked via their rendered title: role-based
// queries hit rc-select's hidden a11y listbox first, and jsdom's zero
// heights make the virtual list render only the first few options.
const selectTagOption = async (tag: string, search: string): Promise<void> => {
  const combobox = screen.getByRole('combobox', { name: 'Filter by tags' })
  await userEvent.type(combobox, search)
  const item = await waitFor(() => {
    const el = document.querySelector(`.ant-select-item-option[title="${tag}"]`)
    if (!el) {
      throw new Error(`option ${tag} not rendered`)
    }
    return el
  })
  await userEvent.click(item)
}

const stubSources = (list: SourceWithTagsDto[]): void => {
  setFetch(
    jest.fn<typeof fetch>(() =>
      Promise.resolve(jsonResponse(200, { sources: list }))
    )
  )
}

afterEach(() => {
  jest.restoreAllMocks()
  delete (globalThis as { fetch?: typeof fetch }).fetch
})

describe('SourcesPage', () => {
  it('shows a loading indicator and no source cards while fetching', () => {
    setFetch(jest.fn<typeof fetch>(() => new Promise<Response>(() => {})))

    renderPage()

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByTestId('source-card')).not.toBeInTheDocument()
  })

  it('shows an error message with a retry control when the request fails', async () => {
    setFetch(
      jest
        .fn<typeof fetch>()
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    )

    renderPage()

    expect(
      await screen.findByText('Failed to load sources')
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(screen.queryByTestId('source-card')).not.toBeInTheDocument()
  })

  it('displays the source cards after a successful retry', async () => {
    setFetch(
      jest
        .fn<typeof fetch>()
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockResolvedValueOnce(jsonResponse(200, { sources }))
    )

    renderPage()

    await screen.findByText('Failed to load sources')
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText(sourceA.name ?? '')).toBeInTheDocument()
    expect(screen.getAllByTestId('source-card')).toHaveLength(2)
  })

  it('shows an explicit message when the backend returns no sources', async () => {
    stubSources([])

    renderPage()

    expect(
      await screen.findByText('No sources are available.')
    ).toBeInTheDocument()
  })

  it('renders every source as a card with its data verbatim', async () => {
    stubSources(sources)

    renderPage()

    expect(await screen.findAllByTestId('source-card')).toHaveLength(2)
    expect(screen.getByText(sourceA.name ?? '')).toBeInTheDocument()
    expect(screen.getByText(sourceB.name ?? '')).toBeInTheDocument()
    expect(screen.getByText(sourceA.description ?? '')).toBeInTheDocument()
    expect(screen.getByText('паттерны проектирования')).toBeInTheDocument()
  })

  it('requests the source list over the relative api path', async () => {
    const fetchMock = jest.fn<typeof fetch>(() =>
      Promise.resolve(jsonResponse(200, { sources }))
    )
    setFetch(fetchMock)

    renderPage()

    await screen.findAllByTestId('source-card')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/sources',
      expect.objectContaining({ method: 'GET' })
    )
  })

  it('filters cards by a case-insensitive name substring', async () => {
    stubSources(sources)
    renderPage()
    await screen.findAllByTestId('source-card')

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Search sources' }),
      'паттерны'
    )

    expect(screen.getAllByTestId('source-card')).toHaveLength(1)
    expect(screen.getByText(sourceB.name ?? '')).toBeInTheDocument()
    expect(screen.queryByText(sourceA.name ?? '')).not.toBeInTheDocument()
  })

  it('filters cards by tag and matches case-insensitively', async () => {
    stubSources(sources)
    renderPage()
    await screen.findAllByTestId('source-card')

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Search sources' }),
      'JAVA'
    )

    expect(screen.getAllByTestId('source-card')).toHaveLength(1)
    expect(screen.getByText(sourceA.name ?? '')).toBeInTheDocument()
  })

  it('restores all cards when the query is cleared', async () => {
    stubSources(sources)
    renderPage()
    await screen.findAllByTestId('source-card')

    const input = screen.getByRole('textbox', { name: 'Search sources' })
    await userEvent.type(input, 'паттерны')
    expect(screen.getAllByTestId('source-card')).toHaveLength(1)

    await userEvent.clear(input)

    expect(screen.getAllByTestId('source-card')).toHaveLength(2)
  })

  it('shows a distinct no-match message with a clear-filters control', async () => {
    stubSources(sources)
    renderPage()
    await screen.findAllByTestId('source-card')

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Search sources' }),
      'zzz-no-match'
    )

    expect(
      screen.getByText('No sources match your search or tag filter.', {
        exact: false,
      })
    ).toBeInTheDocument()
    expect(screen.queryByTestId('source-card')).not.toBeInTheDocument()
    expect(
      screen.queryByText('No sources are available.')
    ).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(screen.getAllByTestId('source-card')).toHaveLength(2)
    expect(screen.getByRole('textbox', { name: 'Search sources' })).toHaveValue(
      ''
    )
  })

  it('filters cards by a tag selected in the tag filter', async () => {
    stubSources(sources)
    renderPage()
    await screen.findAllByTestId('source-card')

    await selectTagOption('java', 'java')

    expect(screen.getAllByTestId('source-card')).toHaveLength(1)
    expect(screen.getByText(sourceA.name ?? '')).toBeInTheDocument()
  })

  it('toggles the filter from a card tag and syncs the select', async () => {
    stubSources(sources)
    const { container } = renderPage()
    await screen.findAllByTestId('source-card')

    await userEvent.click(screen.getByText('паттерны проектирования'))

    expect(screen.getAllByTestId('source-card')).toHaveLength(1)
    expect(screen.getByText(sourceB.name ?? '')).toBeInTheDocument()
    expect(
      container.querySelector('.ant-select-selection-item')
    ).toHaveTextContent('паттерны проектирования')

    const cards = screen.getAllByTestId('source-card')
    const card = cards[0]
    if (!card) {
      throw new Error('expected a source card')
    }
    await userEvent.click(within(card).getByText('паттерны проектирования'))

    expect(screen.getAllByTestId('source-card')).toHaveLength(2)
  })

  it('shows sources matching any of multiple active tags', async () => {
    stubSources(sources)
    renderPage()
    await screen.findAllByTestId('source-card')

    await selectTagOption('java', 'java')
    await selectTagOption('чистый код', 'чистый')

    expect(screen.getAllByTestId('source-card')).toHaveLength(2)
  })

  it('combines the tag filter with text search and clears both', async () => {
    stubSources(sources)
    renderPage()
    await screen.findAllByTestId('source-card')

    await selectTagOption('java', 'java')
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Search sources' }),
      'паттерны'
    )

    expect(screen.queryByTestId('source-card')).not.toBeInTheDocument()
    expect(
      screen.getByText('No sources match your search or tag filter.', {
        exact: false,
      })
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(screen.getAllByTestId('source-card')).toHaveLength(2)
  })
})
