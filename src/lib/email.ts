import nodemailer from 'nodemailer'

interface EmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

// Create transporter using environment variables
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
}

export async function sendEmail({ to, subject, html, text }: EmailOptions) {
  try {
    const transporter = createTransporter()

    const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER
    const fromName = 'Burn Box Operations Hub'

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      headers: {
        'X-Priority': '3',
        'X-Mailer': 'Burn Box Operations Hub',
        'List-Unsubscribe': `<mailto:${fromAddress}?subject=unsubscribe>`,
        'Precedence': 'bulk',
      },
    })

    console.log('Email sent successfully:', info.messageId)
    return { success: true, messageId: info.messageId }
  } catch (error) {
    console.error('Error sending email:', error)
    throw error
  }
}

export async function sendEmployeeInviteEmail(email: string, inviteLink: string, invitedByName?: string, role?: string, userName?: string) {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'

  const roleLabel = role ? role.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase()) : 'Employee'
  const greeting = userName ? `Hello ${userName},` : 'Hello,'

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta name="x-apple-disable-message-reformatting">
      <title>You're Invited to Join Our Team</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          line-height: 1.6;
          color: #ffffff;
          background: linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%);
          margin: 0;
          padding: 40px 20px;
        }
        
        .email-wrapper {
          max-width: 600px;
          margin: 0 auto;
        }
        
        .container {
          background: #0a0a0a;
          border: 1px solid #2a2a2a;
          border-radius: 16px;
          padding: 48px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
        }
        
        .logo-section {
          text-align: center;
          margin-bottom: 32px;
        }
        
        .logo-icon {
          width: 64px;
          height: 64px;
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          border-radius: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
        }
        
        .logo-icon svg {
          width: 32px;
          height: 32px;
          color: white;
        }
        
        .header {
          text-align: center;
          margin-bottom: 40px;
        }
        
        .header h1 {
          color: #ffffff;
          margin: 0 0 12px 0;
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.5px;
        }
        
        .header .subtitle {
          color: #a1a1aa;
          font-size: 16px;
          margin: 0;
        }
        
        .content {
          margin-bottom: 32px;
        }
        
        .content p {
          color: #d4d4d8;
          margin-bottom: 20px;
          font-size: 16px;
          line-height: 1.7;
        }
        
        .role-card {
          background: linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%);
          border: 1px solid rgba(99, 102, 241, 0.3);
          border-radius: 12px;
          padding: 20px;
          margin: 24px 0;
          text-align: center;
        }
        
        .role-label {
          color: #a1a1aa;
          font-size: 13px;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 8px;
        }
        
        .role-value {
          color: #ffffff;
          font-size: 20px;
          font-weight: 600;
        }
        
        .button-container {
          text-align: center;
          margin: 32px 0;
        }
        
        .button {
          display: inline-block;
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          color: white;
          padding: 16px 32px;
          text-decoration: none;
          border-radius: 12px;
          font-weight: 600;
          font-size: 16px;
          transition: all 0.2s ease;
          box-shadow: 0 4px 14px 0 rgba(99, 102, 241, 0.39);
        }
        
        .button:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px 0 rgba(99, 102, 241, 0.5);
        }
        
        .link-section {
          background: #1a1a1a;
          border: 1px solid #2a2a2a;
          border-radius: 8px;
          padding: 16px;
          margin: 24px 0;
        }
        
        .link-label {
          color: #a1a1aa;
          font-size: 13px;
          margin-bottom: 8px;
        }
        
        .link-url {
          color: #6366f1;
          font-size: 13px;
          word-break: break-all;
          font-family: 'Monaco', 'Courier New', monospace;
        }
        
        .info-box {
          background: rgba(251, 191, 36, 0.1);
          border: 1px solid rgba(251, 191, 36, 0.3);
          border-radius: 8px;
          padding: 16px;
          margin: 24px 0;
        }
        
        .info-box p {
          color: #fcd34d;
          margin: 0;
          font-size: 14px;
        }
        
        .footer {
          text-align: center;
          color: #71717a;
          font-size: 13px;
          margin-top: 40px;
          padding-top: 24px;
          border-top: 1px solid #2a2a2a;
        }
        
        .footer p {
          margin: 8px 0;
        }
        
        @media only screen and (max-width: 600px) {
          .container {
            padding: 32px 24px;
          }
          
          .header h1 {
            font-size: 24px;
          }
          
          .button {
            padding: 14px 28px;
            font-size: 15px;
          }
        }
      </style>
    </head>
    <body>
      <div class="email-wrapper">
        <div class="container">
          <div class="logo-section">
            <div class="logo-icon">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </div>

          <div class="header">
            <h1>You're Invited to Join Our Team</h1>
            <p class="subtitle">Join us and make an impact</p>
          </div>

          <div class="content">
            <p>${greeting}</p>

            <p>${invitedByName ? `<strong>${invitedByName}</strong> has invited you to join our team.` : 'We have invited you to join our team.'}</p>

            <div class="role-card">
              <div class="role-label">Your Role</div>
              <div class="role-value">${roleLabel}</div>
            </div>

            <p>To get started, click the button below to set up your account:</p>

            <div class="button-container">
              <a href="${inviteLink}" class="button">Set Up Your Account</a>
            </div>

            <div class="link-section">
              <div class="link-label">Or copy and paste this link:</div>
              <div class="link-url">${inviteLink}</div>
            </div>

            <div class="info-box">
              <p>⚠️ <strong>Important:</strong> This invite link will expire in 5 days. Please set up your account before then.</p>
            </div>

            <p style="color: #71717a; font-size: 14px;">If you didn't expect this invitation, you can safely ignore this email.</p>
          </div>

          <div class="footer">
            <p>This is an automated message. Please do not reply.</p>
            <p style="color: #52525b;">© ${new Date().getFullYear()} Burn Box Operations Hub</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `

  const text = `
    You're Invited to Join Our Team

    ${greeting}

    ${invitedByName ? `${invitedByName} has` : 'We have'} invited you to join our team as a ${roleLabel}.

    To get started, please visit this link to set up your account:
    ${inviteLink}

    Important: This invite link will expire in 5 days. Please set up your account before then.

    If you didn't expect this invitation, you can safely ignore this email.

    This is an automated message. Please do not reply to this email.
  `

  return sendEmail({
    to: email,
    subject: "You're Invited to Join Our Team",
    html,
    text,
  })
}
