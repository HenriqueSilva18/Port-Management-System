/**
 * Central export for all repository interfaces
 */
export {
  IOperationPlanRepository,
  PlanFilters,
  EnhancedPlanFilters,
  SortOptions,
  EnhancedPagination,
  Pagination as OperationPlanPagination
} from './IOperationPlanRepository';

// Legacy PlanStatus for backward compatibility with scheduling
export enum PlanStatus {
  DRAFT = 'DRAFT',
  SAVED = 'SAVED',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED'
}

export {
  IVesselVisitExecutionRepository,
  ExecutionFilters,
  Pagination as VesselVisitExecutionPagination
} from './IVesselVisitExecutionRepository';
export {
  IIncidentRepository,
  IncidentFilters,
  IncidentStatistics,
  Pagination as IncidentPagination
} from './IIncidentRepository';
export {
  IComplementaryTaskRepository,
  TaskFilters,
  TaskEfficiencyStatistics,
  Pagination as ComplementaryTaskPagination
} from './IComplementaryTaskRepository';
export {
  IIncidentTypeRepository,
  IncidentTypeFilters,
  IncidentTypePagination,
  PaginatedIncidentTypes
} from './IIncidentTypeRepository';
export { IVveUpdateLogRepository } from './IVveUpdateLogRepository';
