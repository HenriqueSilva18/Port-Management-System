const request = require('supertest');

// Mock uuid to prevent ESM issues
jest.mock('uuid', () => ({
    v4: () => 'e2e-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
    validate: () => true
}));

import { startServer } from '../../src/app';
import { connect, clear, close } from './setup-e2e';
import { Server } from 'http';
import express from 'express';
import { VesselVisitExecutionModel } from '../../src/infrastructure/persistence/mongoose/schemas/VesselVisitExecutionSchema';

describe('E2E: Complementary Task API', () => {
    let app: express.Application;
    let server: Server;
    let createdTaskId: string;

    // Increase timeout for E2E tests dealing with Real DB
    jest.setTimeout(30000);

    beforeAll(async () => {
        // 1. Connect to Real DB
        await connect();

        // 2. Start Server Programmatically
        const instance = await startServer();
        if (instance) {
            app = instance.app;
            server = instance.server;
        }

        // 3. Bypass Auth
        process.env.SKIP_AUTH = 'true';
    });

    afterAll(async () => {
        // Cleanup
        delete process.env.SKIP_AUTH;
        await clear();
        await close();
        if (server) {
            server.close();
        }
    });

    it('should create a new complementary task', async () => {
        // Seed VVE for the task (use upsert to avoid duplicate key error if it exists)
        await VesselVisitExecutionModel.findOneAndUpdate(
            { _id: 'VVE9999999' },
            {
                _id: 'VVE9999999',
                vesselId: 'IMO9999999',
                actualArrival: new Date(),
                status: 'IN_PROGRESS',
                author: 'E2E Tester'
            },
            { upsert: true, new: true }
        );

        const payload = {
            vesselVisitExecutionId: 'VVE9999999',
            categoryId: 'CAT-E2E',
            description: 'E2E Test Task',
            duration: 3600,
            resourcesUsed: ['E2E Team'],
            status: 'PENDING'
        };

        const res = await request(app)
            .post('/api/complementary-tasks')
            .send(payload);

        if (res.status !== 201) {
            console.error('E2E Create Task Failed:', JSON.stringify(res.body, null, 2));
        }

        expect(res.status).toBe(201);
        expect(res.body.id).toBeDefined();
        createdTaskId = res.body.id;
    });

    it('should retrieve the created task', async () => {
        const res = await request(app)
            .get(`/api/complementary-tasks/${createdTaskId}`);

        expect(res.status).toBe(200);
        expect(res.body.id).toBe(createdTaskId);
        expect(res.body.description).toBe('E2E Test Task');
    });

    it('should retrieve analytics data', async () => {
        const res = await request(app)
            .get('/api/complementary-tasks/analytics/efficiency')
            .query({
                startDate: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
                endDate: new Date(Date.now() + 7200000).toISOString()    // 2 hours from now
            });

        if (res.status !== 200) {
            console.error('E2E Analytics Failed:', JSON.stringify(res.body, null, 2));
        }

        expect(res.status).toBe(200);
        expect(res.body.impacts).toBeDefined();
        expect(res.body.timeRange).toBeDefined();
        expect(res.body.efficiencyRatio).toBeDefined();
    });
});
