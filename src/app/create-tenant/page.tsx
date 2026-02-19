"use client";

import { useState } from "react";
import { createTenant } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function CreateTenantPage() {
    const [message, setMessage] = useState("");
    const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

    const handleSubmit = async (formData: FormData) => {
        setStatus("idle");
        setMessage("Creating...");

        const result = await createTenant(formData);

        if (result.error) {
            setStatus("error");
            setMessage(result.error);
        } else {
            setStatus("success");
            setMessage(`Tenant created! You can access it at http://${result.subdomain}.localhost:3000`);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
            <Card className="w-full max-w-md">
                <CardHeader>
                    <CardTitle>Create New Tenant</CardTitle>
                </CardHeader>
                <CardContent>
                    <form action={handleSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="name">Business Name</Label>
                            <Input id="name" name="name" required placeholder="My Barbershop" />
                        </div>
                        <div>
                            <Label htmlFor="subdomain">Subdomain</Label>
                            <Input id="subdomain" name="subdomain" required placeholder="my-shop" />
                        </div>
                        <div>
                            <Label htmlFor="email">Admin Email</Label>
                            <Input id="email" name="email" type="email" required placeholder="admin@example.com" />
                        </div>
                        <div>
                            <Label htmlFor="password">Admin Password</Label>
                            <Input id="password" name="password" type="password" required />
                        </div>

                        {message && (
                            <div className={`p-3 rounded text-sm ${status === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                {message}
                            </div>
                        )}

                        <Button type="submit" className="w-full">Create Tenant</Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
