import { createClient } from "@/lib/supabase/server";
import { cache } from "react";

export type Tenant = {
    id: string;
    name: string;
    subdomain: string;
    theme_json: any;
    logo_url: string | null;
    timezone: string;
};

export const getTenantBySubdomain = cache(async (subdomain: string): Promise<Tenant | null> => {
    // Mock for development if env vars are missing
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        console.warn("Missing Supabase env vars, returning mock tenant.");
        return {
            id: "mock-tenant-id",
            name: `Barberia ${subdomain.charAt(0).toUpperCase() + subdomain.slice(1)}`,
            subdomain: subdomain,
            theme_json: {},
            logo_url: null,
            timezone: "America/Argentina/Buenos_Aires",
        };
    }

    const supabase = await createClient();
    const { data, error } = await supabase
        .from("tenants")
        .select("*")
        .eq("subdomain", subdomain)
        .single();

    if (error) {
        console.error("Error fetching tenant:", error);
        return null;
    }

    return data as Tenant;
});
