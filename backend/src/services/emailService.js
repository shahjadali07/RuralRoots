const nodemailer = require("nodemailer");
const env = require("../config/env");

let transporter = null;

function getTransporter() {
  if (process.env.NODE_ENV === "test") return null;
  if (transporter) return transporter;

  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    if (env.isProduction) {
      throw new Error("SMTP configuration is missing.");
    }
    return null;
  }

  transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  return transporter;
}

async function sendEmail({ to, subject, html, text }) {
  const mailer = getTransporter();

  if (!mailer) {
    console.info(`[RuralRoots Mail] SMTP not configured. Email to ${to} skipped in development.`);
    return { delivered: false, development: true };
  }

  const info = await mailer.sendMail({
    from: env.smtpFrom,
    to,
    subject,
    html,
    text,
  });

  return {
    delivered: true,
    messageId: info.messageId,
  };
}

async function sendVerificationOtpEmail({ to, name, otp }) {
  return sendEmail({
    to,
    subject: "Verify Your RuralRoots Account",
    text: `Hello ${name}, your RuralRoots verification OTP is ${otp}. It expires in 10 minutes.`,
    html: `       <h2>Welcome to RuralRoots, ${name}!</h2>       <p>Your email verification OTP is:</p>       <h1>${otp}</h1>       <p>This OTP expires in 10 minutes.</p>       <p>If you did not request this, please ignore this email.</p>     `,
  });
}

async function sendPasswordResetEmail({ to, name, resetUrl }) {
  return sendEmail({
    to,
    subject: "Reset Your RuralRoots Password",
    text: `Hello ${name}, reset your password using this link: ${resetUrl}`,
    html: `       <h2>Password Reset Request</h2>       <p>Hello ${name},</p>       <p>Click below to reset your RuralRoots password:</p>       <a href="${resetUrl}">Reset Password</a>       <p>If you did not request this, please ignore this email.</p>     `,
  });
}

module.exports = {
  sendVerificationOtpEmail,
  sendPasswordResetEmail,
};
