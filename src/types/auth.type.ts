export interface AuthTokenPayload {
  user_id: string;
  organization_id: string;
  email: string;
  role_id: string;
  role_name: string;
  name: string;
  organization_name: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}
