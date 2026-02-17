import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

export default function BookingSuccessPage({ searchParams }: { searchParams: Promise<{ appointmentId: string }> }) {
    // const { appointmentId } = await searchParams; // Next 15

    return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center bg-muted/20">
            <div className="rounded-full bg-green-100 p-6 mb-6">
                <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold mb-2">Booking Confirmed!</h1>
            <p className="text-muted-foreground mb-8 text-lg">
                Your appointment has been successfully scheduled.
            </p>
            <div className="flex gap-4">
                <Button asChild>
                    <Link href="/">Back to Home</Link>
                </Button>
            </div>
        </div>
    );
}
