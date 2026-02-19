"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import MercadoPagoConfig, { Preference } from "mercadopago";
import { addMinutes, parse } from "date-fns";
import { z } from "zod";

const bookingSchema = z.object({
    tenantId: z.string().uuid(),
    serviceId: z.string().uuid(),
    date: z.string(), // ISO date string
    time: z.string(), // "10:00"
});

export async function createBookingAndPay(formData: FormData) {
    const tenantId = formData.get("tenantId") as string;
    const serviceId = formData.get("serviceId") as string;
    const dateStr = formData.get("date") as string; // yyyy-MM-dd
    const timeStr = formData.get("time") as string; // HH:mm

    // 1. Basic Validation
    if (!tenantId || !serviceId || !dateStr || !timeStr) {
        return { error: "Missing required fields" };
    }

    const supabase = await createClient();

    // 2. Get User (must be logged in)
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return { error: "User not authenticated. Please login." }; // UI handles redirect usually
    }

    // 3. Get Service Details
    const { data: service } = await supabase
        .from("services")
        .select("*")
        .eq("id", serviceId)
        .single();

    if (!service) return { error: "Service not found" };

    // 3.5 Get Profile
    let { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .eq("tenant_id", tenantId)
        .single();

    if (!profile) {
        // Auto-create profile for this tenant
        const { data: newProfile, error: createError } = await supabase
            .from("profiles")
            .insert({
                user_id: user.id,
                tenant_id: tenantId,
                role: "client",
                full_name: user.email?.split("@")[0] || "Client",
            })
            .select("id")
            .single();

        if (createError || !newProfile) {
            console.error("Failed to auto-create profile", createError);
            return { error: "Failed to create user profile for this shop." };
        }
        profile = newProfile;
    }

    // 4. Calculate End Time
    const startDateTime = parse(`${dateStr} ${timeStr}`, "yyyy-MM-dd HH:mm", new Date());
    const endDateTime = addMinutes(startDateTime, service.duration_min);
    const endTimeStr = endDateTime.toTimeString().slice(0, 5); // "10:30"

    // 4.5 Check Availability
    const { data: conflicts } = await supabase
        .from("appointments")
        .select("id")
        .eq("tenant_id", tenantId)
        .eq("date", dateStr)
        .or("status.eq.confirmed,status.eq.pending_payment") // Check both confirmed and pending
        .lt("start_time", endTimeStr)
        .gt("end_time", timeStr);

    if (conflicts && conflicts.length > 0) {
        return { error: "Time slot is no longer available. Please choose another time." };
    }

    // 5. Create Appointment (pending_payment)
    const { data: appointment, error: appError } = await supabase
        .from("appointments")
        .insert({
            tenant_id: tenantId,
            user_id: user.id,
            profile_id: profile.id,
            service_id: serviceId,
            date: dateStr,
            start_time: timeStr,
            end_time: endTimeStr,
            status: "pending_payment",
            expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(), // 15 mins to pay
        })
        .select()
        .single();

    if (appError) {
        console.error("Appointment creation failed", appError);
        return { error: "Failed to create appointment" };
    }

    // 6. Create Mercado Pago Preference
    // Note: Needs MP Access Token (global or tenant-specific).
    // For MVP, assuming global env var or mocking if missing.

    if (!process.env.MP_ACCESS_TOKEN) {
        console.warn("MP_ACCESS_TOKEN missing. Mocking payment redirect.");
        // Auto-confirm for dev?
        return { url: `/booking/success?appointmentId=${appointment.id}&mock=true` };
    }

    const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
    const preference = new Preference(client);

    try {
        const pref = await preference.create({
            body: {
                items: [
                    {
                        id: serviceId,
                        title: service.name,
                        quantity: 1,
                        unit_price: Number(service.deposit_amount) > 0 ? Number(service.deposit_amount) : Number(service.price_total),
                    },
                ],
                payer: {
                    email: user.email,
                },
                external_reference: appointment.id,
                back_urls: {
                    success: `${process.env.NEXT_PUBLIC_ROOT_DOMAIN}/booking/success`, // absolute url needed
                    failure: `${process.env.NEXT_PUBLIC_ROOT_DOMAIN}/booking/failure`,
                    pending: `${process.env.NEXT_PUBLIC_ROOT_DOMAIN}/booking/pending`,
                },
                auto_return: "approved",
            }
        });

        if (pref.init_point) {
            return { url: pref.init_point };
        }
        return { error: "Failed to generate payment link" };
    } catch (err: any) {
        console.error("MP Error", err);
        return { error: "Payment provider error" };
    }
}
