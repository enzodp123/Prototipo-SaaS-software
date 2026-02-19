import { getTenantBySubdomain } from "@/lib/data/tenants";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { format, parseISO, startOfDay } from "date-fns";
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
import { AdminDateNav } from "@/components/admin/date-nav";
import { ManualBookingDialog } from "@/components/admin/manual-booking-dialog";
import { AppointmentActions } from "@/components/admin/appointment-actions";
import { getServices } from "@/lib/data/services";

type Params = Promise<{ domain: string }>;
type SearchParams = Promise<{ date?: string }>;

export default async function AdminDashboard({
    params,
    searchParams
}: {
    params: Params;
    searchParams: SearchParams;
}) {
    const { domain } = await params;
    const { date: dateParam } = await searchParams;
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

    // Determine target date
    const selectedDate = dateParam || format(new Date(), "yyyy-MM-dd");

    // Fetch appointments for selected date
    const { data: appointments } = await supabase
        .from("appointments")
        .select("*, profile:profiles(full_name, phone), services(name, price_total)")
        .eq("tenant_id", tenant.id)
        .eq("date", selectedDate)
        .order("start_time");

    // Fetch services for manual booking
    const services = await getServices(tenant.id);

    return (
        <div className="min-h-screen bg-muted/20 p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
                    <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" asChild>
                            <Link href="/admin/services">Manage Services</Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="/admin/hours">Manage Hours</Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="/admin/staff">Manage Staff</Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="/admin/settings">Settings</Link>
                        </Button>
                        <ManualBookingDialog tenantId={tenant.id} services={services} />
                    </div>
                </div>

                <div className="flex items-center justify-between bg-card p-4 rounded-lg border shadow-sm">
                    <AdminDateNav initialDate={selectedDate} />
                    <p className="text-muted-foreground font-medium">
                        {format(parseISO(selectedDate), "EEEE, MMMM do, yyyy")}
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Daily Appointments</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{appointments?.length ?? 0}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Projected Revenue</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                ${appointments?.reduce((acc, curr) => acc + (curr.services?.price_total || 0), 0)}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Schedule Agenda</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Time</TableHead>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Service</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Price</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {appointments?.map((app) => (
                                    <TableRow key={app.id}>
                                        <TableCell className="font-medium">{app.start_time.slice(0, 5)}</TableCell>
                                        <TableCell>
                                            <div>{app.profile?.full_name || "Unknown"}</div>
                                            <div className="text-xs text-muted-foreground">{app.profile?.phone}</div>
                                        </TableCell>
                                        <TableCell>{app.services?.name}</TableCell>
                                        <TableCell>
                                            <Badge
                                                variant={
                                                    app.status === 'confirmed' ? 'default' :
                                                        app.status === 'completed' ? 'secondary' :
                                                            app.status === 'cancelled' ? 'destructive' : 'outline'
                                                }
                                            >
                                                {app.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>${app.services?.price_total}</TableCell>
                                        <TableCell className="text-right">
                                            <AppointmentActions
                                                tenantId={tenant.id}
                                                appointmentId={app.id}
                                                currentStatus={app.status}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {(!appointments || appointments.length === 0) && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                                            No appointments for this day.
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
