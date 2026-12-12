import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import { validateMobileApiKey } from '@/lib/mobile-auth'

export async function POST(request: NextRequest) {
  // Validate API key first
  const authError = validateMobileApiKey(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const { name, email, phone, reason } = body

    // Validate required fields
    if (!name || !email) {
      return NextResponse.json(
        { message: 'Name and email are required' },
        { status: 400 }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { message: 'Invalid email format' },
        { status: 400 }
      )
    }

    // Create email transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })

    // Email to admin
    const adminEmail = process.env.ADMIN_EMAIL || 'notifications@burnboxbelize.com'

    const mailOptions = {
      from: process.env.SMTP_USER,
      to: adminEmail,
      sender: email,
      subject: `New Mobile App Access Request: ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #668E2B;">New Mobile App Access Request</h2>
          <p>A new user has requested access to the Burn Box Mobile App:</p>

          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            ${phone ? `<p><strong>Phone:</strong> ${phone}</p>` : ''}
            ${reason ? `<p><strong>Reason:</strong></p><p style="white-space: pre-wrap; margin-top: 10px;">${reason}</p>` : ''}
          </div>

          <p><strong>Submitted on:</strong> ${new Date().toLocaleString()}</p>

          <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">

          <p style="color: #666; font-size: 12px;">
            This is an automated message from the Burn Box Mobile App.
          </p>
        </div>
      `,
    }

    // Send email
    await transporter.sendMail(mailOptions)

    return NextResponse.json(
      {
        message: 'Access request submitted successfully',
        success: true
      },
      { status: 200 }
    )

  } catch (error) {
    console.error('Error processing access request:', error)
    return NextResponse.json(
      { message: 'Failed to process request. Please try again.' },
      { status: 500 }
    )
  }
}
