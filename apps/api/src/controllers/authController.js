import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { env } from '../config/env.js';
import { invalidateCacheByPrefix } from '../config/cache.js';
import { User, WebsiteSettings } from '../models/index.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { STRONG_PASSWORD_REGEX } from '../utils/validators.js';
import { logAudit } from '../middlewares/audit.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10).optional(),
});

function parseCookieHeader(cookieHeader = '') {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function setAuthCookies(res, tokens) {
  const isProd = env.nodeEnv === 'production';
  const sessionMaxAgeMs = 30 * 60 * 1000;
  res.cookie('cms_access_token', tokens.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: sessionMaxAgeMs,
    path: '/',
  });
  res.cookie('cms_refresh_token', tokens.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: sessionMaxAgeMs,
    path: '/api/v1/auth',
  });
}

function clearAuthCookies(res) {
  const isProd = env.nodeEnv === 'production';
  res.clearCookie('cms_access_token', { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/' });
  res.clearCookie('cms_refresh_token', { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/api/v1/auth' });
}

function issueTokens(user) {
  const tv = Number(user.tokenVersion ?? 0);
  const accessToken = jwt.sign(
    { sub: String(user._id), email: user.email, tv },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
  const refreshToken = jwt.sign(
    { sub: String(user._id), type: 'refresh', tv },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
  return { accessToken, refreshToken };
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail, deletedAt: null })
      .select('+passwordHash')
      .populate('role');

    if (!user || !user.isActive || !user.role) {
      await logAudit({ ip: req.ip, headers: req.headers, user: { email: normalizedEmail } }, 'LOGIN_FAILED', 'auth', null, {
        reason: 'account_unavailable',
      });
      return sendError(res, 'Invalid email or password', 401);
    }

    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
      await logAudit({ ip: req.ip, headers: req.headers, user: { id: String(user._id), email: user.email } }, 'LOGIN_BLOCKED', 'auth', user._id, {
        reason: 'account_locked',
      });
      return sendError(res, 'Account temporarily locked due to repeated failed login attempts. Please try again later.', 423);
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      const nextAttempts = Number(user.failedLoginAttempts || 0) + 1;
      user.failedLoginAttempts = nextAttempts;
      if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        user.failedLoginAttempts = 0;
        await user.save();
        await logAudit({ ip: req.ip, headers: req.headers, user: { id: String(user._id), email: user.email } }, 'ACCOUNT_LOCKED', 'auth', user._id);
        return sendError(res, 'Account temporarily locked due to repeated failed login attempts. Please try again later.', 423);
      }
      await user.save();
      await logAudit({ ip: req.ip, headers: req.headers, user: { id: String(user._id), email: user.email } }, 'LOGIN_FAILED', 'auth', user._id, {
        attempts: nextAttempts,
      });
      return sendError(res, 'Invalid email or password', 401);
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const tokens = issueTokens(user);
    setAuthCookies(res, tokens);
    const permissions = Array.from(
      new Set([...(user.role.permissions || []), ...(user.customPermissions || [])])
    );

    req.user = { id: String(user._id), email: user.email };
    await logAudit(req, 'LOGIN', 'auth', user._id);

    return sendSuccess(res, {
      ...tokens,
      user: {
        id: String(user._id),
        fullName: user.fullName,
        email: user.email,
        avatarUrl: user.avatarUrl || '',
        role: {
          id: String(user.role._id),
          name: user.role.name,
          slug: user.role.slug,
        },
        permissions,
      },
    }, 'Login successful');
  } catch (err) {
    return next(err);
  }
}

export async function refresh(req, res) {
  try {
    const cookies = parseCookieHeader(req.headers.cookie || '');
    const refreshToken = req.body?.refreshToken || cookies.cms_refresh_token || '';
    if (!refreshToken) {
      return sendError(res, 'Refresh token required', 401);
    }
    const decoded = jwt.verify(refreshToken, env.jwtRefreshSecret);
    if (decoded.type !== 'refresh') {
      return sendError(res, 'Invalid refresh token', 401);
    }
    const user = await User.findOne({ _id: decoded.sub, deletedAt: null, isActive: true }).populate('role');
    if (!user || !user.role) {
      return sendError(res, 'Invalid account', 401);
    }
    if (Number(user.tokenVersion ?? 0) !== Number(decoded.tv ?? 0)) {
      return sendError(res, 'Refresh token has been revoked', 401);
    }
    const tokens = issueTokens(user);
    setAuthCookies(res, tokens);
    return sendSuccess(res, tokens, 'Token refreshed');
  } catch {
    return sendError(res, 'Invalid or expired refresh token', 401);
  }
}

export async function logout(req, res, next) {
  try {
    if (req.user?.id) {
      await User.updateOne({ _id: req.user.id }, { $inc: { tokenVersion: 1 } });
      invalidateCacheByPrefix(`auth:user:${req.user.id}`);
      await logAudit(req, 'LOGOUT', 'auth', req.user.id);
    }
    clearAuthCookies(res);
    return sendSuccess(res, null, 'Logged out successfully');
  } catch (err) {
    return next(err);
  }
}

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  avatarUrl: z.string().max(500).optional().default(''),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6).max(128),
  newPassword: z
    .string()
    .regex(
      STRONG_PASSWORD_REGEX,
      'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
    ),
});

