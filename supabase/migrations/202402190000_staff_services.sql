-- Create staff_services join table
CREATE TABLE staff_services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(profile_id, service_id)
);

-- Index for performance
CREATE INDEX idx_staff_services_profile_id ON staff_services(profile_id);
CREATE INDEX idx_staff_services_service_id ON staff_services(service_id);

-- Enable RLS
ALTER TABLE staff_services ENABLE ROW LEVEL SECURITY;

-- Basic policy: Admins/Staff can read/write everything for their tenant
CREATE POLICY "Admins/Staff can manage staff_services" ON staff_services
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM profiles p
            WHERE p.id = staff_services.profile_id
            AND p.tenant_id IN (
                SELECT tenant_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'staff')
            )
        )
    );
