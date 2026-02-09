import prisma from "../config/prisma";
import type { ActivityLog, LogAction, LogLevel } from "../types";


interface CreatLogParams {
   userId?: string;
   action: LogAction;
   entity?: string;
   entityId?: string;
   details?: any;
   level: LogLevel;
}

//controlleur (service) pour la gestion des logs d'activité
export class LogService {

   static async createLog(params: CreatLogParams): Promise<ActivityLog | null> {
      try {
         const data = await prisma.activityLog.create({
            data: {
               userId: params.userId,
               action: params.action,
               entity: params.entity,
               entityId: params.entityId,
               details: params.details,
               level: params.level,
               createdAt: new Date(),
            }
         })

         return data as ActivityLog;

      } catch (error) {
         console.error('Error in createLog:', error);
         return null;
      }
   }

   static async getLogsByUserId(userId: string): Promise<ActivityLog[]> {
      try {
         const logs = await prisma.activityLog.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
         });
         return logs as ActivityLog[];
      } catch (error) {
         console.error('Error in getLogsByUserId:', error);
         return [];
      }
   }
}