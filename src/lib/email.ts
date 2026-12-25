import nodemailer from 'nodemailer'

interface EmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

// ── Burn Box brand palette (light theme) ─────────────────
const BRAND = {
  black: '#0A0A0A',
  green: '#5B8A32',
  greenDark: '#4A7228',
  greenTint: '#F4F7EF',
  greenBorder: '#CFE0BF',
  cream: '#EFEDE6',
  white: '#FFFFFF',
  textDark: '#1A1A1A',
  textMuted: '#5F5F5A',
  border: '#D9D6CC',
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
        'X-Mailer': 'Burn Box Operations Hub',
        'List-Unsubscribe': `<mailto:${fromAddress}?subject=unsubscribe>`,
      },
    })

    console.log('Email sent successfully:', info.messageId)
    return { success: true, messageId: info.messageId }
  } catch (error) {
    console.error('Error sending email:', error)
    throw error
  }
}

export async function sendEmployeeInviteEmail(
  email: string,
  inviteLink: string,
  invitedByName?: string,
  role?: string,
  userName?: string
) {
  const roleLabel = role
    ? role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
    : 'Employee'
  const greeting = userName ? `Hello ${userName},` : 'Hello,'
  const year = new Date().getFullYear()

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>You're Invited to Burn Box Operations Hub</title>
  <style>
    body { margin:0; padding:0; background:${BRAND.cream}; }
    a { text-decoration:none; }
    @media only screen and (max-width:600px) {
      .container { width:100% !important; }
      .px { padding-left:24px !important; padding-right:24px !important; }
      .h1 { font-size:24px !important; }
      .btn a { display:block !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <!-- Preheader (hidden) -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    You've been invited to join Burn Box Operations Hub as ${roleLabel}.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${BRAND.white};border-radius:14px;overflow:hidden;border:1px solid ${BRAND.border};">

          <!-- Brand stripe (black / green split) -->
          <tr>
            <td style="padding:0;font-size:0;line-height:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="50%" height="6" style="background:${BRAND.black};font-size:0;line-height:0;">&nbsp;</td>
                  <td width="50%" height="6" style="background:${BRAND.green};font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Logo -->
          <tr>
            <td align="center" style="padding:32px 24px 0;">
              <img src="${process.env.NEXT_PUBLIC_APP_URL || ''}/hlogo-light.svg" alt="Burn Box Logo" width="250" height="80" style="display:block;width:250px;height:80px;" />
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <div style="height:1px;background:${BRAND.border};line-height:1px;font-size:0;">&nbsp;</div>
            </td>
          </tr>

          <!-- Heading -->
          <tr>
            <td class="px" align="center" style="padding:32px 48px 8px;">
              <h1 class="h1" style="margin:0;font-size:28px;line-height:1.25;font-weight:700;color:${BRAND.textDark};letter-spacing:-0.4px;">
                Welcome to <span style="color:${BRAND.green};">Burn Box</span>!
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">${greeting}</p>
              <p style="margin:0 0 8px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                Burn Box has invited you to join our Operations Hub.
              </p>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <p style="margin:0 0 20px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                Click the button below to get started:
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" class="btn">
                <tr>
                  <td align="center" bgcolor="${BRAND.green}" style="border-radius:10px;background:${BRAND.green};">
                    <a href="${inviteLink}" target="_blank" style="display:inline-block;padding:16px 36px;font-size:16px;font-weight:700;color:${BRAND.white};border-radius:10px;background:${BRAND.green};">
                      Create Your Account &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Fallback link -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border:1px solid ${BRAND.border};border-radius:8px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:12px;color:${BRAND.textMuted};margin-bottom:6px;">Or copy and paste this link into your browser:</div>
                    <div style="font-size:13px;color:${BRAND.greenDark};word-break:break-all;font-family:Menlo,Monaco,'Courier New',monospace;">${inviteLink}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Expiry notice -->
          <tr>
            <td class="px" style="padding:20px 48px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.greenTint};border:1px solid ${BRAND.greenBorder};border-radius:8px;">
                <tr>
                  <td style="padding:14px 18px;font-size:14px;line-height:1.6;color:${BRAND.greenDark};">
                    This invitation link expires in <strong>5 days</strong>. Please complete your account setup before then.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="px" style="padding:24px 48px 36px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:${BRAND.textMuted};">
                If you weren't expecting this invitation, you can safely ignore this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background:${BRAND.cream};border-top:1px solid ${BRAND.border};padding:22px 24px;">
              <p style="margin:0 0 4px;font-size:12px;color:${BRAND.textMuted};">This is an automated message. Please do not reply.</p>
              <p style="margin:0;font-size:12px;color:#8A8A84;">&copy; ${year} Burn Box Operations Hub</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `

  const text = `
BURN BOX — OPERATIONS HUB

Welcome to Burn Box!

${greeting}

Burn Box has invited you to join our Operations Hub.

Create your account here:
${inviteLink}

This invitation link expires in 5 days. Please complete your account setup before then.

If you weren't expecting this invitation, you can safely ignore this email.

This is an automated message. Please do not reply.
© ${year} Burn Box Operations Hub
  `.trim()

  return sendEmail({
    to: email,
    subject: "Create Your Burn Box Account",
    html,
    text,
  })
}

export async function sendClientInviteEmail(
  email: string,
  inviteLink: string,
  userName?: string
) {
  const greeting = userName ? `Hello ${userName},` : 'Hello,'
  const year = new Date().getFullYear()

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>Create Your Burn Box Account</title>
  <style>
    body { margin:0; padding:0; background:${BRAND.cream}; }
    a { text-decoration:none; }
    @media only screen and (max-width:600px) {
      .container { width:100% !important; }
      .px { padding-left:24px !important; padding-right:24px !important; }
      .h1 { font-size:24px !important; }
      .btn a { display:block !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <!-- Preheader (hidden) -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    Create Your Burn Box Account
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${BRAND.white};border-radius:14px;overflow:hidden;border:1px solid ${BRAND.border};">

          <!-- Brand stripe (black / green split) -->
          <tr>
            <td style="padding:0;font-size:0;line-height:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="50%" height="6" style="background:${BRAND.black};font-size:0;line-height:0;">&nbsp;</td>
                  <td width="50%" height="6" style="background:${BRAND.green};font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Logo -->
          <tr>
            <td align="center" style="padding:32px 24px 0;">
              <img src="${process.env.NEXT_PUBLIC_APP_URL || ''}/hlogo-light.svg" alt="Burn Box Logo" width="250" height="80" style="display:block;width:250px;height:80px;" />
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <div style="height:1px;background:${BRAND.border};line-height:1px;font-size:0;">&nbsp;</div>
            </td>
          </tr>

          <!-- Heading -->
          <tr>
            <td class="px" align="center" style="padding:32px 48px 8px;">
              <h1 class="h1" style="margin:0;font-size:28px;line-height:1.25;font-weight:700;color:${BRAND.textDark};letter-spacing:-0.4px;">
                Welcome to <span style="color:${BRAND.green};">Burn Box</span>!
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">${greeting}</p>
              <p style="margin:0 0 8px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                You're invited to create your client account. Click the button below to get started.
              </p>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" class="btn">
                <tr>
                  <td align="center" bgcolor="${BRAND.green}" style="border-radius:10px;background:${BRAND.green};">
                    <a href="${inviteLink}" target="_blank" style="display:inline-block;padding:16px 36px;font-size:16px;font-weight:700;color:${BRAND.white};border-radius:10px;background:${BRAND.green};">
                      Create Your Account &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Fallback link -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border:1px solid ${BRAND.border};border-radius:8px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:12px;color:${BRAND.textMuted};margin-bottom:6px;">Or copy and paste this link into your browser:</div>
                    <div style="font-size:13px;color:${BRAND.greenDark};word-break:break-all;font-family:Menlo,Monaco,'Courier New',monospace;">${inviteLink}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Expiry notice -->
          <tr>
            <td class="px" style="padding:20px 48px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.greenTint};border:1px solid ${BRAND.greenBorder};border-radius:8px;">
                <tr>
                  <td style="padding:14px 18px;font-size:14px;line-height:1.6;color:${BRAND.greenDark};">
                    This invitation link expires in <strong>5 days</strong>. Please complete your account setup before then.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="px" style="padding:24px 48px 36px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:${BRAND.textMuted};">
                If you weren't expecting this invitation, you can safely ignore this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background:${BRAND.cream};border-top:1px solid ${BRAND.border};padding:22px 24px;">
              <p style="margin:0 0 4px;font-size:12px;color:${BRAND.textMuted};">This is an automated message. Please do not reply.</p>
              <p style="margin:0;font-size:12px;color:#8A8A84;">&copy; ${year} Burn Box Operations Hub</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `

  const text = `
BURN BOX — OPERATIONS HUB

Welcome to Burn Box!

${greeting}

You're invited to create your client account. Click the button below to get started.

Create your account here:
${inviteLink}

This invitation link expires in 5 days. Please complete your account setup before then.

If you weren't expecting this invitation, you can safely ignore this email.

This is an automated message. Please do not reply.
© ${year} Burn Box Operations Hub
  `.trim()

  return sendEmail({
    to: email,
    subject: "Create Your Burn Box Account",
    html,
    text,
  })
}

export async function sendMembershipInviteEmail(
  email: string,
  inviteLink: string,
  membershipType: string,
  membershipPrice: string,
  invitedByName?: string
) {
  const greeting = invitedByName ? `Hello,` : 'Hello,'
  const year = new Date().getFullYear()

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>Welcome to Burn Box</title>
  <style>
    body { margin:0; padding:0; background:${BRAND.cream}; }
    a { text-decoration:none; }
    @media only screen and (max-width:600px) {
      .container { width:100% !important; }
      .px { padding-left:24px !important; padding-right:24px !important; }
      .h1 { font-size:24px !important; }
      .btn a { display:block !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <!-- Preheader (hidden) -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    You've been invited to join Burn Box with a ${membershipType} membership.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${BRAND.white};border-radius:14px;overflow:hidden;border:1px solid ${BRAND.border};">

          <!-- Brand stripe (black / green split) -->
          <tr>
            <td style="padding:0;font-size:0;line-height:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="50%" height="6" style="background:${BRAND.black};font-size:0;line-height:0;">&nbsp;</td>
                  <td width="50%" height="6" style="background:${BRAND.green};font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Logo -->
          <tr>
            <td align="center" style="padding:32px 24px 0;">
              <img src="${process.env.NEXT_PUBLIC_APP_URL || ''}/hlogo-light.svg" alt="Burn Box Logo" width="250" height="80" style="display:block;width:250px;height:80px;" />
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <div style="height:1px;background:${BRAND.border};line-height:1px;font-size:0;">&nbsp;</div>
            </td>
          </tr>

          <!-- Heading -->
          <tr>
            <td class="px" align="center" style="padding:32px 48px 8px;">
              <h1 class="h1" style="margin:0;font-size:28px;line-height:1.25;font-weight:700;color:${BRAND.textDark};letter-spacing:-0.4px;">
                Welcome to <span style="color:${BRAND.green};">Burn Box</span>!
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">${greeting}</p>
              <p style="margin:0 0 8px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                You've been invited to join Burn Box with a <strong>${membershipType}</strong> membership.
              </p>
              <p style="margin:0 0 8px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                Price: <strong>${membershipPrice}</strong>
              </p>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <p style="margin:0 0 20px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                Click the button below to set up your account:
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" class="btn">
                <tr>
                  <td align="center" bgcolor="${BRAND.green}" style="border-radius:10px;background:${BRAND.green};">
                    <a href="${inviteLink}" target="_blank" style="display:inline-block;padding:16px 36px;font-size:16px;font-weight:700;color:${BRAND.white};border-radius:10px;background:${BRAND.green};">
                      Set Up Your Account &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Fallback link -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border:1px solid ${BRAND.border};border-radius:8px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:12px;color:${BRAND.textMuted};margin-bottom:6px;">Or copy and paste this link into your browser:</div>
                    <div style="font-size:13px;color:${BRAND.greenDark};word-break:break-all;font-family:Menlo,Monaco,'Courier New',monospace;">${inviteLink}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Expiry notice -->
          <tr>
            <td class="px" style="padding:20px 48px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.greenTint};border:1px solid ${BRAND.greenBorder};border-radius:8px;">
                <tr>
                  <td style="padding:14px 18px;font-size:14px;line-height:1.6;color:${BRAND.greenDark};">
                    This invitation link expires in <strong>5 days</strong>. Please complete your account setup before then.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="px" style="padding:24px 48px 36px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:${BRAND.textMuted};">
                If you weren't expecting this invitation, you can safely ignore this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background:${BRAND.cream};border-top:1px solid ${BRAND.border};padding:22px 24px;">
              <p style="margin:0 0 4px;font-size:12px;color:${BRAND.textMuted};">This is an automated message. Please do not reply.</p>
              <p style="margin:0;font-size:12px;color:#8A8A84;">&copy; ${year} Burn Box Operations Hub</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `

  const text = `
BURN BOX — OPERATIONS HUB

Welcome to Burn Box!

${greeting}

You've been invited to join Burn Box with a ${membershipType} membership.
Price: ${membershipPrice}

Set up your account here:
${inviteLink}

This invitation link expires in 5 days. Please complete your account setup before then.

If you weren't expecting this invitation, you can safely ignore this email.

This is an automated message. Please do not reply.
© ${year} Burn Box Operations Hub
  `.trim()

  return sendEmail({
    to: email,
    subject: "Set Up Your Burn Box Membership",
    html,
    text,
  })
}

export async function sendMembershipNotificationEmail(
  to: string,
  memberEmail: string,
  memberName: string,
  membershipType: string,
  invitedByName?: string
) {
  const year = new Date().getFullYear()

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>New Membership Added</title>
  <style>
    body { margin:0; padding:0; background:${BRAND.cream}; }
    a { text-decoration:none; }
    @media only screen and (max-width:600px) {
      .container { width:100% !important; }
      .px { padding-left:24px !important; padding-right:24px !important; }
      .h1 { font-size:24px !important; }
      .btn a { display:block !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <!-- Preheader (hidden) -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    New membership added for ${memberName}
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${BRAND.white};border-radius:14px;overflow:hidden;border:1px solid ${BRAND.border};">

          <!-- Brand stripe (black / green split) -->
          <tr>
            <td style="padding:0;font-size:0;line-height:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="50%" height="6" style="background:${BRAND.black};font-size:0;line-height:0;">&nbsp;</td>
                  <td width="50%" height="6" style="background:${BRAND.green};font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Logo -->
          <tr>
            <td align="center" style="padding:32px 24px 0;">
              <img src="${process.env.NEXT_PUBLIC_APP_URL || ''}/hlogo-light.svg" alt="Burn Box Logo" width="250" height="80" style="display:block;width:250px;height:80px;" />
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <div style="height:1px;background:${BRAND.border};line-height:1px;font-size:0;">&nbsp;</div>
            </td>
          </tr>

          <!-- Heading -->
          <tr>
            <td class="px" align="center" style="padding:32px 48px 8px;">
              <h1 class="h1" style="margin:0;font-size:28px;line-height:1.25;font-weight:700;color:${BRAND.textDark};letter-spacing:-0.4px;">
                New Membership Added
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                A new membership has been added by <strong>${invitedByName || 'Staff'}</strong>.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.greenTint};border:1px solid ${BRAND.greenBorder};border-radius:8px;margin:20px 0;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:14px;color:${BRAND.textMuted};margin-bottom:4px;">Member Name:</div>
                    <div style="font-size:16px;font-weight:600;color:${BRAND.textDark};margin-bottom:12px;">${memberName || 'Pending setup'}</div>
                    <div style="font-size:14px;color:${BRAND.textMuted};margin-bottom:4px;">Email:</div>
                    <div style="font-size:16px;color:${BRAND.greenDark};margin-bottom:12px;">${memberEmail}</div>
                    <div style="font-size:14px;color:${BRAND.textMuted};margin-bottom:4px;">Membership Type:</div>
                    <div style="font-size:16px;font-weight:600;color:${BRAND.textDark};">${membershipType}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="px" style="padding:24px 48px 36px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:${BRAND.textMuted};">
                This is an automated notification. Please do not reply.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background:${BRAND.cream};border-top:1px solid ${BRAND.border};padding:22px 24px;">
              <p style="margin:0 0 4px;font-size:12px;color:${BRAND.textMuted};">This is an automated message. Please do not reply.</p>
              <p style="margin:0;font-size:12px;color:#8A8A84;">&copy; ${year} Burn Box Operations Hub</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `

  const text = `
BURN BOX — OPERATIONS HUB

New Membership Added

A new membership has been added by ${invitedByName || 'Staff'}.

Member Name: ${memberName || 'Pending setup'}
Email: ${memberEmail}
Membership Type: ${membershipType}

This is an automated notification. Please do not reply.
© ${year} Burn Box Operations Hub
  `.trim()

  return sendEmail({
    to,
    subject: "New Membership Added - Burn Box",
    html,
    text,
  })
}

export async function sendCashCountSubmittedEmail(
  to: string,
  userName: string,
  date: string,
  total: number,
  isCashCounted: boolean
) {
  const year = new Date().getFullYear()
  const formattedDate = new Date(date).toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })
  const formattedTotal = `$${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>Daily Cash Count Report - Burn Box</title>
  <style>
    body { margin:0; padding:0; background:${BRAND.cream}; }
    a { text-decoration:none; }
    @media only screen and (max-width:600px) {
      .container { width:100% !important; }
      .px { padding-left:24px !important; padding-right:24px !important; }
      .h1 { font-size:24px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${BRAND.white};border-radius:14px;overflow:hidden;border:1px solid ${BRAND.border};">
          <tr>
            <td style="padding:0;font-size:0;line-height:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="50%" height="6" style="background:${BRAND.black};font-size:0;line-height:0;">&nbsp;</td>
                  <td width="50%" height="6" style="background:${BRAND.green};font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:32px 24px 0;">
              <img src="${process.env.NEXT_PUBLIC_APP_URL || ''}/hlogo-light.svg" alt="Burn Box Logo" width="250" height="80" style="display:block;width:250px;height:80px;" />
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <div style="height:1px;background:${BRAND.border};line-height:1px;font-size:0;">&nbsp;</div>
            </td>
          </tr>
          <tr>
            <td class="px" align="center" style="padding:32px 48px 8px;">
              <h1 class="h1" style="margin:0;font-size:28px;line-height:1.25;font-weight:700;color:${BRAND.textDark};letter-spacing:-0.4px;">
                Daily Cash Count Report
              </h1>
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                <strong>${userName}</strong> has submitted the cash count for <strong>${formattedDate}</strong>.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.greenTint};border:1px solid ${BRAND.greenBorder};border-radius:8px;margin:20px 0;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:14px;color:${BRAND.textMuted};margin-bottom:4px;">Date:</div>
                    <div style="font-size:16px;font-weight:600;color:${BRAND.textDark};margin-bottom:12px;">${formattedDate}</div>
                    <div style="font-size:14px;color:${BRAND.textMuted};margin-bottom:4px;">Total Amount:</div>
                    <div style="font-size:20px;font-weight:700;color:${BRAND.green};margin-bottom:12px;">${formattedTotal}</div>
                    <div style="font-size:14px;color:${BRAND.textMuted};margin-bottom:4px;">Status:</div>
                    <div style="font-size:16px;font-weight:600;color:${isCashCounted ? BRAND.green : BRAND.textDark};">
                      ${isCashCounted ? '✓ Cash Counted' : '⚠ Not Counted'}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:24px 48px 36px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:${BRAND.textMuted};">
                This is an automated notification. Please do not reply.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="background:${BRAND.cream};border-top:1px solid ${BRAND.border};padding:22px 24px;">
              <p style="margin:0 0 4px;font-size:12px;color:${BRAND.textMuted};">This is an automated message. Please do not reply.</p>
              <p style="margin:0;font-size:12px;color:#8A8A84;">&copy; ${year} Burn Box Operations Hub</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `

  const text = `
BURN BOX — OPERATIONS HUB

Daily Cash Count Report

${userName} has submitted the cash count for ${formattedDate}.

Date: ${formattedDate}
Total Amount: ${formattedTotal}
Status: ${isCashCounted ? 'Cash Counted' : 'Not Counted'}

This is an automated notification. Please do not reply.
© ${year} Burn Box Operations Hub
  `.trim()

  return sendEmail({
    to,
    subject: `Daily Cash Count Report - ${formattedDate}`,
    html,
    text,
  })
}

export async function sendCashCountReminderEmail(
  to: string,
  userName: string,
  userEmail: string,
  date: string
) {
  const year = new Date().getFullYear()
  const formattedDate = new Date(date).toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>Missing Cash Count - Burn Box</title>
  <style>
    body { margin:0; padding:0; background:${BRAND.cream}; }
    a { text-decoration:none; }
    @media only screen and (max-width:600px) {
      .container { width:100% !important; }
      .px { padding-left:24px !important; padding-right:24px !important; }
      .h1 { font-size:24px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${BRAND.white};border-radius:14px;overflow:hidden;border:1px solid ${BRAND.border};">
          <tr>
            <td style="padding:0;font-size:0;line-height:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="50%" height="6" style="background:${BRAND.black};font-size:0;line-height:0;">&nbsp;</td>
                  <td width="50%" height="6" style="background:${BRAND.green};font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:32px 24px 0;">
              <img src="${process.env.NEXT_PUBLIC_APP_URL || ''}/hlogo-light.svg" alt="Burn Box Logo" width="250" height="80" style="display:block;width:250px;height:80px;" />
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <div style="height:1px;background:${BRAND.border};line-height:1px;font-size:0;">&nbsp;</div>
            </td>
          </tr>
          <tr>
            <td class="px" align="center" style="padding:32px 48px 8px;">
              <h1 class="h1" style="margin:0;font-size:28px;line-height:1.25;font-weight:700;color:${BRAND.textDark};letter-spacing:-0.4px;">
                ⚠ Missing Cash Count
              </h1>
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:28px 48px 0;">
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                <strong>${userName}</strong> has not submitted the cash count for <strong>${formattedDate}</strong>.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFF3CD;border:1px solid #FFC107;border-radius:8px;margin:20px 0;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:14px;color:${BRAND.textMuted};margin-bottom:4px;">Front Desk Staff:</div>
                    <div style="font-size:16px;font-weight:600;color:${BRAND.textDark};margin-bottom:12px;">${userName}</div>
                    <div style="font-size:14px;color:${BRAND.textMuted};margin-bottom:4px;">Email:</div>
                    <div style="font-size:16px;color:${BRAND.greenDark};margin-bottom:12px;">${userEmail}</div>
                    <div style="font-size:14px;color:${BRAND.textMuted};margin-bottom:4px;">Date:</div>
                    <div style="font-size:16px;font-weight:600;color:${BRAND.textDark};">${formattedDate}</div>
                  </td>
                </tr>
              </table>
              <p style="margin:20px 0 16px;font-size:16px;line-height:1.7;color:${BRAND.textDark};">
                Please follow up with the staff member to ensure the cash count is submitted.
              </p>
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:24px 48px 36px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:${BRAND.textMuted};">
                This is an automated notification. Please do not reply.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="background:${BRAND.cream};border-top:1px solid ${BRAND.border};padding:22px 24px;">
              <p style="margin:0 0 4px;font-size:12px;color:${BRAND.textMuted};">This is an automated message. Please do not reply.</p>
              <p style="margin:0;font-size:12px;color:#8A8A84;">&copy; ${year} Burn Box Operations Hub</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `

  const text = `
BURN BOX — OPERATIONS HUB

Missing Cash Count

${userName} has not submitted the cash count for ${formattedDate}.

Front Desk Staff: ${userName}
Email: ${userEmail}
Date: ${formattedDate}

Please follow up with the staff member to ensure the cash count is submitted.

This is an automated notification. Please do not reply.
© ${year} Burn Box Operations Hub
  `.trim()

  return sendEmail({
    to,
    subject: `⚠ Missing Cash Count - ${formattedDate}`,
    html,
    text,
  })
}
