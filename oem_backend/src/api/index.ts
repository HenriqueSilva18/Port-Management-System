import { Router } from 'express';
import operationPlanRoutes from './routes/operationPlanRoutes';
import vesselVisitExecutionRoutes from './routes/vesselVisitExecutionRoutes';
import incidentRoutes from './routes/incidentRoutes';
import incidentTypeRoutes from './routes/incidentTypeRoutes';
import complementaryTaskRoutes from './routes/complementaryTaskRoutes';
import taskCategoryRoutes from './routes/taskCategoryRoutes';
import schedulingRoutes from './routes/schedulingRoutes';
import privacyPolicyRoutes from './routes/privacyPolicyRoutes';
import gdprRoutes from './routes/gdprRoutes';
import auditLogRoutes from './routes/auditLogs';

export default () => {
    const app = Router();

    // Register all routes
    operationPlanRoutes(app);
    vesselVisitExecutionRoutes(app);
    incidentRoutes(app);
    incidentTypeRoutes(app);
    complementaryTaskRoutes(app);
    taskCategoryRoutes(app);
    schedulingRoutes(app);
    privacyPolicyRoutes(app);
    gdprRoutes(app);
    auditLogRoutes(app);

    return app;
}