export interface AuthUser {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: 'admin' | 'manager' | 'employee';
  preferred_language: string;
  avatar: string | null;
  company: {
    id: string;
    name: string;
    slug: string;
    plan: string;
    timezone: string;
    face_recognition_enabled: boolean;
    geofence_required: boolean;
    attendance_photo_required: boolean;
  };
  employee_profile?: {
    id: string;
    employee_id: string;
    has_face_encoding: boolean;
    face_photo_url: string | null;
  };
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface AuthState {
  user: AuthUser | null;
  tokens: AuthTokens | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export type AuthAction =
  | { type: 'RESTORE'; user: AuthUser; tokens: AuthTokens }
  | { type: 'LOGIN'; user: AuthUser; tokens: AuthTokens }
  | { type: 'LOGOUT' }
  | { type: 'SET_LOADING'; value: boolean }
  | { type: 'UPDATE_USER'; user: AuthUser };
