import { createClient } from "@/lib/supabase/server";
import { cache } from "react";

export type Service = {
    id: string;
    name: string;
    duration_min: number;
    price_total: number;
    deposit_amount: number;
    tenant_id: string;
};

export const getServices = cache(async (tenantId: string): Promise<Service[]> => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        return [
            { id: "1", name: "Corte Clásico", duration_min: 30, price_total: 1500, deposit_amount: 500, tenant_id: tenantId },
            { id: "2", name: "Barba", duration_min: 20, price_total: 1000, deposit_amount: 300, tenant_id: tenantId },
            { id: "3", name: "Corte + Barba", duration_min: 50, price_total: 2200, deposit_amount: 800, tenant_id: tenantId },
        ];
    }
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("active", true)
        .order("name");

    if (error) {
        console.error("Error fetching services", error);
        return [];
    }
    return data;
});
