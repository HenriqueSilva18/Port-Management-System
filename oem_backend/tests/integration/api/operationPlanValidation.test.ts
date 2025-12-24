/**
 * Integration tests for Operation Plan search validation middleware
 * Tests the validation of query parameters at the API endpoint level
 */

import request from 'supertest';
import express, { Express } from 'express';
import { validateQuery } from '../../../src/api/middlewares/validator';
import { searchOperationPlansQuerySchema } from '../../../src/api/validation/searchOperationPlansSchema';

describe('Operation Plan Search Validation Integration', () => {
  let app: Express;

  beforeAll(() => {
    // Create a minimal Express app for testing
    app = express();
    app.use(express.json());

    // Mock endpoint that uses the validation middleware
    app.get(
      '/api/operation-plans',
      validateQuery(searchOperationPlansQuerySchema),
      (req, res) => {
        // Return validated query to verify it was processed correctly
        res.status(200).json({
          success: true,
          query: req.validatedQuery || req.query
        });
      }
    );
  });

  describe('Date format validation (DD-MM-YYYY)', () => {
    it('should return 400 for invalid date format (YYYY-MM-DD)', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ startDate: '2024-01-01' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
      expect(response.body.message).toContain('Invalid query parameters');
    });

    it('should return 400 for invalid date (32-01-2024)', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ date: '32-01-2024' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('should return 200 for valid DD-MM-YYYY date', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ startDate: '01-01-2024', endDate: '31-12-2024' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Status validation', () => {
    it('should return 400 for invalid status value', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ statuses: 'INVALID_STATUS' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
      expect(response.body.details[0].message).toContain('Invalid status value');
    });

    it('should return 200 for valid status values', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ statuses: 'PENDING,IN_PROGRESS,COMPLETED' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Pagination validation', () => {
    it('should return 400 for page < 1', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ page: 0 });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
      expect(response.body.details[0].message).toContain('page must be at least 1');
    });

    it('should return 400 for limit > 100', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ limit: 101 });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
      expect(response.body.details[0].message).toContain('limit must not exceed 100');
    });

    it('should return 200 with default pagination values', async () => {
      const response = await request(app)
        .get('/api/operation-plans');

      expect(response.status).toBe(200);
      expect(response.body.query.page).toBe(1);
      expect(response.body.query.limit).toBe(20);
    });

    it('should return 200 for valid pagination', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ page: 2, limit: 50 });

      expect(response.status).toBe(200);
      expect(response.body.query.page).toBe(2);
      expect(response.body.query.limit).toBe(50);
    });
  });

  describe('Sort parameter validation', () => {
    it('should return 400 for invalid sortBy value', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ sortBy: 'invalidField' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
      expect(response.body.details[0].message).toContain('sortBy must be one of');
    });

    it('should return 400 for invalid sortOrder value', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ sortOrder: 'ascending' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
      expect(response.body.details[0].message).toContain('sortOrder must be either asc or desc');
    });

    it('should return 200 for valid sort parameters', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ sortBy: 'startTime', sortOrder: 'desc' });

      expect(response.status).toBe(200);
      expect(response.body.query.sortBy).toBe('startTime');
      expect(response.body.query.sortOrder).toBe('desc');
    });
  });

  describe('Combined validation', () => {
    it('should return 400 when date conflicts with startDate/endDate', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ date: '01-01-2024', startDate: '01-01-2024' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('should return 400 when endDate is before startDate', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ startDate: '31-12-2024', endDate: '01-01-2024' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('should return 200 for valid combined filters', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({
          startDate: '01-01-2024',
          endDate: '31-12-2024',
          vesselName: 'MAERSK',
          dockIds: 'BERTH-A1,BERTH-A2',
          statuses: 'PENDING,IN_PROGRESS',
          sortBy: 'startTime',
          sortOrder: 'asc',
          page: 1,
          limit: 20
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Whitespace handling', () => {
    it('should trim whitespace from string parameters', async () => {
      const response = await request(app)
        .get('/api/operation-plans')
        .query({ vesselId: '  IMO9876543  ', vesselName: '  MAERSK  ' });

      expect(response.status).toBe(200);
      expect(response.body.query.vesselId).toBe('IMO9876543');
      expect(response.body.query.vesselName).toBe('MAERSK');
    });
  });
});
