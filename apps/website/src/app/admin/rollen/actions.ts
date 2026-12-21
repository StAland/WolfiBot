
"use server";

import { revalidatePath } from "next/cache";
import {
  createRole,
  updateRole,
  deleteRole,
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
