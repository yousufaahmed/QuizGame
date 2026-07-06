import api from './api';
import type { TokenResponse, User } from '../types';

export interface RegisterPayload {
  email: string;
  username: string;
  password: string;
  avatar: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface GuestPayload {
  username: string;
  avatar: string;
}

export interface ProfileUpdatePayload {
  username?: string;
  avatar?: string;
}

const authService = {
  register: (data: RegisterPayload) =>
    api.post<TokenResponse>('/auth/register', data).then((r) => r.data),

  login: (data: LoginPayload) =>
    api.post<TokenResponse>('/auth/login', data).then((r) => r.data),

  guest: (data: GuestPayload) =>
    api.post<TokenResponse>('/auth/guest', data).then((r) => r.data),

  me: () =>
    api.get<User>('/auth/me').then((r) => r.data),

  getProfile: () =>
    api.get<User>('/profile').then((r) => r.data),

  updateProfile: (data: ProfileUpdatePayload) =>
    api.patch<User>('/profile', data).then((r) => r.data),
};

export default authService;
