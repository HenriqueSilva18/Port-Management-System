/**
 * System (Isolated) Tests for Incident Types (US 4.1.12)
 * 
 * Scope: Full Stack (Controller -> Service -> Domain -> Persistence)
 * Infrastructure: 
 *   - DB: In-Memory MongoDB (mongodb-memory-server)
 *   - HTTP: Supertest
 *   - External APIs: Mocked via Jest (None for IncidentType, but good practice to keep isolation setup)
 */

import 'reflect-metadata';
import express from 'express';
import { connect, close, clear } from './test-setup';
import config from '../../../src/config';

// Mock External HTTP Calls (Standard isolation mock)
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock uuid
jest.mock('uuid', () => ({
    v4: () => 'sys-inc-' + Math.random().toString(36).substring(2, 9),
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

describe('System (Isolated): Incident Types', () => {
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

    describe('US 4.1.12 - Manage Incident Types', () => {
        it('should create incident type and verify details', async () => {
            // 1. Create Incident Type
            const payload = {
                name: 'System Failure',
                description: 'Critical system failure test',
                severity: 'CRITICAL'
            };

            const createRes = await request(app)
                .post('/api/incident-types')
                .send(payload)
                .expect(201);

            const code = createRes.body.code;
            expect(code).toBeDefined();

            // 2. Verify creation via GET
            const getRes = await request(app)
                .get(`/api/incident-types/${code}`)
                .expect(200);

            expect(getRes.body.name).toBe(payload.name);
            expect(getRes.body.severity).toBe('CRITICAL');
        });

        it('should handle hierarchy creation correctly', async () => {
            // 1. Create Parent
            const parent = await request(app)
                .post('/api/incident-types')
                .send({ name: 'Security', severity: 'MAJOR' })
                .expect(201);

            const parentId = parent.body.code;

            // 2. Create Child
            const child = await request(app)
                .post('/api/incident-types')
                .send({ name: 'Breach', severity: 'CRITICAL', parentId: parentId })
                .expect(201);

            expect(child.body.parentId).toBe(parentId);

            // 3. Verify Children Endpoint
            const childrenRes = await request(app)
                .get(`/api/incident-types/${parentId}/children`)
                .expect(200);

            expect(childrenRes.body).toHaveLength(1);
            expect(childrenRes.body[0].code).toBe(child.body.code);
        });
    });
});
