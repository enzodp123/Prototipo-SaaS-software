"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminDateNav({ initialDate }: { initialDate: string }) {
    const router = useRouter();
    const searchParams = useSearchParams();

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const date = e.target.value;
        const params = new URLSearchParams(searchParams.toString());
        params.set("date", date);
        router.push(`?${params.toString()}`);
    };

    return (
        <div className="flex items-center gap-2">
            <Label className="text-sm font-medium">Viewing date:</Label>
            <Input
                type="date"
                value={initialDate}
                onChange={handleDateChange}
                className="w-40"
            />
        </div>
    );
}
