"use client";

import { useState } from "react";
import { Service } from "@/lib/data/services";
import { ServiceSelector } from "./service-selector";
import { DateTimePicker } from "./datetime-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { createBookingAndPay } from "@/app/[domain]/book/actions";
import { useTenant } from "@/components/providers/tenant-provider"; // Using tenant context if needed, but tenantId is passed prop
import { useTransition } from "react";
import { useRouter } from "next/navigation";

export function BookingWizard({ services, tenantId }: { services: Service[], tenantId: string }) {
    const [step, setStep] = useState<"service" | "datetime" | "confirm">("service");
    const [selectedService, setSelectedService] = useState<Service | null>(null);
    const [bookingDate, setBookingDate] = useState<Date | null>(null);
    const [bookingTime, setBookingTime] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const router = useRouter();

    const handleServiceSelect = (service: Service) => {
        setSelectedService(service);
        setStep("datetime");
    };

    const handleDateTimeSelect = (date: Date, time: string) => {
        setBookingDate(date);
        setBookingTime(time);
    };

    const handleConfirm = async () => {
        if (!selectedService || !bookingDate || !bookingTime) return;

        const formData = new FormData();
        formData.append("tenantId", tenantId);
        formData.append("serviceId", selectedService.id);
        formData.append("date", format(bookingDate, "yyyy-MM-dd"));
        formData.append("time", bookingTime);

        startTransition(async () => {
            const result = await createBookingAndPay(formData);
            if (result.error) {
                alert(result.error); // Simple error handling for MVP
            } else if (result.url) {
                router.push(result.url);
            }
        });
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            {step === "service" && (
                <Card>
                    <CardHeader>
                        <CardTitle>Select a Service</CardTitle>
                        <CardDescription>Choose the service you would like to book.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <ServiceSelector
                            services={services}
                            selectedId={selectedService?.id ?? null}
                            onSelect={handleServiceSelect}
                        />
                    </CardContent>
                </Card>
            )}

            {step === "datetime" && selectedService && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Date & Time</CardTitle>
                            <CardDescription>Select a slot for {selectedService.name}</CardDescription>
                        </div>
                        <Button variant="ghost" onClick={() => setStep("service")}>Back</Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <DateTimePicker
                            tenantId={tenantId}
                            service={selectedService}
                            onSelect={handleDateTimeSelect}
                        />

                        <div className="flex justify-end pt-4">
                            <Button
                                disabled={!bookingDate || !bookingTime}
                                onClick={() => setStep("confirm")}
                            >
                                Next: Confirm
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {step === "confirm" && selectedService && bookingDate && bookingTime && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Confirm Booking</CardTitle>
                            <CardDescription>Review your details</CardDescription>
                        </div>
                        <Button variant="ghost" onClick={() => setStep("datetime")}>Back</Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="p-4 bg-muted/50 rounded-lg space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Service</span>
                                <span className="font-medium">{selectedService.name}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Date</span>
                                <span className="font-medium">{format(bookingDate, "PPPP")}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Time</span>
                                <span className="font-medium">{bookingTime}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Price</span>
                                <span className="font-medium">${selectedService.price_total}</span>
                            </div>
                            <div className="flex justify-between text-primary font-bold">
                                <span>Deposit Required</span>
                                <span>${selectedService.deposit_amount}</span>
                            </div>
                        </div>

                        <Button
                            className="w-full"
                            size="lg"
                            onClick={handleConfirm}
                            disabled={isPending}
                        >
                            {isPending ? "Processing..." : "Pay Deposit & Confirm"}
                        </Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
