import { getTenantBySubdomain } from "@/lib/data/tenants";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { getStaff, deleteStaffMember } from "./actions";
import { getServices } from "@/lib/data/services";
import { Button } from "@/components/ui/button";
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
import Link from "next/link";
import { ArrowLeft, User, Trash2 } from "lucide-react";
import { StaffForm } from "@/components/admin/staff-form";

type Params = Promise<{ domain: string }>;

export default async function AdminStaffPage({ params }: { params: Params }) {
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

    if (profile?.role !== "admin") {
        return <div className="p-10 text-center text-red-500">Access Denied. Admins only.</div>;
    }

    const staff = await getStaff(tenant.id);
    const services = await getServices(tenant.id);

    return (
        <div className="min-h-screen bg-muted/20 p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" asChild>
                            <Link href={`/admin`}><ArrowLeft className="w-5 h-5" /></Link>
                        </Button>
                        <h1 className="text-3xl font-bold tracking-tight">Staff Management</h1>
                    </div>
                    <StaffForm tenantId={tenant.id} services={services} />
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Staff Members</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Assigned Services</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {staff?.map((member) => (
                                    <TableRow key={member.id}>
                                        <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                                    <User className="w-4 h-4 text-primary" />
                                                </div>
                                                <div>
                                                    <div>{member.full_name}</div>
                                                    <div className="text-xs text-muted-foreground">{member.phone || 'No phone'}</div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={member.role === 'admin' ? 'default' : 'secondary'}>
                                                {member.role}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1">
                                                {member.staff_services?.length > 0 ? (
                                                    member.staff_services.map((ss: any) => {
                                                        const service = services.find(s => s.id === ss.service_id);
                                                        return service ? (
                                                            <Badge key={ss.service_id} variant="outline" className="text-[10px]">
                                                                {service.name}
                                                            </Badge>
                                                        ) : null;
                                                    })
                                                ) : (
                                                    <span className="text-xs text-muted-foreground italic">No services assigned</span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <StaffForm tenantId={tenant.id} services={services} staffMember={member} />
                                                {/* Delete action should probably be a separate component but keeping it simple for now */}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
