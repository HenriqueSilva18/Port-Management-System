import Joi from 'joi';

export const createComplementaryTaskSchema = Joi.object({
    vesselVisitExecutionId: Joi.string().pattern(/^VVE\d{7}$/).required(),
    categoryId: Joi.string().required(),
    description: Joi.string().max(500).required(),
    duration: Joi.number().positive().required(),
    resourcesUsed: Joi.array().items(Joi.string()).required(),
    status: Joi.string().valid('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional(),
    observations: Joi.string().max(1000).optional()
});

export const updateComplementaryTaskSchema = Joi.object({
    duration: Joi.number().positive().optional(),
    status: Joi.string().valid('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional(),
    observations: Joi.string().max(1000).optional()
}).min(1);

export const listQuerySchema = Joi.object({
    vesselVisitExecutionId: Joi.string().pattern(/^VVE\d{7}$/).optional(),
    categoryId: Joi.string().optional(),
    status: Joi.string().valid('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional(),
    createdAfter: Joi.string().isoDate().optional(),
    createdBefore: Joi.string().isoDate().optional(),
    page: Joi.number().integer().min(1).optional().default(1),
    limit: Joi.number().integer().min(1).max(100).optional().default(10)
});

export const analyticsQuerySchema = Joi.object({
    startDate: Joi.string().isoDate().required(),
    endDate: Joi.string().isoDate().required()
});

export const idParamSchema = Joi.object({
    id: Joi.string().pattern(/^CTASK\d{7}$/).required()
});
