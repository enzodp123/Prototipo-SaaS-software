import { getTenantBySubdomain } from "@/lib/data/tenants";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateTenantProfile } from "./actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Params = Promise<{ domain: string }>;

export default async function SettingsPage({ params }: { params: Params }) {
    const { domain } = await params;
    const tenant = await getTenantBySubdomain(domain);
    if (!tenant) notFound();

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect(`/login`);
    }

    // Check role (basic check, middleware also handles this mostly)
    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", user.id)
        .eq("tenant_id", tenant.id)
        .single();

    if (profile?.role !== "admin") {
        return <div className="p-10 text-center text-red-500">Access Denied. Admins only.</div>;
    }

    return (
        <div className="container mx-auto py-10 max-w-2xl">
            <h1 className="text-3xl font-bold mb-8">Settings</h1>
            <Card>
                <CardHeader>
                    <CardTitle>Business Profile</CardTitle>
                    <CardDescription>Update your public business information.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form action={updateTenantProfile} className="space-y-4">
                        <input type="hidden" name="tenantId" value={tenant.id} />

                        <div className="space-y-2">
                            <Label htmlFor="name">Business Name</Label>
                            <Input id="name" name="name" defaultValue={tenant.name} required />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="logo">Logo URL</Label>
                            <Input id="logo" name="logo_url" defaultValue={tenant.logo_url || ""} placeholder="https://..." />
                        </div>

                        {/* 
                          TODO: Add Hours of Operation here logically.
                          For MVP, just name/logo is good start.
                        */}

                        <div className="flex justify-end pt-4">
                            <Button type="submit">Save Changes</Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
