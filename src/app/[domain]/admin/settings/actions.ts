"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
    name: z.string().min(2),
    logo_url: z.string().url().optional().or(z.literal("")),
    tenantId: z.string().uuid(),
});

export async function updateTenantProfile(formData: FormData) {
    const supabase = await createClient();

    const rawData = {
        name: formData.get("name"),
        logo_url: formData.get("logo_url"),
        tenantId: formData.get("tenantId"),
    };

    const validation = schema.safeParse(rawData);
    if (!validation.success) {
        return { error: "Invalid data" };
    }

    const { name, logo_url, tenantId } = validation.data;

    const { error } = await supabase
        .from("tenants")
        .update({
            name,
            logo_url: logo_url || null,
            updated_at: new Date().toISOString(),
        })
        .eq("id", tenantId);

    if (error) {
        return { error: "Failed to update profile" };
    }

    revalidatePath("/admin/settings");
    revalidatePath("/", "layout"); // Refresh everything
    return { success: true };
}
