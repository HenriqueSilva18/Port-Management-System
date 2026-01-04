/**
 * Schema exports
 * Centralized export point for all Mongoose schemas and models
 */

export {
  OperationPlanModel,
  IOperationPlanDocument,
  IOperationDocument,
  IOperationDocument as IPlannedOperationDocument, // Legacy alias
} from './OperationPlanSchema';

export {
  VesselVisitExecutionModel,
  IVesselVisitExecutionDocument,
  IExecutedOperationDocument,
} from './VesselVisitExecutionSchema';

export {
  IncidentModel,
  IIncidentDocument,
  IIncidentNoteDocument,
} from './IncidentSchema';

export {
  IncidentTypeModel,
  IIncidentTypeDocument,
} from './IncidentTypeSchema';

export {
  ComplementaryTaskModel,
  IComplementaryTaskDocument,
} from './ComplementaryTaskSchema';

export {
  TaskCategoryModel,
  ITaskCategoryDocument,
} from './TaskCategorySchema';
