"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/**
 * Updates the status of an appointment.
 * Only admins or staff should call this (verified by profile in the request).
 */
export async function updateAppointmentStatus(tenantId: string, appointmentId: string, status: string) {
    const supabase = await createClient();

    // 1. Authorization Check (already handled partially by RLS, but double check role)
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", user.id)
        .eq("tenant_id", tenantId)
        .single();

    if (profile?.role !== "admin" && profile?.role !== "staff") {
        throw new Error("Insufficient permissions");
    }

    // 2. Update Status
    const { error } = await supabase
        .from("appointments")
        .update({ status })
        .eq("id", appointmentId)
        .eq("tenant_id", tenantId);

    if (error) {
        return { success: false, message: error.message };
    }

    revalidatePath(`/${tenantId}/admin`);
    return { success: true };
}

/**
 * Deletes an appointment.
 */
export async function deleteAppointment(tenantId: string, appointmentId: string) {
    const supabase = await createClient();

    // Authorization check
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const { error } = await supabase
        .from("appointments")
        .delete()
        .eq("id", appointmentId)
        .eq("tenant_id", tenantId);

    if (error) {
        return { success: false, message: error.message };
    }

    revalidatePath(`/${tenantId}/admin`);
    return { success: true };
}

/**
 * Manually creates an appointment for a walk-in client.
 */
export async function createAdminAppointment(tenantId: string, data: {
    fullName: string;
    phone: string;
    serviceId: string;
    date: string;
    startTime: string;
    endTime: string;
}) {
    const supabase = await createClient();

    // 1. Create or Find Profile for this client phone/name
    // Check if exists first to avoid complex error handling
    let { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("tenant_id", tenantId)
        .eq("phone", data.phone)
        .single();

    if (!profile) {
        const { data: newProfile, error: profileError } = await supabase
            .from("profiles")
            .insert({
                tenant_id: tenantId,
                full_name: data.fullName,
                phone: data.phone,
                role: "client"
            })
            .select("id")
            .single();

        if (profileError) {
            return { success: false, message: "Failed to create client profile" };
        }
        profile = newProfile;
    }

    // 2. Insert Appointment
    const { error: appError } = await supabase
        .from("appointments")
        .insert({
            tenant_id: tenantId,
            profile_id: profile?.id,
            service_id: data.serviceId,
            date: data.date,
            start_time: data.startTime,
            end_time: data.endTime,
            status: "confirmed" // Admin bookings are auto-confirmed
        });

    if (appError) {
        return { success: false, message: appError.message };
    }

    revalidatePath(`/${tenantId}/admin`);
    return { success: true };
}
