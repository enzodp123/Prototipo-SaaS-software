"use client";

import { useActionState } from "react";
import { authenticate } from "./actions";
import { useTenant } from "@/components/providers/tenant-provider";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export default function LoginPage() {
    const tenant = useTenant();
    const [state, formAction, isPending] = useActionState(authenticate, null);
    const [mode, setMode] = useState<"login" | "signup">("login");

    return (
        <div className="flex items-center justify-center min-h-screen bg-muted/40 p-4">
            <Card className="w-full max-w-md">
                <CardHeader>
                    <CardTitle className="text-2xl font-bold text-center">
                        {tenant.name}
                    </CardTitle>
                    <CardDescription className="text-center">
                        {mode === "login"
                            ? "Login to book your appointment"
                            : "Create an account to get started"}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form action={formAction} className="space-y-4">
                        <input type="hidden" name="tenantId" value={tenant.id} />
                        <input type="hidden" name="type" value={mode} />

                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="m@example.com"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                required
                                minLength={6}
                            />
                        </div>

                        {state?.error && (
                            <p className="text-sm text-red-500 font-medium">{state.error}</p>
                        )}

                        {state?.message && (
                            <div className="p-3 bg-green-100 text-green-700 rounded text-sm mb-4">
                                {state.message}
                            </div>
                        )}

                        <Button type="submit" className="w-full" disabled={isPending}>
                            {isPending
                                ? "Loading..."
                                : mode === "login"
                                    ? "Sign In"
                                    : "Sign Up"}
                        </Button>

                        <div className="text-center text-sm">
                            <button
                                type="button"
                                onClick={() => setMode(mode === "login" ? "signup" : "login")}
                                className="underline hover:text-primary"
                            >
                                {mode === "login" ? "Need an account? Sign up" : "Already have an account? Login"}
                            </button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
