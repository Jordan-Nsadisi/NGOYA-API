import type { off } from "node:cluster";
import prisma from "../config/prisma";
import type { ActivityLog, LogAction, LogLevel } from "../types";
import { log } from "node:console";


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

   static async getLogs(filters?: {
      userId?: string;
      action?: LogAction;
      entity?: string;
      level?: LogLevel;
      startDate?: Date;
      endDate?: Date;
      offset?: number;
      limit?: number; //pagination
   }): Promise<ActivityLog[]> {
      try {
         const data = await prisma.activityLog.findMany({
            where: {
               ...(filters?.userId ? { userId: filters.userId } : {}),
               ...(filters?.action ? { action: filters.action } : {}),
               ...(filters?.entity ? { entity: filters.entity } : {}),
               ...(filters?.level ? { level: filters.level } : {}),
               ...(filters?.startDate || filters?.endDate
                  ?
                  {
                     createdAt: {
                        ...(filters.startDate ? { gte: filters.startDate } : {}),
                        ...(filters.endDate ? { lte: filters.endDate } : {}),
                     }
                  }
                  : {}),
            },
            orderBy: { createdAt: 'desc' },
            skip: filters?.offset,
            take: filters?.limit,
         });

         return data as ActivityLog[];
      } catch (error) {
         console.error('Error in getLogs:', error);
         return [];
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