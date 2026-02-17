"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { getAvailableSlots, TimeSlot } from "@/lib/data/availability";
import { Service } from "@/lib/data/services";

interface DateTimePickerProps {
    tenantId: string;
    service: Service;
    onSelect: (date: Date, time: string) => void;
}

export function DateTimePicker({ tenantId, service, onSelect }: DateTimePickerProps) {
    const [date, setDate] = useState<Date | undefined>(new Date());
    const [slots, setSlots] = useState<TimeSlot[]>([]);
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        if (date) {
            startTransition(async () => {
                const available = await getAvailableSlots(tenantId, date, service.duration_min);
                setSlots(available);
            });
        }
    }, [date, tenantId, service]);

    const handleTimeSelect = (time: string, available: boolean) => {
        if (!available) return;
        setSelectedTime(time);
        if (date) {
            onSelect(date, time);
        }
    };

    return (
        <div className="flex flex-col md:flex-row gap-8">
            <div className="flex-1">
                <Calendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))} // Disable past dates
                    className="rounded-md border mx-auto"
                />
            </div>
            <div className="flex-1 space-y-4">
                <h3 className="font-medium text-center md:text-left">
                    Available slots for {date ? format(date, "MMMM do") : "Selected Date"}
                </h3>
                <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto pr-2">
                    {isPending ? (
                        <p className="col-span-3 text-center text-muted-foreground">Loading...</p>
                    ) : slots.length > 0 ? (
                        slots.map((slot) => (
                            <Button
                                key={slot.time}
                                variant={selectedTime === slot.time ? "default" : "outline"}
                                disabled={!slot.available}
                                onClick={() => handleTimeSelect(slot.time, slot.available)}
                                className={cn("w-full", !slot.available && "opacity-50")}
                            >
                                {slot.time}
                            </Button>
                        ))
                    ) : (
                        <p className="col-span-3 text-center text-muted-foreground">No slots available</p>
                    )}
                </div>
            </div>
        </div>
    );
}
