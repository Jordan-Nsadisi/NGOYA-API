import type { LoginRequest, UpdateProfileRequest, Role, LogAction, RegisterRequest } from "../types";
import prisma from "../config/prisma";
import { hashPassword, comparePassword } from "../utils/password";
import { generateToken } from "../utils/jwt";
import type { Response } from "express";
import type { AuthRequest } from "../middleware/auth";
import { LogService } from "../service/logService";

export class AuthController {
   static async register(req: AuthRequest, res: Response): Promise<void> {
      try {
         const { email, password, firstName, lastName, role, phone }: RegisterRequest =
            req.body;

         if (!email || !password || !firstName || !lastName || !role || !phone) {
            res.status(400).json({
               success: false,
               error: "Champs requis manquants",
            });
            return;
         }

         //vérifier si l'utilisateur existe déjà (email ou téléphone)
         const existingUser = await prisma.user.findFirst({
            where: {
               OR: [
                  { email },
                  { phone }
               ]
            },
            select: { id: true, email: true, phone: true },
         });

         if (existingUser) {
            const field = existingUser.email === email ? "email" : "téléphone";
            res.status(409).json({
               success: false,
               error: `Un utilisateur avec cet ${field} existe déjà`,
            });

            await LogService.createLog({
               userId: undefined,
               action: "CREATE" as LogAction,
               entity: "USER",
               entityId: undefined,
               details: {
                  action: "USER_REGISTER_CONFLICT",
                  email,
                  userRole: req.body.role,
                  ipAddress: req.ip,
               },
               level: "WARN",
            });

            return;
         }

         const hashedPassword = await hashPassword(password);

         const newUser = await prisma.user.create({
            data: {
               email,
               password: hashedPassword,
               firstName,
               lastName,
               role,
               phone,
            },
            select: {
               id: true,
               email: true,
               firstName: true,
               lastName: true,
               role: true,
               phone: true,
               createdAt: true,
            },
         });

         //log de l'action
         await LogService.createLog({
            userId: newUser.id,
            action: "CREATE" as LogAction,
            entity: "USER",
            entityId: newUser.id,
            details: {
               action: "USER_REGISTERED",
               userRole: newUser.role,
               email: newUser.email,
               ipAddress: req.ip
            },
            level: "INFO",
         });

         const token = generateToken({
            userId: newUser.id,
            email: newUser.email,
            role: newUser.role as Role,
         });

         res.status(201).json({
            success: true,
            data: {
               user: newUser,
               token,
            },
         });
      } catch (error) {
         console.error("Error in register:", error);
         res.status(500).json({
            success: false,
            error: "Internal server error",
         });

         await LogService.createLog({
            userId: undefined,
            action: "CREATE" as LogAction,
            entity: "USER",
            entityId: undefined,
            details: {
               action: "USER_REGISTER_ERROR",
               error: error instanceof Error ? error.message : "Unknown error",
               ipAddress: req.ip,
            },
            level: "ERROR",
         });
      }
   }

   static async login(req: AuthRequest, res: Response): Promise<void> {
      try {
         const { email, password }: LoginRequest = req.body;

         if (!email || !password) {
            res.status(400).json({
               success: false,
               error: "L'email et le mot de passe sont requis",
            });
            return;
         }

         const user = await prisma.user.findUnique({
            where: { email },
         });

         if (!user) {
            res.status(401).json({
               success: false,
               error: "Identifiants invalides",
            });
            return;
         }

         const isPasswordValid = await comparePassword(password, user.password);

         if (!isPasswordValid) {
            res.status(401).json({
               success: false,
               error: "Identifiants invalides",
            });

            await LogService.createLog({
               userId: user.id,
               action: "LOGIN" as LogAction,
               entity: "USER",
               entityId: user.id,
               details: {
                  action: "USER_LOGIN_FAILED",
                  email: user.email,
                  userRole: user.role,
                  ipAddress: req.ip,
                  error: "Mot de passe incorrect",
               },
               level: "WARN",
            });

            return;
         }

         const token = generateToken({
            userId: user.id,
            email: user.email,
            role: user.role as Role,
         });

         const { password: _, ...userWithoutPassword } = user;

         await LogService.createLog({
            userId: user.id,
            action: "LOGIN" as LogAction,
            entity: "USER",
            entityId: user.id,
            details: {
               action: "USER_LOGIN",
               email: user.email,
               userRole: user.role,
               ipAddress: req.ip
            },
            level: "INFO",
         })

         res.json({
            success: true,
            data: {
               user: userWithoutPassword,
               token,
            },
         });
      } catch (error) {
         console.error("Error in login:", error);
         res.status(500).json({
            success: false,
            error: "Internal server error",
         });

         await LogService.createLog({
            userId: undefined,
            action: "LOGIN" as LogAction,
            entity: "USER",
            entityId: undefined,
            details: {
               action: "USER_LOGIN_ERROR",
               error: error instanceof Error ? error.message : "Unknown error",
               ipAddress: req.ip,
            },
            level: "ERROR",
         });
      }
   }

