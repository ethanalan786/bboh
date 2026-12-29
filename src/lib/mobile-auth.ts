import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'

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

/**
 * Verifies the JWT token from the Authorization header
 * @param req - The Next.js request object
 * @returns User ID if verification succeeds, null otherwise
 */
export function verifyMobileToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null
  }

  const token = authHeader.substring(7) // Remove 'Bearer ' prefix
  const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production'

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string }
    return decoded.userId
  } catch (error) {
    console.error('Token verification failed:', error)
    return null
  }
}
