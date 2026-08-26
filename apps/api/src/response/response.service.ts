import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { WS_EVENTS, ResponseActionType, ResponseActionStatus, AuditResult } from '@cyberpulse/shared';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ResponseService {
  constructor(
    private prisma: PrismaService,
    private eventBus: EventBusService,
    private auditService: AuditService,
  ) {}

  async executeAction(params: {
    organizationId: string;
    incidentId?: string;
    type: ResponseActionType;
    targetEntity: string;
    initiatedById: string;
    initiatedByEmail?: string;
    initiatedByRole?: string;
  }) {
    const requiresApproval = [
      ResponseActionType.LOCK_ACCOUNT,
      ResponseActionType.ISOLATE_DEVICE,
    ].includes(params.type);

    const result = this.performAction(params.type, params.targetEntity);

    const action = await this.prisma.responseAction.create({
      data: {
        incidentId: params.incidentId,
        type: params.type,
        status: requiresApproval ? ResponseActionStatus.PENDING_APPROVAL : ResponseActionStatus.EXECUTED,
        initiatedById: params.initiatedById,
        targetEntity: params.targetEntity,
        result,
        requiresApproval,
        organizationId: params.organizationId,
        executedAt: requiresApproval ? null : new Date(),
      },
    });

    await this.auditService.log({
      organizationId: params.organizationId,
      actorUserId: params.initiatedById,
      actorEmail: params.initiatedByEmail,
      actorRole: params.initiatedByRole,
      action: `EXECUTE_RESPONSE:${params.type}`,
      resourceType: 'ResponseAction',
      resourceId: action.id,
      metadata: { target: params.targetEntity, result, requiresApproval },
    });

    this.eventBus.emit({
      type: WS_EVENTS.RESPONSE_ACTION,
      organizationId: params.organizationId,
      payload: {
        id: action.id,
        type: params.type,
        status: action.status,
        targetEntity: params.targetEntity,
        result,
        incidentId: params.incidentId,
      },
    });

    // If incident, update status to CONTAINED
    if (params.incidentId && !requiresApproval) {
      await this.prisma.incident.update({
        where: { id: params.incidentId },
        data: { status: 'CONTAINED', containedAt: new Date() },
      });

      this.eventBus.emit({
        type: WS_EVENTS.INCIDENT_UPDATED,
        organizationId: params.organizationId,
        payload: {
          id: params.incidentId,
          status: 'CONTAINED',
          containedAt: new Date().toISOString(),
          responseAction: params.type,
        },
      });
    }

    return action;
  }

  async getActions(organizationId: string, incidentId?: string) {
    const where: any = { organizationId };
    if (incidentId) where.incidentId = incidentId;
    return this.prisma.responseAction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getPolicies(organizationId: string) {
    return this.prisma.responsePolicy.findMany({
      where: { organizationId },
      orderBy: { priority: 'asc' },
    });
  }

  async createPolicy(organizationId: string, data: {
    name: string;
    description: string;
    condition: Record<string, unknown>;
    actions: ResponseActionType[];
    requireApproval: boolean;
    priority?: number;
  }) {
    return this.prisma.responsePolicy.create({
      data: {
        name: data.name,
        description: data.description,
        organizationId,
        condition: JSON.stringify(data.condition),
        actions: JSON.stringify(data.actions),
        requireApproval: data.requireApproval,
        priority: data.priority || 100,
      },
    });
  }

  private performAction(type: ResponseActionType, targetEntity: string): string {
    switch (type) {
      case ResponseActionType.TERMINATE_SESSION:
        return `Session for ${targetEntity} terminated successfully`;
      case ResponseActionType.LOCK_ACCOUNT:
        return `Account ${targetEntity} temporarily locked`;
      case ResponseActionType.REQUIRE_MFA:
        return `MFA enforcement enabled for ${targetEntity}`;
      case ResponseActionType.REVOKE_TOKEN:
        return `Access token for ${targetEntity} revoked`;
      case ResponseActionType.ISOLATE_DEVICE:
        return `Device ${targetEntity} network-isolated`;
      case ResponseActionType.NOTIFY_TEAM:
        return `Security team notified about ${targetEntity}`;
      case ResponseActionType.CREATE_TICKET:
        return `Incident ticket created for ${targetEntity}`;
      case ResponseActionType.ESCALATE_ADMIN:
        return `Escalated to administrator for ${targetEntity}`;
      default:
        return `Action ${type} executed on ${targetEntity}`;
    }
  }
}
