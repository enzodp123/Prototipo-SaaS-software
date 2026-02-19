"use server";

import { createClient } from "@/lib/supabase/server";
import { addMinutes, format, parse, isBefore, startOfDay, endOfDay, isSameDay } from "date-fns";
import { cache } from "react";

export type TimeSlot = {
    time: string; // "10:00"
    available: boolean;
};

// Validates if a date is blocked or available based on business hours and capacity
export const getAvailableSlots = cache(async (
    tenantId: string,
    date: Date,
    serviceDuration: number
): Promise<TimeSlot[]> => {
    const dateStr = format(date, "yyyy-MM-dd");
    const dayOfWeek = date.getDay(); // 0 = Sunday

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        // Mock data
        return generateMockSlots(date);
    }

    const supabase = await createClient();

    // 1. Get Business Hours
    const { data: hours } = await supabase
        .from("business_hours")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("day_of_week", dayOfWeek)
        .single();

    if (!hours) return []; // Closed today

    // 2. Get Capacity Override (if any)
    const { data: capacityData } = await supabase
        .from("capacity_by_day")
        .select("available_staff_count")
        .eq("tenant_id", tenantId)
        .eq("date", dateStr)
        .single();

    const totalStaff = capacityData?.available_staff_count ?? 1; // Default 1 staff if not specified

    // 3. Get Existing Appointments
    const { data: appointments } = await supabase
        .from("appointments")
        .select("start_time, end_time")
        .eq("tenant_id", tenantId)
        .eq("date", dateStr)
        .in("status", ["pending_payment", "confirmed"]); // Exclude cancelled

    // 4. Generate Slots
    const slots: TimeSlot[] = [];
    const start = parse(hours.open_time, "HH:mm:ss", date);
    const end = parse(hours.close_time, "HH:mm:ss", date);
    const slotSize = hours.slot_minutes || 30;

    let current = start;
    while (isBefore(current, end)) {
        const slotStart = current;
        const slotEnd = addMinutes(current, serviceDuration);

        // 1. Check if slot ends after closing time
        if (isBefore(end, slotEnd)) {
            // If service duration goes beyond closing time, this slot is invalid
            current = addMinutes(current, slotSize);
            continue;
        }

        let overlapCount = 0;
        if (appointments) {
            appointments.forEach(app => {
                const appStart = parse(app.start_time, "HH:mm:ss", date);
                const appEnd = parse(app.end_time, "HH:mm:ss", date);

                // Check for overlap: (StartA < EndB) and (EndA > StartB)
                // slotStart < appEnd && slotEnd > appStart
                if (isBefore(slotStart, appEnd) && isBefore(appStart, slotEnd)) {
                    overlapCount++;
                }
            });
        }

        slots.push({
            time: format(current, "HH:mm"),
            available: overlapCount < totalStaff
        });

        current = addMinutes(current, slotSize);
    }

    return slots;
});

function generateMockSlots(date: Date): TimeSlot[] {
    const slots = [];
    const start = 10; // 10 AM
    const end = 19; // 7 PM
    for (let h = start; h < end; h++) {
        slots.push({ time: `${h}:00`, available: true });
        slots.push({ time: `${h}:30`, available: Math.random() > 0.3 });
    }
    return slots;
}
