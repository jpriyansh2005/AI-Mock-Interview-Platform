const nodemailer = require('nodemailer');

/**
 * Send password recovery/reset email to user.
 * Supports SMTP transport if configured in environment, otherwise logs to terminal console.
 *
 * @param {string} email - Recipient email address
 * @param {string} resetUrl - Complete reset password link URL
 */
const sendResetEmail = async (email, resetUrl) => {
  const isSmtpConfigured = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #047857; margin-bottom: 20px; font-weight: 700;">Reset Your InterviewAI Password</h2>
      <p style="font-size: 16px; color: #374151; line-height: 1.5;">Hello,</p>
      <p style="font-size: 16px; color: #374151; line-height: 1.5;">We received a request to reset your InterviewAI account password.</p>
      <p style="font-size: 16px; color: #374151; line-height: 1.5;">Click the button below to create a new password:</p>
      <div style="margin: 30px 0;">
        <a href="${resetUrl}" style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block;">Reset Password</a>
      </div>
      <p style="color: #6b7280; font-size: 14px; line-height: 1.5;">This link will expire in 15 minutes.</p>
      <p style="color: #6b7280; font-size: 14px; line-height: 1.5;">If you did not request a password reset, you can safely ignore this email.</p>
      <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
      <p style="color: #9ca3af; font-size: 12px; line-height: 1.5;">Regards,<br />InterviewAI Team</p>
    </div>
  `;

  const text = `
Hello,

We received a request to reset your InterviewAI account password.

Click the link below to create a new password:
${resetUrl}

This link will expire in 15 minutes.

If you did not request a password reset, you can safely ignore this email.

Regards,
InterviewAI Team
  `;

  if (isSmtpConfigured) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || '"InterviewAI" <noreply@interviewai.com>',
      to: email,
      subject: 'Reset Your InterviewAI Password',
      text,
      html,
    });
  } else {
    // Development fallback
    console.log('\n================================================================');
    console.log('📨 PASSWORD RESET EMAIL (DEVELOPMENT MODE)');
    console.log(`To: ${email}`);
    console.log(`Subject: Reset Your InterviewAI Password`);
    console.log(`Link: ${resetUrl}`);
    console.log('================================================================\n');
  }
};

module.exports = { sendResetEmail };
