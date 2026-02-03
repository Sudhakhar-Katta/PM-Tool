import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  addDays,
  subDays,
  startOfMonth,
} from "date-fns";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting seed...");

  // Clean up existing data
  await prisma.activityLog.deleteMany();
  await prisma.aiRun.deleteMany();
  await prisma.timesheetEntry.deleteMany();
  await prisma.projectUpdate.deleteMany();
  await prisma.monthlyGoal.deleteMany();
  await prisma.project.deleteMany();
  await prisma.supportTicket.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.reportLink.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.team.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  console.log("✅ Cleaned up existing data");

  // Create demo organization
  const org = await prisma.organization.create({
    data: {
      name: "BTIS Corporation",
      slug: "btis-corp",
    },
  });

  console.log("✅ Created organization:", org.name);

  // Create demo users
  const hashedPassword = await bcrypt.hash("password123", 10);

  const adminUser = await prisma.user.create({
    data: {
      email: "admin@acme.com",
      name: "Alex Admin",
      password: hashedPassword,
      role: "ADMIN",
      organizationId: org.id,
    },
  });

  const managerUser = await prisma.user.create({
    data: {
      email: "manager@acme.com",
      name: "Morgan Manager",
      password: hashedPassword,
      role: "MANAGER",
      organizationId: org.id,
    },
  });

  const memberUser = await prisma.user.create({
    data: {
      email: "member@acme.com",
      name: "Sam Member",
      password: hashedPassword,
      role: "MEMBER",
      organizationId: org.id,
    },
  });

  console.log("✅ Created users");

  // Create teams
  const teams = await Promise.all([
    prisma.team.create({
      data: {
        name: "Project Atlas",
        purpose: "Migration of legacy ERP systems to cloud platform",
        ownerUserId: adminUser.id,
        organizationId: org.id,
        ownerEmail: "sophia.brown@company.com",
        ownerPhone: "+1-555-789-0343",
        trelloLink: "https://trello.com/b/atlas",
        tfsLink: "https://dev.azure.com/company/atlas",
      },
    }),
    prisma.team.create({
      data: {
        name: "Project Orion",
        purpose: "Cross-platform mobile app for customer engagement",
        ownerUserId: managerUser.id,
        organizationId: org.id,
        ownerEmail: "liam.johnson@company.com",
        ownerPhone: "+1-555-234-5678",
        trelloLink: "https://trello.com/b/orion",
        tfsLink: "https://dev.azure.com/company/orion",
      },
    }),
    prisma.team.create({
      data: {
        name: "Project Phoenix",
        purpose: "Complete redesign of public website with modern UI",
        ownerUserId: adminUser.id,
        organizationId: org.id,
        ownerEmail: "emma.wilson@company.com",
        ownerPhone: "+1-555-876-4321",
      },
    }),
    prisma.team.create({
      data: {
        name: "Project Nova",
        purpose: "ML recommendation engine for e-commerce",
        ownerUserId: memberUser.id,
        organizationId: org.id,
        ownerEmail: "ethan.carter@company.com",
      },
    }),
    prisma.team.create({
      data: {
        name: "Project Horizon",
        purpose: "Advanced analytics dashboards for supply chain",
        ownerUserId: adminUser.id,
        organizationId: org.id,
        ownerEmail: "olivia.martinez@company.com",
      },
    }),
  ]);

  console.log("✅ Created 5 teams");

  // Create employees
  const employees = await Promise.all([
    prisma.employee.create({
      data: {
        name: "Chloe Martinez",
        email: "chloe.martinez@brightedge.io",
        title: "QA Analyst",
        teamId: teams[0].id,
        organizationId: org.id,
        startDate: subDays(new Date(), 365),
        status: "ACTIVE",
        city: "Austin",
        state: "TX",
        phone: "512-202-0998",
        softwareSkills: "Selenium, Postman, JIRA, TestRail",
      },
    }),
    prisma.employee.create({
      data: {
        name: "David Chen",
        email: "david.chen@quantumlogic.com",
        title: "DevOps Engineer",
        teamId: teams[1].id,
        organizationId: org.id,
        startDate: subDays(new Date(), 730),
        status: "ACTIVE",
        city: "New York",
        state: "NY",
        phone: "917-555-8871",
        softwareSkills: "AWS, Terraform, Jenkins, Ansible, Linux, Python",
      },
    }),
    prisma.employee.create({
      data: {
        name: "Emily Brown",
        email: "emily.brown@alphastack.com",
        title: "UI/UX Designer",
        teamId: teams[2].id,
        organizationId: org.id,
        startDate: subDays(new Date(), 180),
        status: "ACTIVE",
        city: "Chicago",
        state: "IL",
        phone: "312-789-4433",
        softwareSkills: "Figma, Adobe XD, Sketch",
      },
    }),
    prisma.employee.create({
      data: {
        name: "Alex Morgan",
        email: "alex.morgan@company.com",
        title: "Business Analyst",
        teamId: teams[3].id,
        organizationId: org.id,
        startDate: subDays(new Date(), 400),
        status: "ACTIVE",
        city: "San Francisco",
        state: "CA",
        softwareSkills: "Excel, SQL, Power BI, Tableau",
      },
    }),
    prisma.employee.create({
      data: {
        name: "Sara Lee",
        email: "sara.lee@company.com",
        title: "Marketing Manager",
        teamId: teams[4].id,
        organizationId: org.id,
        startDate: subDays(new Date(), 90),
        status: "ACTIVE",
        city: "Seattle",
        state: "WA",
        softwareSkills: "HubSpot, Google Analytics, Salesforce",
      },
    }),
  ]);

  console.log("✅ Created 5 employees");

  // Create projects
  const projects = await Promise.all([
    prisma.project.create({
      data: {
        name: "Employee Onboarding System",
        description: "Web app to automate onboarding of new hires",
        status: "IN_PROGRESS",
        priority: "HIGH",
        teamId: teams[0].id,
        ownerEmployeeId: employees[0].id,
        organizationId: org.id,
        deadline: addDays(new Date(), 45),
        effortHours: 120,
        comments: "Development phase, testing started",
      },
    }),
    prisma.project.create({
      data: {
        name: "Marketing Website Revamp",
        description: "Complete redesign of corporate marketing site",
        status: "PLANNING",
        priority: "MEDIUM",
        teamId: teams[2].id,
        ownerEmployeeId: employees[2].id,
        organizationId: org.id,
        deadline: addDays(new Date(), 60),
        effortHours: 200,
      },
    }),
    prisma.project.create({
      data: {
        name: "Customer Feedback Dashboard",
        description: "Real-time customer feedback visualization",
        status: "COMPLETED",
        priority: "CRITICAL",
        teamId: teams[3].id,
        ownerEmployeeId: employees[3].id,
        organizationId: org.id,
        deadline: subDays(new Date(), 5),
        effortHours: 150,
      },
    }),
    prisma.project.create({
      data: {
        name: "Internal Chat Tool Upgrade",
        description: "Upgrade internal communication tools",
        status: "ON_HOLD",
        priority: "LOW",
        teamId: teams[1].id,
        ownerEmployeeId: employees[1].id,
        organizationId: org.id,
        deadline: addDays(new Date(), 90),
        effortHours: 80,
        comments: "Blocked by vendor integration",
      },
    }),
    prisma.project.create({
      data: {
        name: "Payroll Upgrade",
        description: "Automate payroll workflow for efficiency",
        status: "IN_PROGRESS",
        priority: "HIGH",
        teamId: teams[0].id,
        ownerEmployeeId: employees[3].id,
        organizationId: org.id,
        deadline: addDays(new Date(), 30),
        effortHours: 100,
      },
    }),
  ]);

  console.log("✅ Created 5 projects");

  // Create incidents
  await Promise.all([
    prisma.incident.create({
      data: {
        title: "Users unable to log in for over 2 hours",
        system: "Authentication Service",
        severity: "SEV2",
        status: "RESOLVED",
        startedAt: subDays(new Date(), 3),
        endedAt: subDays(new Date(), 3),
        ticketNumber: "ADO789001",
        teamId: teams[0].id,
        downtimeHours: 2.5,
        impactDollars: 10000,
        impactCategory: "Agents",
        lobsImpacted: "Agents, SLAs",
        businessImpact: "Agents couldn't log cases",
        rootCause: "Uncaught exception",
        rcCategory: "Category A",
        organizationId: org.id,
      },
    }),
    prisma.incident.create({
      data: {
        title: "Stale customer data across systems",
        system: "Data Sync Service",
        severity: "SEV3",
        status: "RESOLVED",
        startedAt: subDays(new Date(), 5),
        endedAt: subDays(new Date(), 5),
        ticketNumber: "ADO789002",
        teamId: teams[1].id,
        downtimeHours: 2,
        impactDollars: 2000,
        impactCategory: "BTIS Staff",
        lobsImpacted: "Customer Records",
        rootCause: "Cron job misconfiguration",
        rcCategory: "Category B",
        organizationId: org.id,
      },
    }),
    prisma.incident.create({
      data: {
        title: "Payments failed during checkout",
        system: "Payment Gateway",
        severity: "SEV1",
        status: "RESOLVED",
        startedAt: subDays(new Date(), 1),
        endedAt: subDays(new Date(), 1),
        ticketNumber: "ADO789003",
        teamId: teams[2].id,
        downtimeHours: 0.75,
        impactDollars: 12000,
        impactCategory: "Agents",
        lobsImpacted: "Sales, Customer Complaints",
        rootCause: "Service overload",
        rcCategory: "Category A",
        organizationId: org.id,
      },
    }),
  ]);

  console.log("✅ Created 3 incidents");

  // Create support tickets
  await Promise.all([
    prisma.supportTicket.create({
      data: {
        title: "Rate Information Changes",
        description: "Font Issue - Rate information not displaying correctly",
        category: "BUG",
        priority: "HIGH",
        status: "OPEN",
        ticketNumber: "1234",
        severity: "P1",
        application: "Bonds",
        reportedBy: "Vishnu",
        organizationId: org.id,
      },
    }),
    prisma.supportTicket.create({
      data: {
        title: "Rate API returning incorrect data",
        description: "API Issue - Rate API returning incorrect data",
        category: "BUG",
        priority: "MEDIUM",
        status: "OPEN",
        ticketNumber: "1239",
        severity: "P2",
        application: "Bonds",
        reportedBy: "Anil",
        organizationId: org.id,
      },
    }),
    prisma.supportTicket.create({
      data: {
        title: "Display formatting issue",
        description: "Font Issue - Display formatting",
        category: "BUG",
        priority: "HIGH",
        status: "OPEN",
        ticketNumber: "1236",
        severity: "P1",
        application: "Bonds",
        reportedBy: "Sharief",
        organizationId: org.id,
      },
    }),
    prisma.supportTicket.create({
      data: {
        title: "Application Review screen issue",
        description: "Font Issue - Application review screen",
        category: "BUG",
        priority: "LOW",
        status: "OPEN",
        ticketNumber: "1235",
        severity: "P4",
        application: "Bonds Underwriter",
        reportedBy: "Arun",
        organizationId: org.id,
      },
    }),
  ]);

  console.log("✅ Created 4 support tickets");

  // Create monthly goals
  const currentMonth = startOfMonth(new Date());
  await Promise.all([
    prisma.monthlyGoal.create({
      data: {
        title: "Automate payroll workflow for efficiency",
        month: currentMonth,
        status: "IN_PROGRESS",
        ownerTeamId: teams[0].id,
        organizationId: org.id,
        area: "Finance",
        priority: 1,
        baName: "Alex Morgan",
        projectId: projects[4].id,
        adoNumber: "ADO-1012",
        beforePercent: 25,
        afterPercent: 62,
        qaGoals: "Gross-to-net calc; net pay accuracy",
      },
    }),
    prisma.monthlyGoal.create({
      data: {
        title: "Lift Q3 engagement by 25%",
        month: currentMonth,
        status: "COMPLETED",
        ownerTeamId: teams[4].id,
        organizationId: org.id,
        area: "Marketing",
        priority: 2,
        baName: "Sara Lee",
        adoNumber: "ADO-2045",
        beforePercent: 40,
        afterPercent: 71,
        qaGoals: "Attribution accuracy; campaign ROI",
      },
    }),
    prisma.monthlyGoal.create({
      data: {
        title: "Reduce warehouse downtime",
        month: currentMonth,
        status: "NOT_STARTED",
        ownerTeamId: teams[1].id,
        organizationId: org.id,
        area: "Operations",
        priority: 3,
        baName: "Mike Ross",
        adoNumber: "ADO-3110",
        beforePercent: 10,
        afterPercent: 10,
        qaGoals: "Shipment flows; SLA compliance",
      },
    }),
    prisma.monthlyGoal.create({
      data: {
        title: "Shorten sales cycle 10%",
        month: currentMonth,
        status: "COMPLETED",
        ownerTeamId: teams[3].id,
        organizationId: org.id,
        area: "Sales",
        priority: 1,
        baName: "Emily Clark",
        adoNumber: "ADO-4121",
        beforePercent: 50,
        afterPercent: 92,
        qaGoals: "Pipeline data quality",
      },
    }),
    prisma.monthlyGoal.create({
      data: {
        title: "Tighten privileged access",
        month: currentMonth,
        status: "AT_RISK",
        ownerTeamId: teams[2].id,
        organizationId: org.id,
        area: "Security",
        priority: 1,
        baName: "David Chen",
        adoNumber: "ADO-5309",
        beforePercent: 45,
        afterPercent: 45,
        qaGoals: "MFA fallback; audit log",
        aiRiskFlag: true,
      },
    }),
  ]);

  console.log("✅ Created 5 monthly goals");

  // Create Power BI reports
  await Promise.all([
    prisma.reportLink.create({
      data: {
        title: "Monthly Revenue Report",
        url: "https://app.powerbi.com/reports/monthly-revenue",
        stream: "Sales Analytics",
        workspace: "Global Reports",
        pages: 5,
        sources: "Sales DB, CRM System",
        schemaName: "sales_schema",
        schedule: "Every Monday",
        frequency: "Weekly",
        lob: "Retail",
        stakeholder: "Sales Director",
        isActive: true,
        organizationId: org.id,
      },
    }),
    prisma.reportLink.create({
      data: {
        title: "Customer Behavior Analysis",
        url: "https://app.powerbi.com/reports/customer-behavior",
        stream: "Customer Insights",
        workspace: "Marketing Workspace",
        pages: 8,
        sources: "Web Analytics, CRM",
        schemaName: "customer_data",
        schedule: "1st of every month",
        frequency: "Monthly",
        lob: "Marketing",
        stakeholder: "CMO",
        isActive: true,
        organizationId: org.id,
      },
    }),
    prisma.reportLink.create({
      data: {
        title: "Warehouse Performance",
        url: "https://app.powerbi.com/reports/warehouse-perf",
        stream: "Operations Metrics",
        workspace: "Ops Dashboard",
        pages: 10,
        sources: "Inventory DB, Logistics API",
        schemaName: "operations_schema",
        schedule: "Every Friday",
        frequency: "Weekly",
        lob: "Operations",
        stakeholder: "VP Operations",
        isActive: true,
        organizationId: org.id,
      },
    }),
  ]);

  console.log("✅ Created 3 Power BI reports");

  // Create timesheet entries
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const date = subDays(today, i);
    if (date.getDay() !== 0 && date.getDay() !== 6) {
      for (const employee of employees.slice(0, 3)) {
        await prisma.timesheetEntry.create({
          data: {
            date,
            hours: 6 + Math.random() * 3,
            notes: i === 0 ? "Working on sprint tasks" : undefined,
            employeeId: employee.id,
            projectId: projects[Math.floor(Math.random() * 3)].id,
            organizationId: org.id,
          },
        });
      }
    }
  }

  console.log("✅ Created timesheet entries");

  console.log("\n🎉 Seed completed successfully!");
  console.log("\n📝 Demo credentials:");
  console.log("   Email: admin@acme.com");
  console.log("   Password: password123");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
