"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Sunday

export interface BusinessHourInput {
    day_of_week: DayOfWeek;
    open_time: string; // "HH:MM"
    close_time: string; // "HH:MM"
    is_closed: boolean;
}

export async function getBusinessHours(tenantId: string) {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("business_hours")
        .select("*")
        .eq("tenant_id", tenantId);

    if (error) throw new Error(error.message);
    return data;
}

export async function saveBusinessHours(tenantId: string, hours: BusinessHourInput[]) {
    const supabase = await createClient();

    // 1. Delete existing hours for this tenant (simplest strategy for full schedule update)
    const { error: deleteError } = await supabase
        .from("business_hours")
        .delete()
        .eq("tenant_id", tenantId);

    if (deleteError) {
        return { success: false, message: "Failed to clear existing hours." };
    }

    // 2. Filter out closed days (we only store open slots)
    const openHours = hours.filter(h => !h.is_closed).map(h => ({
        tenant_id: tenantId,
        day_of_week: h.day_of_week,
        open_time: h.open_time,
        close_time: h.close_time,
        slot_minutes: 30 // Default slot duration
    }));

    if (openHours.length === 0) {
        revalidatePath(`/${tenantId}/admin/hours`);
        return { success: true, message: "Schedule updated. All days closed." };
    }

    // 3. Insert new hours
    const { error: insertError } = await supabase
        .from("business_hours")
        .insert(openHours);

    if (insertError) {
        console.error(insertError);
        return { success: false, message: "Failed to save new hours." };
    }

    revalidatePath(`/${tenantId}/admin/hours`);
    return { success: true, message: "Business hours updated successfully." };
}
