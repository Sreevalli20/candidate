import app from '../server';

// Vercel Serverless Function handler
export default async function handler(req: any, res: any) {
  // Pass Vercel's request/response directly to Express
  return app(req, res);
}
