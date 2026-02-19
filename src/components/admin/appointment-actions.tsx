"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { updateAppointmentStatus, deleteAppointment } from "@/app/[domain]/admin/appointments/actions";
import { Loader2, Check, X, Trash2, Clock } from "lucide-react";

interface AppointmentActionsProps {
    tenantId: string;
    appointmentId: string;
    currentStatus: string;
}

export function AppointmentActions({ tenantId, appointmentId, currentStatus }: AppointmentActionsProps) {
    const [loading, setLoading] = useState<string | null>(null);

    const handleAction = async (action: string) => {
        setLoading(action);
        let res;
        if (action === "delete") {
            if (confirm("Are you sure you want to delete this appointment?")) {
                res = await deleteAppointment(tenantId, appointmentId);
            } else {
                setLoading(null);
                return;
            }
        } else {
            res = await updateAppointmentStatus(tenantId, appointmentId, action);
        }

        if (res?.success) {
            // Status updated, revalidatePath in action handles refresh
        } else if (res?.message) {
            alert(res.message);
        }
        setLoading(null);
    };

    return (
        <div className="flex gap-1 justify-end">
            {currentStatus === "pending_payment" && (
                <Button
                    variant="ghost"
                    size="icon"
                    title="Confirm Manually"
                    onClick={() => handleAction("confirmed")}
                    disabled={!!loading}
                >
                    {loading === "confirmed" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 text-green-500" />}
                </Button>
            )}

            {currentStatus === "confirmed" && (
                <>
                    <Button
                        variant="ghost"
                        size="icon"
                        title="Mark Completed"
                        onClick={() => handleAction("completed")}
                        disabled={!!loading}
                    >
                        {loading === "completed" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clock className="h-4 w-4 text-primary" />}
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        title="Mark No-Show"
                        onClick={() => handleAction("no_show")}
                        disabled={!!loading}
                    >
                        <X className="h-4 w-4 text-orange-500" />
                    </Button>
                </>
            )}

            <Button
                variant="ghost"
                size="icon"
                title="Cancel Appointment"
                onClick={() => handleAction("cancelled")}
                disabled={!!loading}
            >
                {loading === "cancelled" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 text-red-500" />}
            </Button>
        </div>
    );
}
