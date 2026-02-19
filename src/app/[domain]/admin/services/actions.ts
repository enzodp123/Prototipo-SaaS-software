"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const serviceSchema = z.object({
    name: z.string().min(1, "Name is required"),
    duration_min: z.coerce.number().min(5, "Duration must be at least 5 minutes"),
    price_total: z.coerce.number().min(0, "Price cannot be negative"),
    deposit_amount: z.coerce.number().min(0, "Deposit cannot be negative"),
    active: z.boolean().optional(),
});

export async function getServices(tenantId: string) {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return data;
}

export async function createService(tenantId: string, prevState: any, formData: FormData) {
    const supabase = await createClient();

    const validatedFields = serviceSchema.safeParse({
        name: formData.get("name"),
        duration_min: formData.get("duration_min"),
        price_total: formData.get("price_total"),
        deposit_amount: formData.get("deposit_amount"),
        active: formData.get("active") === "on",
    });

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: "Missing Fields. Failed to Create Service.",
        };
    }

    const { data, error } = await supabase.from("services").insert({
        tenant_id: tenantId,
        ...validatedFields.data,
    });

    if (error) {
        return { message: "Database Error: Failed to Create Service." };
    }

    revalidatePath(`/${tenantId}/admin/services`); // Adjust path logic as needed for [domain]
    return { message: "Service created successfully", success: true };
}

export async function updateService(serviceId: string, tenantId: string, prevState: any, formData: FormData) {
    const supabase = await createClient();

    const validatedFields = serviceSchema.safeParse({
        name: formData.get("name"),
        duration_min: formData.get("duration_min"),
        price_total: formData.get("price_total"),
        deposit_amount: formData.get("deposit_amount"),
        active: formData.get("active") === "on",
    });

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: "Missing Fields. Failed to Update Service.",
        };
    }

    const { error } = await supabase
        .from("services")
        .update(validatedFields.data)
        .eq("id", serviceId)
        .eq("tenant_id", tenantId);

    if (error) {
        return { message: "Database Error: Failed to Update Service." };
    }

    revalidatePath(`/${tenantId}/admin/services`);
    return { message: "Service updated successfully", success: true };
}

export async function deleteService(serviceId: string, tenantId: string) {
    const supabase = await createClient();
    const { error } = await supabase
        .from("services")
        .delete()
        .eq("id", serviceId)
        .eq("tenant_id", tenantId);

    if (error) throw new Error(error.message);
    revalidatePath(`/${tenantId}/admin/services`);
    return { message: "Service deleted successfully" };
}
