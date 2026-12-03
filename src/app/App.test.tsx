import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { render, screen } from '@testing-library/react'
import { App } from './App'

const MODEL = 'GigaChat (salutedevices)'

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as Response

const setFetch = (mock: typeof fetch): void => {
  ;(globalThis as unknown as { fetch: typeof fetch }).fetch = mock
}

afterEach(() => {
  jest.restoreAllMocks()
  delete (globalThis as { fetch?: typeof fetch }).fetch
  window.history.pushState({}, '', '/')
})

describe('App', () => {
  it('renders the models list as the home page', async () => {
    setFetch(
      jest.fn<typeof fetch>(() =>
        Promise.resolve(jsonResponse(200, { models: [MODEL] }))
      )
    )

    render(<App />)

    expect(await screen.findByText(MODEL)).toBeInTheDocument()
    expect(screen.getByText('Chat models')).toBeInTheDocument()
  })

  it('renders the sources page inside the shell on a direct /sources load', async () => {
    window.history.pushState({}, '', '/sources')
    setFetch(
      jest.fn<typeof fetch>(() =>
        Promise.resolve(
          jsonResponse(200, {
            sources: [{ id: 5, name: 'Книга о Java', tags: ['java'] }],
          })
        )
      )
    )

    render(<App />)

    expect(await screen.findByText('Книга о Java')).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Sources' })
    ).toBeInTheDocument()
    expect(document.querySelector('.ant-menu-item-selected')).toHaveTextContent(
      'Sources'
    )
  })

  it('renders the playground page inside the shell on a direct /playground load', async () => {
    window.history.pushState({}, '', '/playground')
    setFetch(
      jest.fn<typeof fetch>(() =>
        Promise.resolve(jsonResponse(200, { models: [MODEL] }))
      )
    )

    render(<App />)

    expect(
      await screen.findByRole('tab', { name: 'Ask the model' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Playground' })
    ).toBeInTheDocument()
    expect(document.querySelector('.ant-menu-item-selected')).toHaveTextContent(
      'Playground'
    )
  })
})