export async function me(req, res) {
  return sendSuccess(res, { user: req.user }, 'Current user');
}

export async function updateProfile(req, res, next) {
  try {
    const { fullName, email, avatarUrl } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    const conflict = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user.id },
      deletedAt: null,
    }).lean();
    if (conflict) {
      return sendError(res, 'Email is already in use by another account', 409);
    }

    const user = await User.findOneAndUpdate(
      { _id: req.user.id, deletedAt: null },
      { fullName: fullName.trim(), email: normalizedEmail, avatarUrl: avatarUrl || '' },
      { new: true }
    ).populate('role');

    if (!user) return sendError(res, 'User not found', 404);
    invalidateCacheByPrefix(`auth:user:${req.user.id}`);
    await logAudit(req, 'UPDATE_PROFILE', 'auth', user._id);

    const permissions = Array.from(
      new Set([...(user.role?.permissions || []), ...(user.customPermissions || [])])
    );

    return sendSuccess(
      res,
      {
        user: {
          id: String(user._id),
          fullName: user.fullName,
          email: user.email,
          avatarUrl: user.avatarUrl || '',
          role: {
            id: String(user.role._id),
            name: user.role.name,
            slug: user.role.slug,
          },
          permissions,
        },
      },
      'Profile updated successfully'
    );
  } catch (err) {
    return next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findOne({ _id: req.user.id, deletedAt: null }).select('+passwordHash');
    if (!user) return sendError(res, 'User not found', 404);

    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) {
      return sendError(res, 'Current password is incorrect', 400);
    }

    const salt = await bcrypt.genSalt(12);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
    await user.save();
    invalidateCacheByPrefix(`auth:user:${user._id}`);
    clearAuthCookies(res);
    await logAudit(req, 'CHANGE_PASSWORD', 'auth', user._id);

    return sendSuccess(res, null, 'Password changed successfully');
  } catch (err) {
    return next(err);
  }
}

export const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  code: z.string().trim().regex(/^\d{6}$/, 'Reset code must be 6 digits'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128)
    .regex(STRONG_PASSWORD_REGEX, 'Password must include uppercase, lowercase, number, and special character'),
});

function hashResetCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

