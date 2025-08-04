const TOKEN_KEY = 'visa_admin_token';
const REFRESH_TOKEN_KEY = 'visa_admin_refresh_token';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  refresh: string;
  access: string;
  email: string;
  username: string;
  is_superuser: boolean;
}

export interface User {
  email: string;
  username: string;
  is_superuser: boolean;
}

// Token management
export const getAccessToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

export const getRefreshToken = (): string | null => {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
};

export const setTokens = (access: string, refresh: string): void => {
  localStorage.setItem(TOKEN_KEY, access);
  localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
};

export const clearTokens = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
};

export const isAuthenticated = (): boolean => {
  const token = getAccessToken();
  return !!token;
};

// Parse JWT token to get user info (basic parsing, not verification)
export const getCurrentUser = (): User | null => {
  const token = getAccessToken();
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      email: payload.email || '',
      username: payload.username || payload.email || '',
      is_superuser: payload.is_superuser || false,
    };
  } catch {
    return null;
  }
};

// Auth API functions
export const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  const response = await fetch('https://spring.rexhad.co/api/admin/login/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Login failed: ${error}`);
  }

  const data = await response.json();
  
  // Store tokens
  setTokens(data.access, data.refresh);
  
  return data;
};

export const logout = async (): Promise<void> => {
  const refreshToken = getRefreshToken();
  
  if (refreshToken) {
    try {
      await fetch('https://spring.rexhad.co/api/admin/logout/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh: refreshToken }),
      });
    } catch (error) {
      // Even if logout fails on server, clear local tokens
      console.warn('Logout request failed:', error);
    }
  }
  
  clearTokens();
};

export const refreshAccessToken = async (): Promise<string> => {
  const refreshToken = getRefreshToken();
  
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const response = await fetch('https://spring.rexhad.co/api/admin/token/refresh/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh: refreshToken }),
  });

  if (!response.ok) {
    clearTokens();
    throw new Error('Token refresh failed');
  }

  const data = await response.json();
  setTokens(data.access, refreshToken);
  
  return data.access;
};