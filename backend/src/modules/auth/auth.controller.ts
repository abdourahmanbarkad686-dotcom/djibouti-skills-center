import type { Request, Response } from 'express';
import { authService } from './auth.service.js';
import { setRefreshCookie, clearRefreshCookie, REFRESH_COOKIE } from '../../config/cookies.js';
import { AppError } from '../../utils/AppError.js';
import type { RegisterInput, LoginInput, UpdateLocaleInput } from './auth.schemas.js';

export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const input = req.body as RegisterInput;

    const result = await authService.register(input, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    setRefreshCookie(res, result.refreshToken);

    res.status(201).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  },

  async login(req: Request, res: Response): Promise<void> {
    const input = req.body as LoginInput;

    const result = await authService.login(input, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    setRefreshCookie(res, result.refreshToken);

    res.status(200).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  },

  async refresh(req: Request, res: Response): Promise<void> {
    const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;

    // No cookie → not logged in. This is NORMAL, not an error.
    // Return 200 with authenticated: false so the browser doesn't log a red 401.
    if (!rawToken) {
      res.status(200).json({
        success: true,
        data: { authenticated: false },
      });
      return;
    }

    try {
      const result = await authService.refresh(rawToken, {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      });

      setRefreshCookie(res, result.refreshToken);

      res.status(200).json({
        success: true,
        data: {
          authenticated: true,
          user: result.user,
          accessToken: result.accessToken,
        },
      });
    } catch {
      // Invalid / expired / revoked token → clear the cookie, tell the client
      // they're just not authenticated. Don't leak WHY the token was bad.
      clearRefreshCookie(res);
      res.status(200).json({
        success: true,
        data: { authenticated: false },
      });
    }
  },

  async logout(req: Request, res: Response): Promise<void> {
    const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;

    if (rawToken) {
      await authService.logout(rawToken);
    }

    clearRefreshCookie(res);

    res.status(204).send();
  },

  async me(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Authentication required');
    }

    const user = await authService.getMe(req.user.userId);
    res.json({ success: true, data: { user } });
  },

  async updateLocale(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Authentication required');
    }
    const input = req.body as UpdateLocaleInput;
    const result = await authService.updateLocale(req.user.userId, input.preferredLocale);
    res.json({ success: true, data: result });
  },
};