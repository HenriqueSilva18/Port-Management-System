/**
 * System (Isolated) Tests for Vessel Visit Execution
 * 
 * Scope: Full Stack (Controller -> Service -> Domain -> Persistence)
 * Infrastructure: 
 *   - DB: In-Memory MongoDB (mongodb-memory-server)
 *   - HTTP: Supertest
 *   - External APIs: Mocked via Jest
 */

import 'reflect-metadata';
import express from 'express';
import { connect, close, clear } from './test-setup';
import config from '../../../src/config';

// Mock External HTTP Calls
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock uuid
jest.mock('uuid', () => ({
    v4: () => 'e2e-' + Math.random().toString(36).substring(2, 9),
    validate: () => true
}));

// Mock mongoose loader
jest.mock('../../../src/loaders/mongoose', () => {
    return () => {
        const mongoose = require('mongoose');
        return Promise.resolve(mongoose.connection.db);
    };
});

const request = require('supertest');

describe('System (Isolated): Vessel Visit Execution', () => {
    let app: express.Application;

    jest.setTimeout(30000);

    beforeAll(async () => {
        process.env.SKIP_AUTH = 'true';

        // 1. Start In-Memory DB
        await connect();

        // 2. Initialize App (Loaders)
        const loaders = require('../../../src/loaders').default;
        app = express();
        await loaders({ expressApp: app });
    });

    afterAll(async () => {
        delete process.env.SKIP_AUTH;
        await close();
        jest.restoreAllMocks();
    });

    afterEach(async () => {
        await clear();
        mockFetch.mockClear();
    });

    describe('US 4.1.9 - Update Executed Operations', () => {
        it('should create a VVE and update executed operations successfully', async () => {
            // 1. Create VVE
            const createPayload = {
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: '2025-12-30T10:00:00Z'
            };

            const createRes = await request(app)
                .post('/api/vessel-visit-executions')
                .send(createPayload)
                .expect(201);

            const vveId = createRes.body.id;
            expect(vveId).toBeDefined();

            // 2. Update Executed Operations
            const updatePayload = {
                operatorId: 'sys-test-user',
                operatorEmail: 'test@system.com',
                executedOperations: [
                    {
                        operationId: 'OP-SYS-001',
                        cargoType: 'CONTAINER',
                        quantity: 1,
                        actualDuration: 1800,
                        resourcesUsed: ['CRANE-SYS-1'],
                        actualStart: new Date().toISOString(),
                        actualEnd: new Date(Date.now() + 1800000).toISOString(),
                        status: 'COMPLETED'
                    }
                ]
            };

            const updateRes = await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/operations`)
                .send(updatePayload)
                .expect(200);

            // 3. Verify Response
            expect(updateRes.body.executedOperations).toHaveLength(1);
            expect(updateRes.body.executedOperations[0].operationId).toBe('OP-SYS-001');
            expect(updateRes.body.executedOperations[0].status).toBe('COMPLETED');

            // 4. Verify Persistence
            const getRes = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}`)
                .expect(200);

            expect(getRes.body.executedOperations).toHaveLength(1);
            expect(getRes.body.executedOperations[0].operationId).toBe('OP-SYS-001');
        });
    });
});
