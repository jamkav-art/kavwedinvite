import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { OrderStatus } from '@/types/database.types'
import { ADMIN_COOKIE_NAME, computeAdminToken } from '@/lib/admin-auth'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only a signed-in admin may change an order's status.
    const secret = process.env.ADMIN_SECRET
    const cookieToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value
    if (!secret || !cookieToken || cookieToken !== (await computeAdminToken(secret))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const { status } = (await request.json()) as { status: OrderStatus }

    const validStatuses: OrderStatus[] = ['pending', 'paid', 'active', 'expired']
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const db = createAdminClient()
    const { error } = await db
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) throw error
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to update status' }, { status: 500 })
  }
}
