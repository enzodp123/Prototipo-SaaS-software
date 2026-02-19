"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const schema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    tenantId: z.string().uuid(),
    type: z.enum(["login", "signup"]),
});

export async function authenticate(prevState: any, formData: FormData) {
    const supabase = await createClient();

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const tenantId = formData.get("tenantId") as string;
    const type = formData.get("type") as "login" | "signup";

    const validation = schema.safeParse({ email, password, tenantId, type });

    if (!validation.success) {
        return { error: "Invalid inputs." };
    }

    if (type === "signup") {
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password,
        });

        if (authError) {
            return { error: authError.message };
        }

        if (authData.user) {
            // Create profile for this tenant
            const { error: profileError } = await supabase.from("profiles").insert({
                user_id: authData.user.id,
                tenant_id: tenantId,
                role: "client",
                full_name: email.split("@")[0],
            });

            if (profileError) {
                console.error("Profile creation error:", profileError);
                // We don't rollback auth user creation here for simplicity in this MVP step, 
                // but ideally we should.
                return { error: "Error creating profile. Please contact support." };
            }
        }

        // In many cases, Supabase requires email confirmation. 
        // If auto-confirm is on, we might desire to sign them in immediately, 
        // but signUp does NOT sign in mostly if confirmation is required.
        // If confirmation is NOT required, we get a session.

        if (authData.session) {
            revalidatePath("/", "layout");
            redirect("/");
        }

        return { message: "Account created! Please check your email to confirm." };
    } else {
        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            return { error: error.message };
        }

        const { data: { user } } = await supabase.auth.getUser();

        if (user) {
            const { data: profile } = await supabase
                .from("profiles")
                .select("role")
                .eq("user_id", user.id)
                .eq("tenant_id", tenantId)
                .single();

            if (profile?.role === "admin" || profile?.role === "staff") {
                revalidatePath("/admin");
                redirect("/admin");
            }
        }

        revalidatePath("/", "layout");
        redirect("/");
    }
}
