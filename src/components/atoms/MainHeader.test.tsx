import { describe, expect, it } from '@jest/globals'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { FC, ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { MainHeader } from './MainHeader'

const renderAt = (path: string): HTMLElement => {
  const Probe: FC = (): ReactNode => (
    <MemoryRouter initialEntries={[path]}>
      <MainHeader />
      <Routes>
        <Route index element={<div>home content</div>} />
        <Route path="sources" element={<div>sources content</div>} />
        <Route path="playground" element={<div>playground content</div>} />
      </Routes>
    </MemoryRouter>
  )
  const { container } = render(<Probe />)
  return container
}

describe('MainHeader', () => {
  it('renders the Models navigation entry', () => {
    renderAt('/')

    expect(screen.getByRole('menuitem', { name: 'Models' })).toBeInTheDocument()
  })

  it('marks Models active on the index route', () => {
    const container = renderAt('/')

    expect(
      container.querySelector('.ant-menu-item-selected')
    ).toHaveTextContent('Models')
  })

  it('navigates to the models section on click', async () => {
    renderAt('/elsewhere')

    expect(screen.queryByText('home content')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Models' }))

    expect(screen.getByText('home content')).toBeInTheDocument()
  })

  it('renders the Sources navigation entry', () => {
    renderAt('/')

    expect(
      screen.getByRole('menuitem', { name: 'Sources' })
    ).toBeInTheDocument()
  })

  it('marks Sources active on the sources route', () => {
    const container = renderAt('/sources')

    expect(
      container.querySelector('.ant-menu-item-selected')
    ).toHaveTextContent('Sources')
  })

  it('navigates to the sources section on click without a reload', async () => {
    renderAt('/')

    expect(screen.queryByText('sources content')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Sources' }))

    expect(screen.getByText('sources content')).toBeInTheDocument()
  })

  it('renders the Playground navigation entry', () => {
    renderAt('/')

    expect(
      screen.getByRole('menuitem', { name: 'Playground' })
    ).toBeInTheDocument()
  })

  it('marks Playground active on the playground route', () => {
    const container = renderAt('/playground')

    expect(
      container.querySelector('.ant-menu-item-selected')
    ).toHaveTextContent('Playground')
  })

  it('navigates to the playground section on click without a reload', async () => {
    renderAt('/')

    expect(screen.queryByText('playground content')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Playground' }))

    expect(screen.getByText('playground content')).toBeInTheDocument()
  })
})
