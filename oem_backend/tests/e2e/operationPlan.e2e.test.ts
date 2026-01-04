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

describe('E2E: Operation Plan API (Real World Context)', () => {
    let app: express.Application;
    let server: Server;
    // Store Created Ids
    let createdPlanId: string;

    beforeAll(async () => {
        // 1. Connect to Real DB
        await connect();

        // 2. Start Server Programmatically (force random port to avoid conflicts)
        process.env.PORT = '0'; // 0 tells Node/Express to pick a random available port
        const instance = await startServer();
        if (instance) {
            app = instance.app;
            server = instance.server;
        }

        // 3. Bypass Auth for E2E (We want to test logic, not IAM availability)
        // In a true "Production" E2E we might want to get a real token, 
        // but for "Application" logic testing, bypassing the JWT check is acceptable
        // provided we trust the middleware contract.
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

    it('should create a new operation plan (Happy Path)', async () => {
        // Need a valid payload that aligns with the Real C# Backend Validator if active
        // Assuming C# Backend is running or we accept that validation might fail if not found.
        // If "Validation" service mocks external calls, this E2E might be hybrid.
        // But goal is "Real World".

        const payload = {
            notificationId: 'NOT-E2E-TEST-001',
            operations: [
                {
                    type: 'LOADING',
                    containerIso: 'CONT-E2E-001',
                    sequenceNumber: 1,
                    startTime: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
                    endTime: new Date(Date.now() + 7200000).toISOString(),   // 2 hours from now
                    status: 'TO_START_NO_DELAY',
                    assignedCrane: 'CRANE-01',
                    assignedStaff: ['STAFF-01']
                }
            ],
            metadata: {
                author: 'E2E Tester',
                authorId: 'e2e-user',
                authorEmail: 'e2e@test.com',
                algorithmUsed: 'simple'
            }
        };

        const res = await request(app)
            .post('/api/operation-plans')
            .send(payload);

        // If C# backend is NOT running, this might fail with 500 or validation error.
        // We expect strict success if environment is ready.
        if (res.status !== 201) {
            console.error('E2E Create Failed:', JSON.stringify(res.body, null, 2));
        }

        expect(res.status).toBe(201);
        expect(res.body.id).toBeDefined();
        createdPlanId = res.body.id;
    });

    it('should retrieve the created plan', async () => {
        const res = await request(app)
            .get(`/api/operation-plans/${createdPlanId}`);

        expect(res.status).toBe(200);
        expect(res.body.id).toBe(createdPlanId);
        expect(res.body.notificationId).toBe('NOT-E2E-TEST-001');
    });

    it('should update the plan', async () => {
        const updatePayload = {
            operations: [
                {
                    type: 'LOADING',
                    containerIso: 'CONT-E2E-001',
                    sequenceNumber: 1,
                    startTime: new Date(Date.now() + 4000000).toISOString(), // Shifted
                    endTime: new Date(Date.now() + 7200000).toISOString(),
                    status: 'TO_START_NO_DELAY',
                    assignedCrane: 'CRANE-01',
                    assignedStaff: ['STAFF-01']
                }
            ],
            reasonForChange: 'E2E Update Test',
            authorId: 'e2e-user',
            authorEmail: 'e2e@test.com'
        };

        const res = await request(app)
            .put(`/api/operation-plans/${createdPlanId}`)
            .send(updatePayload);

        if (res.status !== 200) {
            console.error('E2E Update Failed:', JSON.stringify(res.body, null, 2));
        }

        expect(res.status).toBe(200);
    });
});
