"use client";

import { Service } from "@/lib/data/services";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

interface ServiceSelectorProps {
    services: Service[];
    selectedId: string | null;
    onSelect: (service: Service) => void;
}

export function ServiceSelector({ services, selectedId, onSelect }: ServiceSelectorProps) {
    return (
        <div className="grid gap-4 sm:grid-cols-2">
            {services.map((service) => {
                const isSelected = selectedId === service.id;
                return (
                    <Card
                        key={service.id}
                        className={cn(
                            "cursor-pointer transition-all hover:border-primary",
                            isSelected ? "border-primary bg-primary/5 ring-2 ring-primary" : ""
                        )}
                        onClick={() => onSelect(service)}
                    >
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-base font-medium">
                                {service.name}
                            </CardTitle>
                            {isSelected && <Check className="h-4 w-4 text-primary" />}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">${service.price_total}</div>
                            <p className="text-xs text-muted-foreground">
                                {service.duration_min} mins • Deposit: ${service.deposit_amount}
                            </p>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
