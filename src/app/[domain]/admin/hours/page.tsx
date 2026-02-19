import { getTenantBySubdomain } from "@/lib/data/tenants";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import BusinessHoursClient from "./hour-form";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type Params = Promise<{ domain: string }>;

export default async function AdminHoursPage({ params }: { params: Params }) {
    const { domain } = await params;
    const tenant = await getTenantBySubdomain(domain);
    if (!tenant) notFound();

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect(`/login`);
    }

    // Check role
    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", user.id)
        .eq("tenant_id", tenant.id)
        .single();

    if (profile?.role !== "admin" && profile?.role !== "staff") {
        return <div className="p-10 text-center text-red-500">Access Denied. Admins only.</div>;
    }

    return (
        <div className="min-h-screen bg-muted/20 p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href={`/admin`}><ArrowLeft className="w-5 h-5" /></Link>
                    </Button>
                    <h1 className="text-3xl font-bold tracking-tight">Business Hours</h1>
                </div>
                <BusinessHoursClient tenantId={tenant.id} />
            </div>
        </div>
    );
}
