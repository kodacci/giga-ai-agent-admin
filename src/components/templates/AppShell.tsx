import type { FC, ReactNode } from 'react'
import { Outlet } from 'react-router'
import { Content, Footer } from 'antd/es/layout/layout'
import { AppLayout } from '@components/atoms/AppLayout'
import { MainHeader } from '@components/atoms/MainHeader'

export const AppShell: FC = (): ReactNode => {
  return (
    <AppLayout>
      <MainHeader />
      <Content className="p-8">
        <Outlet />
      </Content>
      <Footer className="flex items-center flex-col justify-center text-sm">
        RA-ITech LLC
      </Footer>
    </AppLayout>
  )
}
