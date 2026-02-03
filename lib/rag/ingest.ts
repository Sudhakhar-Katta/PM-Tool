/**
 * RAG Ingestion Pipeline
 * 
 * Converts internal database entities into text chunks for RAG retrieval.
 * Each entity is transformed into readable, structured text that can be
 * searched and retrieved by the AI assistant.
 */

import { db } from "@/lib/db";
import { embedText, serializeEmbedding } from "./embed";
import { format } from "date-fns";

// ============================================================================
// Types
// ============================================================================

export type SourceType = "project" | "incident" | "support" | "goal" | "team";

export type ChunkData = {
  sourceType: SourceType;
  sourceId: string;
  title: string;
  content: string;
  metadata?: Record<string, any>;
};

// ============================================================================
// Configuration
// ============================================================================

const MAX_CHUNK_LENGTH = 4000; // Characters per chunk (roughly 800-1000 tokens)
const OVERLAP_LENGTH = 200; // Character overlap between chunks

// ============================================================================
// Text Builders
// ============================================================================

/**
 * Build readable text from a project and its updates
 */
async function buildProjectText(projectId: string): Promise<ChunkData[]> {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      team: { select: { name: true } },
      owner: { select: { name: true, email: true } },
      updates: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          author: { select: { name: true } },
        },
      },
    },
  });

  if (!project) return [];

  const updates = project.updates
    .map(
      (u) =>
        `[${format(u.createdAt, "yyyy-MM-dd")}] ${u.author.name}: ${u.text}`
    )
    .join("\n");

  const content = `
PROJECT: ${project.name}
ID: ${project.id}
Team: ${project.team.name}
Owner: ${project.owner?.name || "Unassigned"}
Status: ${project.status}
Priority: ${project.priority}
Deadline: ${project.deadline ? format(project.deadline, "yyyy-MM-dd") : "No deadline set"}
Created: ${format(project.createdAt, "yyyy-MM-dd")}

DESCRIPTION:
${project.description || "No description provided."}

${project.comments ? `COMMENTS:\n${project.comments}\n` : ""}
${
  project.riskScore
    ? `RISK SCORE: ${project.riskScore}/100\nRISK EXPLANATION: ${project.riskExplanation || "N/A"}\n`
    : ""
}
${
  updates
    ? `RECENT UPDATES:\n${updates}`
    : "No recent updates."
}
`.trim();

  return [
    {
      sourceType: "project",
      sourceId: project.id,
      title: `Project: ${project.name}`,
      content,
      metadata: {
        teamId: project.teamId,
        status: project.status,
        priority: project.priority,
        hasDeadline: !!project.deadline,
      },
    },
  ];
}

/**
 * Build readable text from an incident
 */
async function buildIncidentText(incidentId: string): Promise<ChunkData[]> {
  const incident = await db.incident.findUnique({
    where: { id: incidentId },
    include: {
      team: { select: { name: true } },
      assignedTo: { select: { name: true } },
    },
  });

  if (!incident) return [];

  const duration = incident.endedAt
    ? `${Math.round((incident.endedAt.getTime() - incident.startedAt.getTime()) / (1000 * 60 * 60))} hours`
    : "Ongoing";

  const content = `
INCIDENT: ${incident.title}
ID: ${incident.id}
Ticket Number: ${incident.ticketNumber || "N/A"}
System/Service: ${incident.system}
Severity: ${incident.severity}
Status: ${incident.status}
Team: ${incident.team?.name || "Unassigned"}
Assigned To: ${incident.assignedTo?.name || "Unassigned"}

TIMELINE:
Started: ${format(incident.startedAt, "yyyy-MM-dd HH:mm")}
Ended: ${incident.endedAt ? format(incident.endedAt, "yyyy-MM-dd HH:mm") : "Ongoing"}
Duration: ${duration}
${incident.downtimeHours ? `Downtime Hours: ${incident.downtimeHours}h` : ""}

IMPACT:
${incident.impact || "No impact description provided."}
${incident.impactDollars ? `Financial Impact: $${incident.impactDollars.toLocaleString()}` : ""}
${incident.impactCategory ? `Impact Category: ${incident.impactCategory}` : ""}
${incident.lobsImpacted ? `LOBs Impacted: ${incident.lobsImpacted}` : ""}
${incident.businessImpact ? `Business Impact: ${incident.businessImpact}` : ""}

ROOT CAUSE:
${incident.rootCause || "Root cause not yet identified."}
${incident.rcCategory ? `Root Cause Category: ${incident.rcCategory}` : ""}

RESOLUTION:
${incident.resolution || "Not yet resolved."}
`.trim();

  return [
    {
      sourceType: "incident",
      sourceId: incident.id,
      title: `Incident: ${incident.title}`,
      content,
      metadata: {
        severity: incident.severity,
        status: incident.status,
        system: incident.system,
        resolved: !!incident.endedAt,
      },
    },
  ];
}

/**
 * Build readable text from a support ticket
 */
