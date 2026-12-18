import { Resend } from 'resend';
import { env } from '../config/env.js';

let resendClient = null;
if (env.resendApiKey) {
  resendClient = new Resend(env.resendApiKey);
}

/**
 * Sends transactional email via Resend.
 * In development without RESEND_API_KEY, logs safely to console without leaking in production.
 */
export async function sendEmail({ to, subject, html, text }) {
  if (!to || !subject) {
    return { delivered: false, skipped: true, reason: 'Missing recipient or subject' };
  }

  if (!resendClient) {
    if (!env.isProd) {
      if (!env.isTest) {
        console.info(`[DEV EMAIL] To: ${to} | Subject: ${subject}\n${text || ''}`);
      }
      return { delivered: true, providerId: 'dev-console', simulated: true };
    }
    return {
      delivered: false,
      error: 'Email service (RESEND_API_KEY) is not configured in production.',
    };
  }

  try {
    const response = await resendClient.emails.send({
      from: env.resendFromEmail,
      to,
      subject,
      html: html || `<p>${text || ''}</p>`,
      text: text || undefined,
    });
    if (response?.error) {
      return {
        delivered: false,
        error: response.error.message || 'Resend delivery error',
      };
    }
    return {
      delivered: true,
      providerId: response?.data?.id || 'resend',
    };
  } catch (err) {
    return {
      delivered: false,
      error: err.message || 'Failed to send email',
    };
  }
}

