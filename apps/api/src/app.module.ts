import { Module } from '@nestjs/common';
import { DemoStoreModule } from './common/demo/demo-store.service';
import { HealthController } from './health/health.controller';
import { AuthController } from './modules/auth/auth.controller';
import { AuthService } from './modules/auth/auth.service';
import { PublicController } from './modules/public/public.controller';
import { BillingController } from './modules/billing/billing.controller';
import { SettingsController } from './modules/settings/settings.controller';
import { SuperAdminController } from './modules/super-admin/super-admin.controller';
import { PropertiesController } from './modules/properties/properties.controller';
import { PeopleController } from './modules/people/people.controller';
import { ApplicationsController } from './modules/applications/applications.controller';
import { LeasesController } from './modules/leases/leases.controller';
import { PortalsController } from './modules/portals/portals.controller';
import { AccountingController } from './modules/accounting/accounting.controller';
import { PaymentsController } from './modules/payments/payments.controller';
import { ReportsController } from './modules/reports/reports.controller';
import { MaintenanceController } from './modules/maintenance/maintenance.controller';
import { VendorsController } from './modules/vendors/vendors.controller';
import { InspectionsController } from './modules/inspections/inspections.controller';
import { MessagesController } from './modules/messages/messages.controller';

@Module({
  imports: [DemoStoreModule],
  controllers: [
    HealthController,
    AuthController,
    PublicController,
    BillingController,
    SettingsController,
    SuperAdminController,
    PropertiesController,
    PeopleController,
    ApplicationsController,
    LeasesController,
    PortalsController,
    AccountingController,
    PaymentsController,
    ReportsController,
    MaintenanceController,
    VendorsController,
    InspectionsController,
    MessagesController,
  ],
  providers: [AuthService],
})
export class AppModule {}
