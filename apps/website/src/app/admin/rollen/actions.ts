
"use server";

import { revalidatePath } from "next/cache";
import { createRole } from "@/lib/roles";

interface CreateRoleActionInput {
  key: string;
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

    return {
      success: true,
    };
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
