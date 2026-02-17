import { getTenantBySubdomain } from "@/lib/data/tenants";
import { getServices } from "@/lib/data/services";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Calendar } from "lucide-react";
import { BookingWizard } from "@/components/booking/booking-wizard";

type Params = Promise<{ domain: string }>;

export default async function TenantPage({ params }: { params: Params }) {
    const { domain } = await params;
    const tenant = await getTenantBySubdomain(domain);

    if (!tenant) {
        notFound();
    }

    // Fetch Services
    const services = await getServices(tenant.id);

    return (
        <div className="flex flex-col min-h-screen">
            <header className="px-4 lg:px-6 h-14 flex items-center border-b shadow-sm">
                <div className="flex items-center justify-center font-bold text-xl">
                    {tenant.logo_url ? (
                        <img src={tenant.logo_url} alt={tenant.name} className="h-8 w-auto mr-2" />
                    ) : <Calendar className="h-6 w-6 mr-2" />}
                    {tenant.name}
                </div>
                <nav className="ml-auto flex gap-4 sm:gap-6">
                    <Link className="text-sm font-medium hover:underline underline-offset-4" href={`/login`}>
                        Login
                    </Link>
                </nav>
            </header>
            <main className="flex-1 container mx-auto px-4 py-8">
                <section className="text-center py-8">
                    <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl mb-2">
                        Book Assignment
                    </h1>
                    <p className="text-muted-foreground">
                        Select a service and time below.
                    </p>
                </section>

                <BookingWizard services={services} tenantId={tenant.id} />

            </main>
            <footer className="py-6 w-full shrink-0 items-center px-4 md:px-6 border-t text-center text-sm text-muted-foreground">
                © {new Date().getFullYear()} {tenant.name}. Powered by Barberia SaaS.
            </footer>
        </div>
    );
}
