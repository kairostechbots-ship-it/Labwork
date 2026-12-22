export type UserRole =
  | 'admin'
  | 'receptionist'
  | 'editor'
  | 'patient';

export type StaffRole = Exclude<UserRole, 'patient'>;

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StaffUser
  extends Omit<AdminUser, 'role'> {
  role: StaffRole;
}

export interface UserMutationResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export interface UserCreateInput {
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  isActive?: boolean;
}

export interface UserUpdateInput {
  name?: string;
  email?: string;
  password?: string;
  role?: StaffRole;
  isActive?: boolean;
}

export type UserStatus = 'active' | 'inactive';

export interface UserFilters {
  search?: string;
  role?: StaffRole;
  status?: UserStatus;
}

export interface ApiResponse<T> {
  data: T;
}

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrador',
  receptionist: 'Recepcionista',
  editor: 'Editor',
  patient: 'Paciente',
};

export const USER_ROLE_DESCRIPTIONS: Record<
  StaffRole,
  string
> = {
  admin: 'Acceso general al panel administrativo.',
  receptionist: 'Gestión operativa de sucursales asignadas.',
  editor: 'Administración de contenido del sitio.',
};

export const USER_STATUS_LABELS: Record<
  UserStatus,
  string
> = {
  active: 'Activo',
  inactive: 'Inactivo',
};

export const USER_PASSWORD_MIN_LENGTH = 12;

export const USER_PASSWORD_MAX_BYTES = 72;

export const USERS_PAGE_SIZE = 15;

// Roles habilitados para crear nuevas cuentas.
// Los demás se habilitarán cuando estén definidos sus permisos.
export const CREATABLE_USER_ROLES: StaffRole[] = [
  'admin',
];