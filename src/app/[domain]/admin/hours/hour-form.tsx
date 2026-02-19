"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getBusinessHours, saveBusinessHours, type BusinessHourInput, type DayOfWeek } from "./actions";
import { Loader2 } from "lucide-react";

const DAYS = [
    { id: 1, name: "Monday" },
    { id: 2, name: "Tuesday" },
    { id: 3, name: "Wednesday" },
    { id: 4, name: "Thursday" },
    { id: 5, name: "Friday" },
    { id: 6, name: "Saturday" },
    { id: 0, name: "Sunday" },
];

interface BusinessHoursPageProps {
    tenantId: string;
}

export default function BusinessHoursClient({ tenantId }: BusinessHoursPageProps) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [schedule, setSchedule] = useState<BusinessHourInput[]>(
        DAYS.map(d => ({
            day_of_week: d.id as DayOfWeek,
            open_time: "09:00",
            close_time: "18:00",
            is_closed: true // Default closed
        }))
    );

    useEffect(() => {
        async function load() {
            try {
                const data = await getBusinessHours(tenantId);
                if (data && data.length > 0) {
                    setSchedule(prev => prev.map(day => {
                        const found = data.find((d: any) => d.day_of_week === day.day_of_week);
                        if (found) {
                            return {
                                ...day,
                                open_time: found.open_time.slice(0, 5), // HH:MM:SS -> HH:MM
                                close_time: found.close_time.slice(0, 5),
                                is_closed: false
                            };
                        }
                        return { ...day, is_closed: true };
                    }));
                }
            } catch (e) {
                console.error("Failed to load hours", e);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [tenantId]);

    const handleDayChange = (index: number, field: keyof BusinessHourInput, value: any) => {
        setSchedule(prev => {
            const newSchedule = [...prev];
            newSchedule[index] = { ...newSchedule[index], [field]: value };
            return newSchedule;
        });
    };

    const handleSave = async () => {
        setSaving(true);
        const res = await saveBusinessHours(tenantId, schedule);
        if (res.success) {
            // Toast success
            alert("Horarios guardados correctamente");
        } else {
            alert("Error al guardar: " + res.message);
        }
        setSaving(false);
    };

    if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

    return (
        <Card className="max-w-3xl mx-auto">
            <CardHeader>
                <CardTitle>Weekly Business Hours</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {schedule.map((day, index) => {
                    const dayName = DAYS.find(d => d.id === day.day_of_week)?.name;
                    return (
                        <div key={day.day_of_week} className="flex items-center justify-between border-b pb-4 last:border-0">
                            <div className="flex items-center gap-4 w-1/3">
                                <Label className="text-base font-medium min-w-[100px]">{dayName}</Label>
                                <Switch
                                    checked={!day.is_closed}
                                    onCheckedChange={(checked) => handleDayChange(index, "is_closed", !checked)}
                                />
                                <span className="text-sm text-muted-foreground w-16">
                                    {day.is_closed ? "Closed" : "Open"}
                                </span>
                            </div>

                            {!day.is_closed && (
                                <div className="flex items-center gap-2">
                                    <Input
                                        type="time"
                                        value={day.open_time}
                                        onChange={(e) => handleDayChange(index, "open_time", e.target.value)}
                                        className="w-32"
                                    />
                                    <span className="text-muted-foreground">-</span>
                                    <Input
                                        type="time"
                                        value={day.close_time}
                                        onChange={(e) => handleDayChange(index, "close_time", e.target.value)}
                                        className="w-32"
                                    />
                                </div>
                            )}
                            {day.is_closed && <div className="w-64 text-center text-muted-foreground text-sm italic">No slots available</div>}
                        </div>
                    );
                })}

                <div className="flex justify-end pt-4">
                    <Button onClick={handleSave} disabled={saving}>
                        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Schedule
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
