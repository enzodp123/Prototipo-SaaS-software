import { getTenantBySubdomain } from "@/lib/data/tenants";
import { TenantProvider } from "@/components/providers/tenant-provider";
import { notFound } from "next/navigation";

export default async function TenantLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ domain: string }>;
}) {
    const { domain } = await params;
    const tenant = await getTenantBySubdomain(domain);

    if (!tenant) {
        notFound();
    }

    return (
        <TenantProvider tenant={tenant}>
            {children}
        </TenantProvider>
    );
}
