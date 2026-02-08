export type Role = "CLIENT" | "DRIVER" | "ADMIN";

export type VehicleType = "STANDARD" | "PREMIUM";

export type RideStatus = "REQUESTED" | "ACCEPTED" | "ONGOING" | "COMPLETED" | "CANCELLED";

export type LogLevel = "INFO" | "WARN" | "ERROR";

export type LogAction = "LOGIN" | "LOGOUT" | "CREATE" | "UPDATE" | "DELETE" | "CANCEL_RIDE" | "ACCEPT_RIDE" | "PAYMENT_SUCCESS" | "PAYMENT_FAILED";

export interface User {
   id: string;
   firstName: string;
   lastName: string;
   email: string;
   phone: string;
   avatarUrl?: string;
   password: string;
   role: Role;
   createdAt: Date;
   updatedAt: Date;

   vehicle?: Vehicle;
   driverLocation?: DriverLocation;
   ridesAsClient?: Ride[];
   ridesAsDriver?: Ride[];
   activityLogs?: ActivityLog[];
}

export interface Vehicle {
   id: string;
   driverId: string;
   model: string;
   plateNumber: string;
   color: string;
   type: VehicleType;

   driver?: User;
}

export interface DriverLocation {
   id: string;
   driverId: string;
   latitude: string;
   longitude: string;
   isOnline: boolean;
   updatedAt: Date;

   driver?: User;
}

export interface Ride {
   id: string;
   clientId: string;
   driverId?: string;
   status: RideStatus;
   pickupAddress: string;
   pickupLat: number;
   pickupLng: number;
   dropoffAddress: string;
   dropoffLat: number;
   dropoffLng: number;
   price: number;
   createdAt: Date;

   client?: User;
   driver?: User;
}

export interface ActivityLog {
   id: string;
   userId?: string;
   action: LogAction;
   entity?: string;
   entityId?: string;
   details?: any; // JSON type
   level: LogLevel;
   createdAt: Date;

   user?: User;
}



export interface AuthPayload {
   userId: string;
   email: string;
   role: Role;
}

export interface RegisterRequest {
   firstName: string;
   lastName: string;
   email: string;
   phone: string;
   password: string;
   role: Role;
   avatarUrl?: string;
}

export interface LoginRequest {
   email: string;
   password: string;
}

export interface UpdateProfileRequest {
   firstName?: string;
   lastName?: string;
   phone?: string;
   avatarUrl?: string;
}

export interface AuthRequest extends Request {
   user?: AuthPayload;
   ip?: string;
}



export type CreateUserInput = Omit<User, 'id' | 'createdAt' | 'updatedAt' | 'vehicle' | 'driverLocation' | 'ridesAsClient' | 'ridesAsDriver' | 'activityLogs'>;

export type UpdateUserInput = Partial<Omit<CreateUserInput, 'email' | 'phone'>>;

export type CreateRideInput = Omit<Ride, 'id' | 'createdAt' | 'status' | 'driverId' | 'client' | 'driver'>;

export type CreateVehicleInput = Omit<Vehicle, 'id' | 'driver'>;

export type UpdateDriverLocationInput = Pick<DriverLocation, 'latitude' | 'longitude' | 'isOnline'>;