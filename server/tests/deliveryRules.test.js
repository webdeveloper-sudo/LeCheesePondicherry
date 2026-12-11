const mockCreateOrderSession = jest.fn();
jest.mock('../utils/cashfree', () => ({
  createOrderSession: mockCreateOrderSession,
  getCashfreeOrder: jest.fn(),
}));

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../server');
const dbHelper = require('./dbHelper');
const User = require('../models/User');
const Product = require('../models/Product');

const mumbai = { addressLine1: 'x', city: 'Mumbai', state: 'Maharashtra', pincode: '400001', mobile: '9876543210' };
const chennai = { ...mumbai, city: 'Chennai', state: 'Tamil Nadu', pincode: '600001' };

let token;

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  await dbHelper.connect();
});
beforeEach(async () => {
  mockCreateOrderSession.mockReset();
  mockCreateOrderSession.mockResolvedValue({ payment_session_id: 's', order_id: 'o' });
  const user = await User.create({ email: 'buyer@example.com', name: 'Buyer' });
  token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
});
afterEach(async () => await dbHelper.clearDatabase());
afterAll(async () => await dbHelper.closeDatabase());

const createSession = (productIds, shippingAddress) =>
  request(app)
    .post('/api/orders/session')
    .set('Authorization', `Bearer ${token}`)
    .send({
      items: productIds.map((productId) => ({ productId, quantity: 1, price: 100 })),
      orderAmount: 100,
      finalAmount: 100,
      shippingAddress,
    });

describe('Delivery restrictions on payment sessions', () => {
  it('rejects perishable products outside their delivery area', async () => {
    const res = await createSession(['baby-swiss', 'paneer'], mumbai);
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain('paneer');
    expect(res.body.message).not.toContain('baby-swiss');
    expect(mockCreateOrderSession).not.toHaveBeenCalled();
  });

  it('resolves products ordered by database id', async () => {
    const paneer = await Product.create({
      name: 'Paneer', slug: 'paneer', description: 'd', shortDescription: 's',
      price: 110, category: 'fresh', weight: '200g',
    });
    const res = await createSession([paneer._id.toString()], mumbai);
    expect(res.statusCode).toBe(400);
  });

  it('accepts deliverable orders', async () => {
    expect((await createSession(['paneer', 'burrata'], chennai)).statusCode).toBe(200);
    expect((await createSession(['baby-swiss'], mumbai)).statusCode).toBe(200);
  });

  it('rejects orders without items', async () => {
    expect((await createSession([], chennai)).statusCode).toBe(400);
  });
});
