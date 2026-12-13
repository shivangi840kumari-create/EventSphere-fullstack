import { Router } from 'express';
import * as auth from '../services/authService';

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { user, token } = await auth.register(req.body ?? {});
  res.status(201).json({ success: true, message: 'Registration successful', token, user: user.toJSON() });
});

authRouter.post('/login', async (req, res) => {
  const { user, token } = await auth.login(req.body ?? {});
  res.status(200).json({ success: true, message: 'Login successful', token, user: user.toJSON() });
});
