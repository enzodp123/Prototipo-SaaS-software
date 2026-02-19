"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export async function createTenant(formData: FormData) {
    const name = formData.get("name") as string;
    const subdomain = formData.get("subdomain") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    const supabase = await createClient(); // For auth
    const adminSupabase = createAdminClient(); // For DB writes

    // 1. Create Tenant (admin bypass RLS)
    const { data: tenant, error: tenantError } = await adminSupabase
        .from("tenants")
        .insert({
            name,
            subdomain,
            plan: "free", // Default plan
        })
        .select()
        .single();

    if (tenantError) {
        console.error("Tenant creation error", tenantError);
        return { error: "Failed to create tenant. Subdomain might be taken." };
    }

    // 2. Create/Get User
    let userId: string | undefined;

    let { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
    });

    if (authError) {
        return { error: `User creation failed: ${authError.message}` };
    }

    userId = authData.user?.id;

    if (!userId) {
        return { error: "Failed to create user ID." };
    }

    // 3. Create Profile (Admin Role) - Admin bypass RLS needed for inserting into profiles if RLS is on
    const { error: profileError } = await adminSupabase
        .from("profiles")
        .insert({
            user_id: userId,
            tenant_id: tenant.id,
            role: "admin",
            full_name: "Admin " + name,
        });

    if (profileError) {
        console.error("Profile creation error", profileError);
        return { error: "Failed to create admin profile." };
    }

    // 4. Create Default Services (Admin bypass RLS)
    await adminSupabase.from("services").insert([
        { tenant_id: tenant.id, name: "Corte Clásico", duration_min: 30, price_total: 15.00, deposit_amount: 5.00 },
        { tenant_id: tenant.id, name: "Barba", duration_min: 20, price_total: 10.00, deposit_amount: 3.00 },
        { tenant_id: tenant.id, name: "Completo", duration_min: 50, price_total: 22.00, deposit_amount: 8.00 },
    ]);

    return { success: true, subdomain };
}
