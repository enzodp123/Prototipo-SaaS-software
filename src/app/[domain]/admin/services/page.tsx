import { getTenantBySubdomain } from "@/lib/data/tenants";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ServiceForm } from "@/components/admin/service-form";
import { getServices } from "./actions";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

type Params = Promise<{ domain: string }>;

export default async function AdminServicesPage({ params }: { params: Params }) {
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

    const services = await getServices(tenant.id);

    return (
        <div className="min-h-screen bg-muted/20 p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" asChild>
                            <Link href={`/admin`}><ArrowLeft className="w-5 h-5" /></Link>
                        </Button>
                        <h1 className="text-3xl font-bold tracking-tight">Services Management</h1>
                    </div>
                    <ServiceForm tenantId={tenant.id} />
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>All Services</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Duration</TableHead>
                                    <TableHead>Price</TableHead>
                                    <TableHead>Deposit</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {services?.map((service) => (
                                    <TableRow key={service.id}>
                                        <TableCell className="font-medium">{service.name}</TableCell>
                                        <TableCell>{service.duration_min} min</TableCell>
                                        <TableCell>${service.price_total}</TableCell>
                                        <TableCell>${service.deposit_amount}</TableCell>
                                        <TableCell>
                                            <Badge variant={service.active ? 'default' : 'secondary'}>
                                                {service.active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {(!services || services.length === 0) && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                                            No services found. create one to get started.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
