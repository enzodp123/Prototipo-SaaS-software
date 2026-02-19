"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function verifyPayment(appointmentId: string, paymentId: string, status: string) {
    if (!appointmentId || !paymentId) {
        return { error: "Missing parameters" };
    }

    if (status !== "approved") {
        return { error: "Payment not approved" };
    }

    const supabase = await createClient();

    // 1. Update Appointment Status
    const { error } = await supabase
        .from("appointments")
        .update({
            status: "confirmed",
            payment_id: paymentId,
            updated_at: new Date().toISOString(),
        })
        .eq("id", appointmentId)
        .eq("status", "pending_payment"); // Only update if pending

    if (error) {
        console.error("Failed to confirm appointment", error);
        return { error: "Failed to update appointment" };
    }

    revalidatePath("/admin"); // Refresh admin dashboard
    return { success: true };
}
