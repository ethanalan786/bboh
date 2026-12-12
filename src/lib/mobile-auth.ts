import { NextRequest, NextResponse } from 'next/server'

/**
 * Validates the mobile API key from the request headers
 * @param req - The Next.js request object
 * @returns NextResponse if validation fails, null if validation passes
 */
export function validateMobileApiKey(req: NextRequest): NextResponse | null {
  const apiKey = req.headers.get('x-api-key')
  const validApiKey = process.env.MOBILE_API_KEY

  if (!validApiKey) {
    console.error('MOBILE_API_KEY not configured in environment variables')
    return NextResponse.json(
      { error: 'Server configuration error' },
      { status: 500 }
    )
  }

  if (!apiKey) {
    return NextResponse.json(
      { error: 'API key is required' },
      { status: 401 }
    )
  }

  if (apiKey !== validApiKey) {
    return NextResponse.json(
      { error: 'Invalid API key' },
      { status: 403 }
    )
  }

  return null // Validation passed
}
