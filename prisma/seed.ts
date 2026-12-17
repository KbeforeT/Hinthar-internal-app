import { PrismaClient, UserStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export const ALL_PERMISSIONS = [
  "dashboard.view",
  "students.read",
  "students.write",
  "academic.read",
  "academic.write",
  "attendance.read",
  "attendance.write",
  "finance.read",
  "finance.write",
  "staff.invite",
  "staff.manage",
  "roles.manage",
  "audit.read",
] as const;

export const ADMIN_PERMISSIONS = [
  "dashboard.view",
  "students.read",
  "students.write",
  "academic.read",
  "academic.write",
  "attendance.read",
  "attendance.write",
  "finance.read",
  "finance.write",
  "audit.read",
] as const;

async function main() {
  const founderEmail = (
    process.env.SUPER_ADMIN_EMAIL ||
    process.env.FOUNDER_EMAIL ||
    "kthu00415@gmail.com"
  )
    .trim()
    .toLowerCase();

  const founderName = (
    process.env.SUPER_ADMIN_NAME ||
    process.env.FOUNDER_NAME ||
    "Hinthar Founder"
  ).trim();

  const founderPassword =
    process.env.SUPER_ADMIN_PASSWORD ||
    process.env.FOUNDER_PASSWORD ||
    "ChangeMe!12345";

  const adminEmail = (process.env.ADMIN_EMAIL || "kyawtu2324@gmail.com")
    .trim()
    .toLowerCase();

  const org = await prisma.organization.upsert({
    where: { slug: "hinthar-education" },
    update: { name: "Hinthar Education" },
    create: {
      name: "Hinthar Education",
      slug: "hinthar-education",
    },
  });

  const campus = await prisma.campus.upsert({
    where: {
      organizationId_code: {
        organizationId: org.id,
        code: "CMP-SP",
      },
    },
    update: {
      name: "Shwe Padauk Campus",
      isActive: true,
      timezone: "Asia/Yangon",
    },
    create: {
      organizationId: org.id,
      code: "CMP-SP",
      name: "Shwe Padauk Campus",
      isActive: true,
      timezone: "Asia/Yangon",
    },
  });

  const founderRole = await prisma.role.upsert({
    where: {
      organizationId_name: {
        organizationId: org.id,
        name: "Founder",
      },
    },
    update: {
      description: "Organization-wide owner with full permissions across all campuses",
      isSystem: true,
      isFounder: true,
    },
    create: {
      organizationId: org.id,
      name: "Founder",
      description: "Organization-wide owner with full permissions across all campuses",
      isSystem: true,
      isFounder: true,
    },
  });

  for (const permission of ALL_PERMISSIONS) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permission: {
          roleId: founderRole.id,
          permission,
        },
      },
      update: {},
      create: {
        roleId: founderRole.id,
        permission,
      },
    });
  }

  const adminRole = await prisma.role.upsert({
    where: {
      organizationId_name: {
        organizationId: org.id,
        name: "Admin",
      },
    },
    update: {
      description: "Campus & executive admin without Founder governance controls",
      isSystem: true,
      isFounder: false,
    },
    create: {
      organizationId: org.id,
      name: "Admin",
      description: "Campus & executive admin without Founder governance controls",
      isSystem: true,
      isFounder: false,
    },
  });

  for (const permission of ADMIN_PERMISSIONS) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permission: {
          roleId: adminRole.id,
          permission,
        },
      },
      update: {},
      create: {
        roleId: adminRole.id,
        permission,
      },
    });
  }

  const passwordHash = await bcrypt.hash(founderPassword, 12);

  async function upsertMember(email: string, name: string, roleId: string, campusId: string | null) {
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        organizationId: org.id,
        name,
        status: UserStatus.ACTIVE,
        emailVerified: new Date(),
      },
      create: {
        organizationId: org.id,
        name,
        email,
        passwordHash,
        status: UserStatus.ACTIVE,
        emailVerified: new Date(),
      },
    });

    const existingMembership = await prisma.membership.findFirst({
      where: { userId: user.id, campusId },
    });

    if (existingMembership) {
      if (existingMembership.roleId !== roleId) {
        await prisma.membership.update({
          where: { id: existingMembership.id },
          data: { roleId },
        });
      }
    } else {
      await prisma.membership.create({
        data: { userId: user.id, roleId, campusId },
      });
    }

    return user;
  }

  const founderUser = await upsertMember(founderEmail, founderName, founderRole.id, null);
  await upsertMember(adminEmail, "Hinthar Admin", adminRole.id, campus.id);

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      actorId: founderUser.id,
      action: "SEED_INITIALIZED",
      targetType: "Organization",
      targetId: org.id,
      campusId: campus.id,
      metadata: {
        founderEmail,
        adminEmail,
        campusCode: campus.code,
      },
    },
  });

  console.log(
    `Seeded org="${org.name}", campus="${campus.code}", founder="${founderEmail}", admin="${adminEmail}"`,
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
