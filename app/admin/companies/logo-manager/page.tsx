import { isAdmin } from '@/lib/auth/isAdmin'
import { redirect } from 'next/navigation'
import { LogoManagerClient } from './logo-manager-client'

export const dynamic = 'force-dynamic'

export default async function CompanyLogoManagerPage() {
  if (!(await isAdmin())) redirect('/admin/login')

  return <LogoManagerClient />
}