async function deliverResetCode(user, code) {
  const channels = [];
  let settings = null;
  try {
    settings = await WebsiteSettings.findOne({ key: 'default', deletedAt: null })
      .select('telegramBotToken telegramChatId schoolName')
      .lean();
  } catch {
    // continue without settings
  }

  const schoolLabel = settings?.schoolName?.en || 'School Portal';
  const subject = `${schoolLabel} — Password Reset Code`;
  const textBody = `Your password reset verification code is: ${code}\n\nThis code expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.`;
  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;color:#0f172a;">
      <h2 style="margin:0 0 8px;color:#0a2558;">${schoolLabel}</h2>
      <p style="margin:0 0 16px;font-size:14px;color:#475569;">Use the 6-digit verification code below to reset your password:</p>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:16px;text-align:center;margin:16px 0;">
        <span style="font-size:28px;font-weight:700;letter-spacing:8px;color:#0a2558;font-family:monospace;">${code}</span>
      </div>
      <p style="margin:0;font-size:12px;color:#64748b;">This code expires in 15 minutes. If you did not request a reset, please ignore this email.</p>
    </div>
  `;

  // 1. SMTP Email via Nodemailer (Gmail / custom SMTP)
  if (env.smtpUser && env.smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpSecure,
        auth: {
          user: env.smtpUser,
          pass: env.smtpPass,
        },
      });
      await transporter.sendMail({
        from: env.mailFrom || `"${schoolLabel}" <${env.smtpUser}>`,
        to: user.email,
        subject,
        text: textBody,
        html: htmlBody,
      });
      channels.push('email');
    } catch (err) {
      console.error('[AUTH] SMTP email delivery failed:', err?.message || err);
    }
  }

  // 2. Resend Email API fallback (if configured via RESEND_API_KEY)
  if (!channels.includes('email') && env.resendApiKey) {
    try {
      const fromAddr = env.mailFrom || 'onboarding@resend.dev';
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [user.email],
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });
      if (resp.ok) channels.push('email');
      else console.error('[AUTH] Resend email delivery failed:', resp.status);
    } catch (err) {
      console.error('[AUTH] Resend email delivery error:', err?.message || err);
    }
  }

  // 3. School Telegram Bot (if configured in WebsiteSettings)
  try {
    if (settings?.telegramBotToken && settings?.telegramChatId) {
      const tgText = `🔐 *${schoolLabel} — Password Reset Code*\nAccount: \`${user.email}\`\nCode: \`${code}\`\nExpires in 15 minutes.`;
      const tgResp = await fetch(
        `https://api.telegram.org/bot${settings.telegramBotToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: settings.telegramChatId,
            text: tgText,
            parse_mode: 'Markdown',
          }),
        }
      );
      if (tgResp.ok) channels.push('telegram');
    }
  } catch {
    // ignore telegram errors
  }

  if (env.nodeEnv !== 'production') {
    console.log(`[AUTH] Password reset code for ${user.email}: ${code} (channels: ${channels.join(', ') || 'none'}, expires in 15m)`);
  }
  return channels;
}

export async function forgotPassword(req, res, next) {
  try {
    const normalizedEmail = String(req.body.email || '').toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail, deletedAt: null });

    if (!user) {
      return sendError(res, 'User not found in the system. Please check your email address.', 404);
    }
    if (!user.isActive) {
      return sendError(res, 'This account is inactive. Please contact the administrator.', 403);
    }

    const code = String(crypto.randomInt(100000, 1000000));
    user.resetCodeHash = hashResetCode(code);
    user.resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    user.resetCodeAttempts = 0;
    await user.save();

    const channels = await deliverResetCode(user, code);
    await logAudit(
      { ip: req.ip, headers: req.headers, user: { id: String(user._id), email: user.email } },
      'PASSWORD_RESET_REQUESTED',
      'auth',
      user._id,
      { channels }
    );

    if (channels.length === 0 && env.nodeEnv === 'production') {
      return sendError(
        res,
        'Email service is not configured on the server. Please configure SMTP_USER and SMTP_PASS.',
        503
      );
    }

    const payload = { sent: true, channels };
    let msg = 'A 6-digit reset code has been sent.';
    if (channels.includes('email') && channels.includes('telegram')) {
      msg = 'A 6-digit reset code has been sent to your email and school Telegram.';
    } else if (channels.includes('email')) {
      msg = 'A 6-digit reset code has been sent to your email.';
    } else if (channels.includes('telegram')) {
      msg = 'A 6-digit reset code has been sent to your school Telegram.';
    } else if (env.nodeEnv !== 'production') {
      payload.devResetCode = code;
      msg = 'Email SMTP is not configured yet. Use the local dev code below, or configure SMTP_USER & SMTP_PASS in apps/api/.env to send real emails.';
    }
    return sendSuccess(res, payload, msg);
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const normalizedEmail = String(req.body.email || '').toLowerCase().trim();
    const { code, newPassword } = req.body;

    const user = await User.findOne({ email: normalizedEmail, deletedAt: null, isActive: true }).select(
      '+passwordHash +resetCodeHash +resetCodeExpiresAt +resetCodeAttempts'
    );
    if (!user || !user.resetCodeHash || !user.resetCodeExpiresAt) {
      return sendError(res, 'Invalid or expired reset code', 400);
    }

    if (user.resetCodeExpiresAt.getTime() < Date.now()) {
      user.resetCodeHash = null;
      user.resetCodeExpiresAt = null;
      user.resetCodeAttempts = 0;
      await user.save();
      return sendError(res, 'Reset code has expired. Please request a new code.', 400);
    }

    if (Number(user.resetCodeAttempts || 0) >= 5) {
      user.resetCodeHash = null;
      user.resetCodeExpiresAt = null;
      await user.save();
      return sendError(res, 'Too many invalid attempts. Please request a new reset code.', 429);
    }

    const candidateHash = Buffer.from(hashResetCode(code), 'hex');
    const storedHash = Buffer.from(user.resetCodeHash, 'hex');
    const isMatch = candidateHash.length === storedHash.length && crypto.timingSafeEqual(candidateHash, storedHash);

    if (!isMatch) {
      user.resetCodeAttempts = Number(user.resetCodeAttempts || 0) + 1;
      await user.save();
      return sendError(res, 'Invalid reset code', 400);
    }

    const salt = await bcrypt.genSalt(12);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.resetCodeHash = null;
    user.resetCodeExpiresAt = null;
    user.resetCodeAttempts = 0;
    await user.save();

    invalidateCacheByPrefix(`auth:user:${user._id}`);
    clearAuthCookies(res);
    await logAudit(
      { ip: req.ip, headers: req.headers, user: { id: String(user._id), email: user.email } },
      'PASSWORD_RESET_COMPLETED',
      'auth',
      user._id
    );

    return sendSuccess(res, null, 'Password reset successfully. You can now sign in.');
  } catch (err) {
    return next(err);
  }
}
