const crypto = require('node:crypto');
const nodemailer = require('nodemailer');
const db = require('../config/database');

const emailVerificationStmts = {
  upsert: db.prepare(`
    INSERT INTO email_verifications (email, code, expiresAt, createdAt)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET
      code = excluded.code,
      expiresAt = excluded.expiresAt,
      createdAt = excluded.createdAt
  `),
  get: db.prepare('SELECT * FROM email_verifications WHERE LOWER(email) = LOWER(?)'),
  delete: db.prepare('DELETE FROM email_verifications WHERE LOWER(email) = LOWER(?)')
};

function generateNumericCode(length = 6) {
  // Generates a 6-digit cryptographically secure numeric OTP
  return crypto.randomInt(100000, 1000000).toString();
}

// Cached mail transporter instance
let cachedTransporter = null;
let etherealAccount = null;

/**
 * Resolves or initializes the appropriate email transporter based on environment configuration.
 * Supports:
 *  1. Custom SMTP Server (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE)
 *  2. Gmail with App Password (GMAIL_USER, GMAIL_APP_PASSWORD)
 *  3. Resend API via SMTP (RESEND_API_KEY)
 *  4. Automatic Ethereal Email test account fallback when no SMTP keys are present
 */
async function getMailTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  // 1. Resend API via SMTP (smtp.resend.com)
  if (process.env.RESEND_API_KEY) {
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.resend.com',
      port: 465,
      secure: true,
      auth: {
        user: 'resend',
        pass: process.env.RESEND_API_KEY
      }
    });
    console.log('📧 [EmailService] Configured via Resend SMTP transport.');
    return cachedTransporter;
  }

  // 2. Custom Standard SMTP
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS || process.env.SMTP_PASSWORD
      }
    });
    console.log(`📧 [EmailService] Configured via custom SMTP server (${process.env.SMTP_HOST}:${port}, user: ${process.env.SMTP_USER}).`);
    return cachedTransporter;
  }

  // 3. Gmail App Password
  const gmailUser = process.env.GMAIL_USER || process.env.EMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_PASS || process.env.EMAIL_PASS;
  if (gmailUser && gmailPass) {
    cachedTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass
      }
    });
    console.log(`📧 [EmailService] Configured via Gmail transport (${gmailUser}).`);
    return cachedTransporter;
  }

  // 4. SendGrid SMTP
  if (process.env.SENDGRID_API_KEY) {
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      secure: false,
      auth: {
        user: 'apikey',
        pass: process.env.SENDGRID_API_KEY
      }
    });
    console.log('📧 [EmailService] Configured via SendGrid SMTP transport.');
    return cachedTransporter;
  }

  // 5. Automatic Ethereal Email test account fallback for development/testing
  try {
    if (!etherealAccount) {
      etherealAccount = await nodemailer.createTestAccount();
    }
    cachedTransporter = nodemailer.createTransport({
      host: etherealAccount.smtp.host,
      port: etherealAccount.smtp.port,
      secure: etherealAccount.smtp.secure,
      auth: {
        user: etherealAccount.user,
        pass: etherealAccount.pass
      }
    });
    console.log('\n' + '─'.repeat(64));
    console.log('📧 [EmailService] Initialized Ethereal SMTP test account for email delivery.');
    console.log(`   Test User: ${etherealAccount.user}`);
    console.log('   💡 To receive live emails in your real inbox, add SMTP credentials');
    console.log('      (e.g. SMTP_HOST/SMTP_USER/SMTP_PASS or GMAIL_APP_PASSWORD) to .env');
    console.log('─'.repeat(64) + '\n');
    return cachedTransporter;
  } catch (testErr) {
    console.error('Failed to initialize test email account:', testErr);
    return null;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates an accessible, Starbucks-themed HTML email template for email verification.
 */
function buildVerificationEmailHtml({ name, code, expiresInMinutes, email }) {
  const recipientName = escapeHtml(name ? name.trim() : 'Team Member');
  const safeEmail = escapeHtml(email);
  const safeCode = escapeHtml(code);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your OrderHub Verification Code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f2ee; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f2ee; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 540px; background-color: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e5e3dc; box-shadow: 0 4px 14px rgba(0,0,0,0.06);">
          <!-- Header Banner -->
          <tr>
            <td style="background-color: #1E3932; padding: 26px 32px; text-align: left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="display: inline-block; width: 34px; height: 34px; background-color: #00754A; border-radius: 50%; text-align: center; line-height: 34px; color: #ffffff; font-weight: bold; font-size: 16px; vertical-align: middle;">☕</span>
                    <span style="color: #ffffff; font-size: 19px; font-weight: 700; letter-spacing: -0.4px; vertical-align: middle; margin-left: 10px;">OrderHub</span>
                  </td>
                  <td align="right">
                    <span style="display: inline-block; padding: 4px 10px; background-color: #2b5148; color: #d4e9e2; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; border-radius: 12px;">Team Access</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 36px 32px 28px 32px;">
              <h1 style="margin: 0 0 12px 0; font-size: 22px; font-weight: 700; color: #1E3932; letter-spacing: -0.5px;">
                Verify Your Work Email
              </h1>
              <p style="margin: 0 0 18px 0; font-size: 15px; line-height: 1.6; color: #374151;">
                Hello <strong>${recipientName}</strong>,
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                Your manager has created an OrderHub account for you (<strong style="color: #1E3932;">${safeEmail}</strong>). Please enter the 6-digit verification code below to confirm your email and sign in to your assigned workplace:
              </p>

              <!-- Verification Code Card -->
              <div style="background-color: #f0fdf4; border: 2px dashed #00754A; border-radius: 16px; padding: 24px; text-align: center; margin: 26px 0;">
                <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #00754A; margin-bottom: 8px;">
                  Verification Code
                </div>
                <div style="font-family: 'SF Mono', Consolas, Monaco, monospace; font-size: 38px; font-weight: 800; letter-spacing: 10px; color: #1E3932; padding: 4px 0;">
                  ${safeCode}
                </div>
                <div style="font-size: 12px; color: #006241; margin-top: 8px; font-weight: 600;">
                  ⏱ Valid for ${expiresInMinutes} minutes
                </div>
              </div>

              <p style="margin: 0 0 16px 0; font-size: 13px; line-height: 1.5; color: #6b7280;">
                Enter this code on the verification screen to activate your account and view live store orders.
              </p>
              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #9ca3af; border-top: 1px solid #f3f4f6; padding-top: 16px;">
                🔒 If you did not expect this email, please contact your store manager. Never share your verification code with anyone.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #fbfaf8; padding: 20px 32px; border-top: 1px solid #edebe9; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #9ca3af;">
                OrderHub • Workplace Operations & Order Fulfillment System
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildVerificationEmailText({ name, code, expiresInMinutes, email }) {
  const recipientName = name ? name.trim() : 'Team Member';
  return `OrderHub - Team Member Email Verification

Hello ${recipientName},

Your manager has created an OrderHub account for you (${email}).
Please enter the following 6-digit verification code to confirm your email and complete your sign in:

    ${code}

This code is valid for ${expiresInMinutes} minutes.

Enter this code on the sign-in screen to activate your account and access live store orders.
If you did not attempt to sign in, please notify your store manager.
`;
}

const emailService = {
  /**
   * Generates, stores, and dispatches a 6-digit verification code to the user's email.
   * @param {string} email
   * @param {string} name
   * @param {number} expiresInMinutes
   * @returns {Promise<{ success: boolean, code: string, email: string, expiresAt: string, messageId?: string, previewUrl?: string }>}
   */
  async sendVerificationCode(email, name = '', expiresInMinutes = 15) {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) {
      throw new Error('Email is required to send verification code');
    }

    const code = generateNumericCode(6);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + expiresInMinutes * 60 * 1000).toISOString();
    const createdAt = now.toISOString();

    // 1. Persist OTP in SQLite immediately
    emailVerificationStmts.upsert.run(cleanEmail, code, expiresAt, createdAt);

    // 2. Prepare sender and recipient details
    const fromAddress =
      process.env.SMTP_FROM ||
      process.env.RESEND_FROM ||
      process.env.EMAIL_FROM ||
      process.env.GMAIL_USER ||
      '"OrderHub Verification" <no-reply@orderhub.com>';

    const htmlContent = buildVerificationEmailHtml({ name, code, expiresInMinutes, email: cleanEmail });
    const textContent = buildVerificationEmailText({ name, code, expiresInMinutes, email: cleanEmail });

    let messageId = null;
    let previewUrl = null;

    try {
      const transporter = await getMailTransporter();
      if (transporter) {
        const info = await transporter.sendMail({
          from: fromAddress,
          to: cleanEmail,
          subject: `Your OrderHub Verification Code: ${code}`,
          text: textContent,
          html: htmlContent
        });

        messageId = info.messageId;
        previewUrl = nodemailer.getTestMessageUrl(info);
      }
    } catch (sendErr) {
      console.error(`⚠️ [EmailService] Email dispatch to ${cleanEmail} failed:`, sendErr.message || sendErr);
    }

    // 3. Terminal log for development debugging only (never log OTPs in production)
    if (process.env.NODE_ENV !== 'production') {
      console.log('\n' + '═'.repeat(64));
      console.log('📬 [OrderHub] TEAM MEMBER EMAIL VERIFICATION DISPATCH');
      console.log('═'.repeat(64));
      console.log(`Recipient : ${name ? `${name} <${cleanEmail}>` : cleanEmail}`);
      console.log(`OTP Code  : \x1b[1m\x1b[32m${code}\x1b[0m`);
      console.log(`Validity  : ${expiresInMinutes} minutes (Expires: ${new Date(expiresAt).toLocaleTimeString()})`);
      if (messageId) {
        console.log(`MessageId : ${messageId}`);
      }
      if (previewUrl) {
        console.log(`Preview   : \x1b[34m${previewUrl}\x1b[0m`);
      }
      console.log('═'.repeat(64) + '\n');
    }

    return {
      success: true,
      email: cleanEmail,
      expiresAt,
      messageId
    };
  },

  /**
   * Validates a provided verification code against the stored database record.
   * @param {string} email
   * @param {string} inputCode
   * @returns {{ success: boolean, error?: string }}
   */
  verifyCode(email, inputCode) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanInput = (inputCode || '').trim();

    if (!cleanEmail || !cleanInput) {
      return { success: false, error: 'Email and verification code are required.' };
    }

    const record = emailVerificationStmts.get.get(cleanEmail);
    if (!record) {
      return {
        success: false,
        error: 'No active verification code found for this email. Please request a new code.'
      };
    }

    // Check expiration
    const expiryTime = new Date(record.expiresAt).getTime();
    if (Date.now() > expiryTime) {
      emailVerificationStmts.delete.run(cleanEmail);
      return {
        success: false,
        error: 'This verification code has expired. Please request a new code.'
      };
    }

    // Timing-safe comparison to prevent timing attacks
    const storedCodeBuf = Buffer.from(record.code);
    const inputCodeBuf = Buffer.from(cleanInput);

    if (
      storedCodeBuf.length !== inputCodeBuf.length ||
      !crypto.timingSafeEqual(storedCodeBuf, inputCodeBuf)
    ) {
      return {
        success: false,
        error: 'Invalid verification code. Please check your email and try again.'
      };
    }

    // Code verified: delete used verification record
    emailVerificationStmts.delete.run(cleanEmail);

    return { success: true };
  },

  /**
   * Cleans up an existing verification code for an email.
   * @param {string} email
   */
  clearCode(email) {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (cleanEmail) {
      emailVerificationStmts.delete.run(cleanEmail);
    }
  }
};

module.exports = emailService;
