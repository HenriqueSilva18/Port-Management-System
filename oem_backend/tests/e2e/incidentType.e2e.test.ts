import 'reflect-metadata';
import express from 'express';
import { connect, close, clear } from './setup-e2e';

// Mock uuid to avoid ESM issues
jest.mock('uuid', () => ({
    v4: () => 'e2e-uuid-' + Math.random(),
    validate: () => true
}));

const request = require('supertest');

describe('E2E: Incident Types (US 4.1.12)', () => {
    let app: express.Application;

    jest.setTimeout(30000);

    beforeAll(async () => {
        process.env.SKIP_AUTH = 'true';
        await connect();
        const loaders = require('../../src/loaders').default;
        app = express();
        await loaders({ expressApp: app });
    });

    afterAll(async () => {
        delete process.env.SKIP_AUTH;
        await close();
    });

    afterEach(async () => {
        await clear();
    });

    it('should maintain data integrity through create-read-update cycle', async () => {
        // 1. Create Parent Type
        const parentPayload = {
            name: 'Environmental',
            description: 'Env factors',
            severity: 'MINOR'
        };

        const createParentRes = await request(app)
            .post('/api/incident-types')
            .send(parentPayload)
            .expect(201);

        const parentId = createParentRes.body.code;
        expect(parentId).toMatch(/^T-INC\d{3}$/);

        // 2. Create Child Type
        const childPayload = {
            name: 'Fog',
            description: 'Dense fog',
            severity: 'MAJOR',
            parentId: parentId
        };

        const createChildRes = await request(app)
            .post('/api/incident-types')
            .send(childPayload)
            .expect(201);

        const childId = createChildRes.body.code;
        expect(createChildRes.body.parentId).toBe(parentId);

        // 3. List and Verify Hierarchy
        const listRes = await request(app)
            .get('/api/incident-types')
            .query({ parentId: parentId })
            .expect(200);

        expect(listRes.body).toHaveLength(1);
        expect(listRes.body[0].code).toBe(childId);

        // 4. Update Child
        const updatePayload = {
            name: 'Dense Fog',
            severity: 'CRITICAL'
        };

        const updateRes = await request(app)
            .put(`/api/incident-types/${childId}`)
            .send(updatePayload)
            .expect(200);

        expect(updateRes.body.name).toBe('Dense Fog');
        expect(updateRes.body.severity).toBe('CRITICAL');

        // 5. Verify Persistence
        const getRes = await request(app)
            .get(`/api/incident-types/${childId}`)
            .expect(200);

        expect(getRes.body.name).toBe('Dense Fog');
    });

    it('should return 400 for invalid data', async () => {
        await request(app)
            .post('/api/incident-types')
            .send({ name: '', severity: 'INVALID' })
            .expect(400); // Validation error
    });

    it('should return 404 for non-existent type', async () => {
        await request(app)
            .get('/api/incident-types/T-INC999')
            .expect(404);
    });
});
