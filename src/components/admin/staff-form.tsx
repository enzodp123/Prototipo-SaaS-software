"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { createStaffMember, updateStaffServices } from "@/app/[domain]/admin/staff/actions";
import { Service } from "@/lib/data/services";
import { Loader2, Plus, UserPlus } from "lucide-react";

interface StaffFormProps {
    tenantId: string;
    services: Service[];
    staffMember?: any; // If provided, we are editing
}

export function StaffForm({ tenantId, services, staffMember }: StaffFormProps) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        fullName: staffMember?.full_name || "",
        role: staffMember?.role || "staff",
        phone: staffMember?.phone || "",
        selectedServices: staffMember?.staff_services?.map((ss: any) => ss.service_id) || []
    });

    const toggleService = (serviceId: string) => {
        setFormData(prev => ({
            ...prev,
            selectedServices: prev.selectedServices.includes(serviceId)
                ? prev.selectedServices.filter((id: string) => id !== serviceId)
                : [...prev.selectedServices, serviceId]
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            let profileId = staffMember?.id;

            if (!staffMember) {
                const res = await createStaffMember(tenantId, {
                    fullName: formData.fullName,
                    role: formData.role as 'admin' | 'staff',
                    phone: formData.phone
                });
                if (!res.success) throw new Error(res.message);
                profileId = res.data.id;
            }

            // Update assigned services
            const serviceRes = await updateStaffServices(tenantId, profileId, formData.selectedServices);
            if (!serviceRes.success) throw new Error(serviceRes.message);

            setOpen(false);
            if (!staffMember) {
                setFormData({ fullName: "", role: "staff", phone: "", selectedServices: [] });
            }
        } catch (error: any) {
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant={staffMember ? "ghost" : "default"}>
                    {staffMember ? "Edit" : (
                        <>
                            <UserPlus className="mr-2 h-4 w-4" />
                            Add Staff
                        </>
                    )}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{staffMember ? "Edit Staff Member" : "Add New Staff Member"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Full Name</Label>
                        <Input
                            required
                            placeholder="Staff Name"
                            value={formData.fullName}
                            onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Role</Label>
                            <select
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={formData.role}
                                onChange={e => setFormData({ ...formData, role: e.target.value as 'admin' | 'staff' })}
                            >
                                <option value="staff">Staff</option>
                                <option value="admin">Admin</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label>Phone (Optional)</Label>
                            <Input
                                placeholder="+54 ..."
                                value={formData.phone}
                                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-3">
                        <Label>Assigned Services</Label>
                        <div className="grid grid-cols-1 gap-2 border rounded-md p-3 max-h-40 overflow-y-auto">
                            {services.map(service => (
                                <div key={service.id} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={service.id}
                                        checked={formData.selectedServices.includes(service.id)}
                                        onCheckedChange={() => toggleService(service.id)}
                                    />
                                    <Label htmlFor={service.id} className="text-sm cursor-pointer">
                                        {service.name}
                                    </Label>
                                </div>
                            ))}
                            {services.length === 0 && <p className="text-xs text-muted-foreground">No services created yet.</p>}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {staffMember ? "Save Changes" : "Create Staff"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
