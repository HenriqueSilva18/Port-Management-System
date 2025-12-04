import { Router } from 'express';
import operationPlanRoutes from './routes/operationPlanRoutes';
import vesselVisitExecutionRoutes from './routes/vesselVisitExecutionRoutes';
import incidentRoutes from './routes/incidentRoutes';
import incidentTypeRoutes from './routes/incidentTypeRoutes';
import complementaryTaskRoutes from './routes/complementaryTaskRoutes';
import taskCategoryRoutes from './routes/taskCategoryRoutes';

export default () => {
    const app = Router();

    // Register all routes
    operationPlanRoutes(app);
    vesselVisitExecutionRoutes(app);
    incidentRoutes(app);
    incidentTypeRoutes(app);
    complementaryTaskRoutes(app);
    taskCategoryRoutes(app);

    return app;
}