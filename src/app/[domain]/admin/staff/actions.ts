"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getStaff(tenantId: string) {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("profiles")
        .select("*, staff_services(service_id)")
        .eq("tenant_id", tenantId)
        .in("role", ["admin", "staff"])
        .order("full_name");

    if (error) {
        console.error("Error fetching staff:", error);
        return [];
    }
    return data;
}

export async function createStaffMember(tenantId: string, data: { fullName: string; role: 'admin' | 'staff'; phone?: string }) {
    const supabase = await createClient();

    // Note: This creates a profile. In a real app, you might want to invite them via Supabase Auth.
    // For MVP, we'll create a profile without a user_id if they aren't linked yet, 
    // or assume the admin is adding existing users.
    const { data: profile, error } = await supabase
        .from("profiles")
        .insert({
            tenant_id: tenantId,
            full_name: data.fullName,
            role: data.role,
            phone: data.phone,
        })
        .select()
        .single();

    if (error) {
        return { success: false, message: error.message };
    }

    revalidatePath(`/${tenantId}/admin/staff`);
    return { success: true, data: profile };
}

export async function updateStaffServices(tenantId: string, profileId: string, serviceIds: string[]) {
    const supabase = await createClient();

    // 1. Delete existing assignments
    const { error: deleteError } = await supabase
        .from("staff_services")
        .delete()
        .eq("profile_id", profileId);

    if (deleteError) {
        return { success: false, message: deleteError.message };
    }

    // 2. Insert new assignments
    if (serviceIds.length > 0) {
        const assignments = serviceIds.map(serviceId => ({
            profile_id: profileId,
            service_id: serviceId
        }));

        const { error: insertError } = await supabase
            .from("staff_services")
            .insert(assignments);

        if (insertError) {
            return { success: false, message: insertError.message };
        }
    }

    revalidatePath(`/${tenantId}/admin/staff`);
    return { success: true };
}

export async function deleteStaffMember(tenantId: string, profileId: string) {
    const supabase = await createClient();
    const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("id", profileId)
        .eq("tenant_id", tenantId);

    if (error) {
        return { success: false, message: error.message };
    }

    revalidatePath(`/${tenantId}/admin/staff`);
    return { success: true };
}
