import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

type Props = {
    searchParams: Promise<{
        appointmentId?: string;
        external_reference?: string;
        payment_id?: string;
        collection_id?: string;
        status?: string;
        collection_status?: string;
    }>;
};

export default async function BookingSuccessPage({ searchParams }: Props) {
    const { appointmentId, external_reference, payment_id, collection_id, status, collection_status } = await searchParams;

    // Normalize params
    const fAppointmentId = appointmentId || external_reference;
    const fPaymentId = payment_id || collection_id;
    const fStatus = status || collection_status;

    let message = "Your appointment has been successfully scheduled.";
    let isSuccess = true;

    if (fAppointmentId && fPaymentId && fStatus === "approved") {
        const { verifyPayment } = await import("../actions"); // Dynamic import to avoid circular dep issues in some setups, though standard import is fine usually
        const result = await verifyPayment(fAppointmentId, fPaymentId, fStatus);

        if (result?.error) {
            isSuccess = false;
            message = "Payment verified, but failed to update appointment. Please contact support.";
        } else {
            message = "Payment confirmed! Your appointment is locked in.";
        }
    } else if (fStatus && fStatus !== "approved") {
        isSuccess = false;
        message = "Payment was not approved. Please try again.";
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center bg-muted/20">
            <div className={`rounded-full p-6 mb-6 ${isSuccess ? "bg-green-100" : "bg-red-100"}`}>
                {isSuccess ? (
                    <CheckCircle2 className="h-12 w-12 text-green-600" />
                ) : (
                    <div className="h-12 w-12 text-red-600 font-bold text-3xl">!</div>
                )}
            </div>
            <h1 className="text-3xl font-bold mb-2">{isSuccess ? "Booking Confirmed!" : "Booking Issue"}</h1>
            <p className="text-muted-foreground mb-8 text-lg">
                {message}
            </p>
            <div className="flex gap-4">
                <Button asChild>
                    <Link href="/">Back to Home</Link>
                </Button>
            </div>
        </div>
    );

}
