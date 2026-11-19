import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getApiRequestLocale } from '@/lib/i18n-server'

export async function POST(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  return NextResponse.json(
    {
      error: msg.ownerUploadRetired,
      code: 'ENDPOINT_RETIRED',
    },
    { status: 410 },
  )
}