async function buildSupportTicketText(ticketId: string): Promise<ChunkData[]> {
  const ticket = await db.supportTicket.findUnique({
    where: { id: ticketId },
    include: {
      assignedTo: { select: { name: true } },
    },
  });

  if (!ticket) return [];

  const content = `
SUPPORT TICKET: ${ticket.title}
ID: ${ticket.id}
Ticket Number: ${ticket.ticketNumber || "N/A"}
Category: ${ticket.category}
Priority: ${ticket.priority}
Severity: ${ticket.severity || "N/A"}
Status: ${ticket.status}
Application: ${ticket.application || "N/A"}
Reported By: ${ticket.reportedBy || "Unknown"}
Assigned To: ${ticket.assignedTo?.name || "Unassigned"}

TIMELINE:
Opened: ${format(ticket.openedAt, "yyyy-MM-dd HH:mm")}
${ticket.closedAt ? `Closed: ${format(ticket.closedAt, "yyyy-MM-dd HH:mm")}` : "Status: Still open"}

DESCRIPTION:
${ticket.description || "No description provided."}

${
  ticket.aiSuggestedCategory || ticket.aiSuggestedPriority
    ? `AI SUGGESTIONS:
Suggested Category: ${ticket.aiSuggestedCategory || "N/A"}
Suggested Priority: ${ticket.aiSuggestedPriority || "N/A"}
${ticket.aiResponseDraft ? `Draft Response: ${ticket.aiResponseDraft}` : ""}`
    : ""
}
`.trim();

  return [
    {
      sourceType: "support",
      sourceId: ticket.id,
      title: `Support Ticket: ${ticket.title}`,
      content,
      metadata: {
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        resolved: ticket.status === "RESOLVED" || ticket.status === "CLOSED",
      },
    },
  ];
}

/**
 * Build readable text from a monthly goal
 */
async function buildGoalText(goalId: string): Promise<ChunkData[]> {
  const goal = await db.monthlyGoal.findUnique({
    where: { id: goalId },
    include: {
      ownerTeam: { select: { name: true } },
      project: { select: { name: true } },
    },
  });

  if (!goal) return [];

  const content = `
MONTHLY GOAL: ${goal.title}
ID: ${goal.id}
Month: ${format(goal.month, "MMMM yyyy")}
Area: ${goal.area || "General"}
Priority: ${goal.priority || "N/A"}
Status: ${goal.status}
Owner Team: ${goal.ownerTeam.name}
${goal.project ? `Related Project: ${goal.project.name}` : ""}
${goal.baName ? `Business Analyst: ${goal.baName}` : ""}
${goal.adoNumber ? `ADO Number: ${goal.adoNumber}` : ""}

DESCRIPTION:
${goal.description || "No description provided."}

METRICS:
Target: ${goal.metricTarget || "No target defined"}
Actual: ${goal.metricActual || "Not measured yet"}
${goal.beforePercent !== null ? `Before: ${goal.beforePercent}%` : ""}
${goal.afterPercent !== null ? `After: ${goal.afterPercent}%` : ""}

${goal.qaGoals ? `QA GOALS:\n${goal.qaGoals}` : ""}

${
  goal.aiProgressSummary
    ? `AI ANALYSIS:
Progress Summary: ${goal.aiProgressSummary}
At Risk: ${goal.aiRiskFlag ? "Yes" : "No"}`
    : ""
}
`.trim();

  return [
    {
      sourceType: "goal",
      sourceId: goal.id,
      title: `Goal: ${goal.title}`,
      content,
      metadata: {
        month: format(goal.month, "yyyy-MM"),
        status: goal.status,
        area: goal.area,
        teamId: goal.ownerTeamId,
      },
    },
  ];
}

/**
 * Build readable text from a team
 */
async function buildTeamText(teamId: string): Promise<ChunkData[]> {
  const team = await db.team.findUnique({
    where: { id: teamId },
    include: {
      owner: { select: { name: true } },
      employees: {
        select: { name: true, title: true, status: true },
        where: { status: "ACTIVE" },
      },
      projects: {
        select: { name: true, status: true },
        where: { status: { in: ["PLANNING", "IN_PROGRESS", "ON_HOLD"] } },
        take: 10,
      },
    },
  });

  if (!team) return [];

  const employeeList = team.employees
    .map((e) => `- ${e.name} (${e.title})`)
    .join("\n");

  const projectList = team.projects
    .map((p) => `- ${p.name} [${p.status}]`)
    .join("\n");

  const content = `
TEAM: ${team.name}
ID: ${team.id}
Purpose: ${team.purpose || "No purpose defined"}
Owner: ${team.owner.name}
Contact Email: ${team.ownerEmail || "N/A"}
Contact Phone: ${team.ownerPhone || "N/A"}

LINKS:
${team.trelloLink ? `Trello: ${team.trelloLink}` : ""}
${team.tfsLink ? `TFS: ${team.tfsLink}` : ""}
${team.toolsLinks ? `Other Tools: ${team.toolsLinks}` : ""}

ACTIVE MEMBERS (${team.employees.length}):
${employeeList || "No active members"}

ACTIVE PROJECTS (${team.projects.length}):
${projectList || "No active projects"}
`.trim();

  return [
    {
      sourceType: "team",
      sourceId: team.id,
      title: `Team: ${team.name}`,
      content,
      metadata: {
        memberCount: team.employees.length,
        projectCount: team.projects.length,
      },
    },
  ];
}

