import express from 'express';
import request from 'supertest';
import { rejectUntrustedMutationOrigins } from './request-origin';

describe('rejectUntrustedMutationOrigins', () => {
  const allowedOrigin = 'https://pos.example.com';
  const otherOrigin = 'https://other.example.com';
  const app = express();
  app.use(rejectUntrustedMutationOrigins([allowedOrigin]));
  app.get('/resource', (_req, res) => res.sendStatus(200));
  app.options('/resource', (_req, res) => res.sendStatus(204));
  app.post('/resource', (_req, res) => res.sendStatus(201));
  app.delete('/resource', (_req, res) => res.sendStatus(204));

  it('rejects an unknown browser origin on write requests', async () => {
    await request(app).post('/resource').set('Origin', otherOrigin).expect(403);
    await request(app).delete('/resource').set('Origin', 'null').expect(403);
  });

  it('allows write requests from a configured browser origin', async () => {
    await request(app).post('/resource').set('Origin', allowedOrigin).expect(201);
  });

  it('allows write requests from clients that omit Origin', async () => {
    await request(app).post('/resource').expect(201);
  });

  it('passes reads and preflights to the normal HTTP handlers', async () => {
    await request(app).get('/resource').set('Origin', otherOrigin).expect(200);
    await request(app).options('/resource').set('Origin', otherOrigin).expect(204);
  });
});