   static async getProfile(req: AuthRequest, res: Response): Promise<void> {
      try {
         const userId = req.user?.userId;

         if (!userId) {
            res.status(401).json({
               success: false,
               error: "Non autorisé",
            });
            return;
         }

         const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
               id: true,
               email: true,
               firstName: true,
               lastName: true,
               role: true,
               phone: true,
               avatarUrl: true,
               createdAt: true,
               updatedAt: true,
            },
         });

         if (!user) {
            res.status(404).json({
               success: false,
               error: "Utilisateur non trouvé",
            });
            return;
         }

         res.json({
            success: true,
            data: user,
         });
      } catch (error) {
         console.error("Error in getProfile:", error);
         res.status(500).json({
            success: false,
            error: "Internal server error",
         });
      }
   }

   static async updateProfile(req: AuthRequest, res: Response): Promise<void> {
      try {
         const userId = req.user?.userId;
         const { firstName, lastName, phone, avatarUrl }: UpdateProfileRequest = req.body;

         if (!userId) {
            res.status(401).json({
               success: false,
               error: "Non autorisé",
            });
            return;
         }

         // Vérifier si le téléphone est déjà utilisé par un autre utilisateur
         if (phone) {
            const existingUserWithPhone = await prisma.user.findFirst({
               where: {
                  phone,
                  NOT: { id: userId }
               },
               select: { id: true }
            });

            if (existingUserWithPhone) {
               res.status(409).json({
                  success: false,
                  error: "Ce numéro de téléphone est déjà utilisé",
               });

               await LogService.createLog({
                  userId: userId,
                  action: "UPDATE" as LogAction,
                  entity: "USER",
                  entityId: userId,
                  details: {
                     action: "USER_PROFILE_UPDATE_ERROR",
                     email: req.user?.email,
                     userRole: req.user?.role,
                     ipAddress: req.ip,
                     error: "Ce numéro de téléphone est déjà utilisé",
                  },
                  level: "ERROR",
               });
               return;
            }
         }

         const updateData: any = {};
         if (firstName !== undefined) updateData.firstName = firstName;
         if (lastName !== undefined) updateData.lastName = lastName;
         if (phone !== undefined) updateData.phone = phone;
         if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;

         const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData,
            select: {
               id: true,
               email: true,
               firstName: true,
               lastName: true,
               role: true,
               phone: true,
               avatarUrl: true,
               createdAt: true,
               updatedAt: true,
            },
         });

         // Log de la mise à jour
         await LogService.createLog({
            userId: userId,
            action: "UPDATE" as LogAction,
            entity: "USER",
            entityId: userId,
            details: {
               action: "USER_PROFILE_UPDATED",
               email: req.user?.email,
               userRole: req.user?.role,
               updatedFields: Object.keys(updateData),
               ipAddress: req.ip,
            },
            level: "INFO",
         });

         res.json({
            success: true,
            data: updatedUser,
         });
      } catch (error) {
         console.error("Error in updateProfile:", error);
         res.status(500).json({
            success: false,
            error: "Internal server error",
         });

         await LogService.createLog({
            userId: req.user?.userId,
            action: "UPDATE" as LogAction,
            entity: "USER",
            entityId: req.user?.userId,
            details: {
               action: "USER_PROFILE_UPDATE_ERROR",
               email: req.user?.email,
               userRole: req.user?.role,
               ipAddress: req.ip,
               error: (error as Error).message,
            },
            level: "ERROR",
         });
      }
   }

   static async logout(req: AuthRequest, res: Response): Promise<void> {
      try {
         const userId = req.user?.userId;

         if (!userId) {
            res.status(401).json({
               success: false,
               error: "Non autorisé",
            });
            return;
         }

         // Log de la déconnexion
         await LogService.createLog({
            userId: userId,
            action: "LOGOUT" as LogAction,
            entity: "USER",
            entityId: userId,
            details: {
               action: "USER_LOGOUT",
               email: req.user?.email,
               userRole: req.user?.role,
               ipAddress: req.ip || 'unknown',
            },
            level: "INFO",
         });

         res.json({
            success: true,
            message: "Déconnexion réussie",
         });
      } catch (error) {
         console.error("Error in logout:", error);
         res.status(500).json({
            success: false,
            error: "Internal server error",
         });

         await LogService.createLog({
            userId: req.user?.userId,
            action: "LOGOUT" as LogAction,
            entity: "USER",
            entityId: req.user?.userId,
            details: {
               action: "USER_LOGOUT_ERROR",
               email: req.user?.email,
               userRole: req.user?.role,
               ipAddress: req.ip || 'unknown',
               error: (error as Error).message,
            },
            level: "ERROR",
         });
      }
   }
}