// ============================================================================
// Chunking
// ============================================================================

/**
 * Split long content into overlapping chunks
 */
function splitIntoChunks(data: ChunkData): ChunkData[] {
  const { content } = data;

  if (content.length <= MAX_CHUNK_LENGTH) {
    return [data];
  }

  const chunks: ChunkData[] = [];
  let start = 0;
  let chunkIndex = 0;

  while (start < content.length) {
    const end = Math.min(start + MAX_CHUNK_LENGTH, content.length);
    const chunkContent = content.slice(start, end);

    chunks.push({
      ...data,
      title: `${data.title} (Part ${chunkIndex + 1})`,
      content: chunkContent,
      metadata: {
        ...data.metadata,
        chunkIndex,
        totalChunks: Math.ceil(content.length / (MAX_CHUNK_LENGTH - OVERLAP_LENGTH)),
      },
    });

    start = end - OVERLAP_LENGTH;
    chunkIndex++;
  }

  return chunks;
}

// ============================================================================
// Main Ingestion Functions
// ============================================================================

/**
 * Ingest a single entity into the knowledge base
 */
export async function ingestEntity(
  organizationId: string,
  sourceType: SourceType,
  sourceId: string
): Promise<number> {
  // Build text based on source type
  let chunkData: ChunkData[];

  switch (sourceType) {
    case "project":
      chunkData = await buildProjectText(sourceId);
      break;
    case "incident":
      chunkData = await buildIncidentText(sourceId);
      break;
    case "support":
      chunkData = await buildSupportTicketText(sourceId);
      break;
    case "goal":
      chunkData = await buildGoalText(sourceId);
      break;
    case "team":
      chunkData = await buildTeamText(sourceId);
      break;
    default:
      throw new Error(`Unknown source type: ${sourceType}`);
  }

  if (chunkData.length === 0) {
    return 0;
  }

  // Split into chunks if needed
  const allChunks = chunkData.flatMap(splitIntoChunks);

  // Delete existing chunks for this source
  await db.knowledgeChunk.deleteMany({
    where: {
      organizationId,
      sourceType,
      sourceId,
    },
  });

  // Generate embeddings and store chunks
  let storedCount = 0;

  for (const chunk of allChunks) {
    try {
      const embedding = await embedText(chunk.content);

      await db.knowledgeChunk.create({
        data: {
          organizationId,
          sourceType: chunk.sourceType,
          sourceId: chunk.sourceId,
          title: chunk.title,
          content: chunk.content,
          embedding: serializeEmbedding(embedding),
          metadata: chunk.metadata ? JSON.stringify(chunk.metadata) : null,
        },
      });

      storedCount++;
    } catch (error) {
      console.error(`Failed to ingest chunk for ${sourceType}/${sourceId}:`, error);
    }
  }

  return storedCount;
}

/**
 * Ingest all entities of a given type for an organization
 */
export async function ingestAllByType(
  organizationId: string,
  sourceType: SourceType
): Promise<{ total: number; ingested: number }> {
  let entityIds: string[];

  switch (sourceType) {
    case "project":
      entityIds = (
        await db.project.findMany({
          where: { organizationId },
          select: { id: true },
        })
      ).map((e) => e.id);
      break;
    case "incident":
      entityIds = (
        await db.incident.findMany({
          where: { organizationId },
          select: { id: true },
        })
      ).map((e) => e.id);
      break;
    case "support":
      entityIds = (
        await db.supportTicket.findMany({
          where: { organizationId },
          select: { id: true },
        })
      ).map((e) => e.id);
      break;
    case "goal":
      entityIds = (
        await db.monthlyGoal.findMany({
          where: { organizationId },
          select: { id: true },
        })
      ).map((e) => e.id);
      break;
    case "team":
      entityIds = (
        await db.team.findMany({
          where: { organizationId },
          select: { id: true },
        })
      ).map((e) => e.id);
      break;
    default:
      throw new Error(`Unknown source type: ${sourceType}`);
  }

  let ingested = 0;

  for (const id of entityIds) {
    const count = await ingestEntity(organizationId, sourceType, id);
    ingested += count;
  }

  return { total: entityIds.length, ingested };
}

/**
 * Ingest all entities for an organization
 */
export async function ingestAll(
  organizationId: string
): Promise<Record<SourceType, { total: number; ingested: number }>> {
  const sourceTypes: SourceType[] = ["project", "incident", "support", "goal", "team"];
  const results: Record<SourceType, { total: number; ingested: number }> = {} as any;

  for (const sourceType of sourceTypes) {
    results[sourceType] = await ingestAllByType(organizationId, sourceType);
  }

  return results;
}

/**
 * Delete all knowledge chunks for an organization
 */
export async function clearKnowledgeBase(organizationId: string): Promise<number> {
  const result = await db.knowledgeChunk.deleteMany({
    where: { organizationId },
  });
  return result.count;
}
