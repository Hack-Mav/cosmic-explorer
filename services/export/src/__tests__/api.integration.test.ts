import request from 'supertest';
import express from 'express';
import { ApolloServer } from 'apollo-server-express';
import jwt from 'jsonwebtoken';
import { typeDefs } from '../graphql/typeDefs';
import { resolvers } from '../graphql/resolvers';
import exportRoutes from '../routes/exportRoutes';
import analyticsRoutes from '../routes/analyticsRoutes';

describe('API Integration Tests', () => {
  let app: express.Application;
  let apolloServer: ApolloServer;
  let testUserToken: string;
  let testResearcherToken: string;
  let testAdminToken: string;

  beforeAll(async () => {
    // Create Express app
    app = express();
    app.use(express.json());

    // Create test JWT tokens
    const jwtSecret = process.env.JWT_SECRET || 'test-secret';
    
    testUserToken = jwt.sign(
      { id: 'test-user-1', email: 'user@test.com', role: 'registered' },
      jwtSecret
    );
    
    testResearcherToken = jwt.sign(
      { id: 'test-researcher-1', email: 'researcher@test.com', role: 'researcher' },
      jwtSecret
    );
    
    testAdminToken = jwt.sign(
      { id: 'test-admin-1', email: 'admin@test.com', role: 'admin' },
      jwtSecret
    );

    // Setup GraphQL context function
    const getGraphQLContext = ({ req }: { req: express.Request }) => {
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.split(' ')[1];
      
      let user = null;
      if (token) {
        try {
          user = jwt.verify(token, jwtSecret);
        } catch (error) {
          // Invalid token, user remains null
        }
      }
      
      return { user };
    };

    // Create Apollo Server
    apolloServer = new ApolloServer({
      typeDefs,
      resolvers,
      context: getGraphQLContext,
      introspection: true,
      playground: false
    });

    await apolloServer.start();
    apolloServer.applyMiddleware({ app, path: '/graphql' });

    // Setup REST routes
    app.use('/api/v1/export', exportRoutes);
    app.use('/api/v1/analytics', analyticsRoutes);

    // Health check endpoint
    app.get('/health', (req, res) => {
      res.json({ status: 'healthy' });
    });
  });

  afterAll(async () => {
    if (apolloServer) {
      await apolloServer.stop();
    }
  });

  describe('GraphQL API Structure', () => {
    describe('Schema Introspection', () => {
      it('should support GraphQL introspection', async () => {
        const introspectionQuery = `
          query IntrospectionQuery {
            __schema {
              types {
                name
                kind
              }
            }
          }
        `;

        const response = await request(app)
          .post('/graphql')
          .send({ query: introspectionQuery })
          .expect(200);

        expect(response.body.data).toBeDefined();
        expect(response.body.data.__schema).toBeDefined();
        expect(response.body.data.__schema.types).toBeInstanceOf(Array);
        
        // Check for key types
        const typeNames = response.body.data.__schema.types.map((type: any) => type.name);
        expect(typeNames).toContain('CelestialObject');
        expect(typeNames).toContain('ExportJob');
        expect(typeNames).toContain('Query');
        expect(typeNames).toContain('Mutation');
      });
    });

    describe('Query Structure', () => {
      it('should have celestialObjects query available', async () => {
        const query = `
          query {
            celestialObjects(pagination: { limit: 1 }) {
              objects {
                id
                name
                type
              }
              total
              hasMore
            }
          }
        `;

        const response = await request(app)
          .post('/graphql')
          .send({ query });

        // Should not have syntax errors
        expect(response.status).toBe(200);
        if (response.body.errors) {
          // If there are errors, they should be runtime errors, not syntax errors
          expect(response.body.errors[0].message).not.toContain('Cannot query field');
        }
      });

      it('should have celestialObject query available', async () => {
        const query = `
          query {
            celestialObject(id: "test-id") {
              id
              name
              type
              coordinates {
                rightAscension
                declination
                distance
              }
            }
          }
        `;

        const response = await request(app)
          .post('/graphql')
          .send({ query });

        expect(response.status).toBe(200);
        if (response.body.errors) {
          expect(response.body.errors[0].message).not.toContain('Cannot query field');
        }
      });

      it('should have searchCelestialObjects query available', async () => {
        const query = `
          query {
            searchCelestialObjects(query: "test", limit: 5) {
              id
              name
              type
            }
          }
        `;

        const response = await request(app)
          .post('/graphql')
          .send({ query });

        expect(response.status).toBe(200);
        if (response.body.errors) {
          expect(response.body.errors[0].message).not.toContain('Cannot query field');
        }
      });
    });

    describe('Authentication-Required Queries', () => {
      it('should require authentication for exportJob query', async () => {
        const query = `
          query {
            exportJob(id: "test-job-1") {
              id
              status
              progress
            }
          }
        `;

        const response = await request(app)
          .post('/graphql')
          .send({ query })
          .expect(200);

        expect(response.body.errors).toBeDefined();
        expect(response.body.errors[0].message).toContain('Authentication required');
      });

      it('should require authentication for userExportJobs query', async () => {
        const query = `
          query {
            userExportJobs {
              jobs {
                id
                status
              }
              total
            }
          }
        `;

        const response = await request(app)
          .post('/graphql')
          .send({ query })
          .expect(200);

        expect(response.body.errors).toBeDefined();
        expect(response.body.errors[0].message).toContain('Authentication required');
      });
    });

    describe('Mutation Structure', () => {
      it('should have createExport mutation available', async () => {
        const mutation = `
          mutation {
            createExport(input: {
              format: JSON
              limit: 100
            }) {
              id
              status
              format
            }
          }
        `;

        const response = await request(app)
          .post('/graphql')
          .send({ query: mutation });

        expect(response.status).toBe(200);
        if (response.body.errors) {
          // Should be authentication error, not syntax error
          expect(response.body.errors[0].message).not.toContain('Cannot query field');
        }
      });
    });

    describe('Authentication and Authorization', () => {
      it('should accept valid JWT tokens', async () => {
        const query = `
          query {
            exportJob(id: "test-job-1") {
              id
            }
          }
        `;

        const response = await request(app)
          .post('/graphql')
          .set('Authorization', `Bearer ${testResearcherToken}`)
          .send({ query })
          .expect(200);

        // Should not have authentication error
        if (response.body.errors) {
          expect(response.body.errors[0].message).not.toContain('Authentication required');
        }
      });

      it('should reject invalid JWT tokens', async () => {
        const query = `
          query {
            exportJob(id: "test-job-1") {
              id
            }
          }
        `;

        const response = await request(app)
          .post('/graphql')
          .set('Authorization', 'Bearer invalid-token')
          .send({ query })
          .expect(200);

        expect(response.body.errors).toBeDefined();
        expect(response.body.errors[0].message).toContain('Authentication required');
      });

      it('should enforce role-based access for createExport', async () => {
        const mutation = `
          mutation {
            createExport(input: {
              format: JSON
              limit: 100
            }) {
              id
            }
          }
        `;

        // Test with regular user (should fail)
        const userResponse = await request(app)
          .post('/graphql')
          .set('Authorization', `Bearer ${testUserToken}`)
          .send({ query: mutation })
          .expect(200);

        expect(userResponse.body.errors).toBeDefined();
        expect(userResponse.body.errors[0].message).toContain('Researcher role required');

        // Test with researcher (should not have role error)
        const researcherResponse = await request(app)
          .post('/graphql')
          .set('Authorization', `Bearer ${testResearcherToken}`)
          .send({ query: mutation })
          .expect(200);

        if (researcherResponse.body.errors) {
          expect(researcherResponse.body.errors[0].message).not.toContain('Researcher role required');
        }
      });
    });
  });

  describe('REST API Structure', () => {
    describe('Export Endpoints', () => {
      it('should have POST /api/v1/export endpoint', async () => {
        const response = await request(app)
          .post('/api/v1/export')
          .send({
            format: 'json',
            limit: 100
          });

        // Should not be 404 (endpoint exists)
        expect(response.status).not.toBe(404);
        // Should be 401 (authentication required)
        expect(response.status).toBe(401);
      });

      it('should have GET /api/v1/export/:jobId endpoint', async () => {
        const response = await request(app)
          .get('/api/v1/export/test-job-1');

        expect(response.status).not.toBe(404);
        expect(response.status).toBe(401);
      });

      it('should have GET /api/v1/export/:jobId/download endpoint', async () => {
        const response = await request(app)
          .get('/api/v1/export/test-job-1/download');

        expect(response.status).not.toBe(404);
        expect(response.status).toBe(401);
      });

      it('should have GET /api/v1/export/user/history endpoint', async () => {
        const response = await request(app)
          .get('/api/v1/export/user/history');

        expect(response.status).not.toBe(404);
        expect(response.status).toBe(401);
      });
    });

    describe('Analytics Endpoints', () => {
      it('should have GET /api/v1/analytics/usage endpoint', async () => {
        const response = await request(app)
          .get('/api/v1/analytics/usage');

        expect(response.status).not.toBe(404);
        expect(response.status).toBe(401);
      });

      it('should have GET /api/v1/analytics/exports endpoint', async () => {
        const response = await request(app)
          .get('/api/v1/analytics/exports');

        expect(response.status).not.toBe(404);
        expect(response.status).toBe(401);
      });

      it('should have GET /api/v1/analytics/health endpoint', async () => {
        const response = await request(app)
          .get('/api/v1/analytics/health');

        expect(response.status).not.toBe(404);
        expect(response.status).toBe(401);
      });

      it('should have GET /api/v1/analytics/user endpoint', async () => {
        const response = await request(app)
          .get('/api/v1/analytics/user');

        expect(response.status).not.toBe(404);
        expect(response.status).toBe(401);
      });
    });

    describe('Authentication and Authorization', () => {
      it('should require authentication for export endpoints', async () => {
        const endpoints = [
          { method: 'post', path: '/api/v1/export' },
          { method: 'get', path: '/api/v1/export/test-job-1' },
          { method: 'get', path: '/api/v1/export/test-job-1/download' },
          { method: 'get', path: '/api/v1/export/user/history' }
        ];

        for (const endpoint of endpoints) {
          const response = await request(app)[endpoint.method](endpoint.path);
          expect(response.status).toBe(401);
        }
      });

      it('should require authentication for analytics endpoints', async () => {
        const endpoints = [
          '/api/v1/analytics/usage',
          '/api/v1/analytics/exports',
          '/api/v1/analytics/health',
          '/api/v1/analytics/user'
        ];

        for (const endpoint of endpoints) {
          const response = await request(app).get(endpoint);
          expect(response.status).toBe(401);
        }
      });

      it('should accept valid JWT tokens for REST endpoints', async () => {
        const response = await request(app)
          .get('/api/v1/export/user/history')
          .set('Authorization', `Bearer ${testResearcherToken}`);

        // Should not be 401 (authentication passed)
        expect(response.status).not.toBe(401);
      });

      it('should reject invalid JWT tokens for REST endpoints', async () => {
        const response = await request(app)
          .get('/api/v1/export/user/history')
          .set('Authorization', 'Bearer invalid-token');

        // Could be 401 (invalid token) or 403 (forbidden)
        expect([401, 403]).toContain(response.status);
      });

      it('should enforce role-based access for admin endpoints', async () => {
        // Test with researcher (should fail for admin endpoints)
        const researcherResponse = await request(app)
          .get('/api/v1/analytics/usage')
          .set('Authorization', `Bearer ${testResearcherToken}`);

        expect(researcherResponse.status).toBe(403);

        // Test with admin (should not be forbidden)
        const adminResponse = await request(app)
          .get('/api/v1/analytics/usage')
          .set('Authorization', `Bearer ${testAdminToken}`);

        expect(adminResponse.status).not.toBe(403);
      });

      it('should enforce researcher role for export creation', async () => {
        // Test with regular user
        const userResponse = await request(app)
          .post('/api/v1/export')
          .set('Authorization', `Bearer ${testUserToken}`)
          .send({
            format: 'json',
            limit: 100
          });

        expect(userResponse.status).toBe(403);

        // Test with researcher
        const researcherResponse = await request(app)
          .post('/api/v1/export')
          .set('Authorization', `Bearer ${testResearcherToken}`)
          .send({
            format: 'json',
            limit: 100
          });

        expect(researcherResponse.status).not.toBe(403);
      });
    });

    describe('Request Validation', () => {
      it('should validate JSON content type', async () => {
        const response = await request(app)
          .post('/api/v1/export')
          .set('Authorization', `Bearer ${testResearcherToken}`)
          .set('Content-Type', 'text/plain')
          .send('invalid data');

        // Could be 400 (bad request) or 500 (server error due to parsing)
        expect([400, 500]).toContain(response.status);
      });

      it('should handle malformed JSON', async () => {
        const response = await request(app)
          .post('/api/v1/export')
          .set('Authorization', `Bearer ${testResearcherToken}`)
          .set('Content-Type', 'application/json')
          .send('{ invalid json }');

        expect(response.status).toBe(400);
      });
    });
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.status).toBe('healthy');
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed GraphQL queries', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: 'invalid graphql query' })
        .expect(400);

      expect(response.body.errors).toBeDefined();
    });

    it('should handle missing GraphQL query', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({});

      expect([400, 500]).toContain(response.status);
      if (response.body.errors) {
        expect(response.body.errors).toBeDefined();
      }
    });

    it('should return 404 for non-existent REST endpoints', async () => {
      const response = await request(app)
        .get('/api/v1/nonexistent')
        .expect(404);
    });

    it('should handle missing authorization header', async () => {
      const response = await request(app)
        .get('/api/v1/export/user/history')
        .expect(401);

      expect(response.body.error).toBeDefined();
    });
  });
});