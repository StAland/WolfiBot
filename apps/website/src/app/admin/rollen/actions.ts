
"use server";

import { revalidatePath } from "next/cache";
import {
  createRole,
  updateRole,
  deleteRole,
  assignRole,
  unassignRole,
  activateRole,
  deactivateRole,
} from "@/lib/roles";

interface CreateRoleActionInput {
  key: string;
  name: string;
  description: string;
  permissionKeys: string[];
}

interface UpdateRoleActionInput {
  roleId: string;
  name: string;
  description: string;
  permissionKeys: string[];
}

interface RoleAssignmentInput {
  userId: string;
  roleId: string;
}

export async function createRoleAction(
  input: CreateRoleActionInput,
) {
  try {
    await createRole(input);
    revalidatePath("/admin/rollen");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Die Rolle konnte nicht erstellt werden.",
    };
  }
}

export async function updateRoleAction(
  input: UpdateRoleActionInput,
) {
  try {
    await updateRole(input);
    revalidatePath("/admin/rollen");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Die Rolle konnte nicht gespeichert werden.",
    };
  }
}

export async function deleteRoleAction(roleId: string) {
  try {
    await deleteRole(roleId);
    revalidatePath("/admin/rollen");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Die Rolle konnte nicht gelöscht werden.",
    };
  }
}

export async function assignRoleAction(
  input: RoleAssignmentInput,
) {
  try {
    await assignRole(input);
    revalidatePath("/admin/rollen");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Die Rolle konnte nicht zugewiesen werden.",
    };
  }
}

export async function unassignRoleAction(
  input: RoleAssignmentInput,
) {
  try {
    await unassignRole(input);
    revalidatePath("/admin/rollen");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Die Rollenzuweisung konnte nicht entfernt werden.",
    };
  }
}

export async function activateRoleAction(roleId: string) {
  try {
    await activateRole(roleId);
    revalidatePath("/admin/rollen");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Die Rolle konnte nicht aktiviert werden.",
    };
  }
}

export async function deactivateRoleAction(roleId: string) {
  try {
    await deactivateRole(roleId);
    revalidatePath("/admin/rollen");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Die Rolle konnte nicht deaktiviert werden.",
    };
  }
}
