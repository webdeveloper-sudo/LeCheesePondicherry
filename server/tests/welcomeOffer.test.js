const request = require('supertest');
const jwt = require('jsonwebtoken');
const mockCashfree = { createOrderSession: jest.fn(), getCashfreeOrder: jest.fn() };
jest.mock('../utils/cashfree', () => mockCashfree);
jest.mock('../utils/emailService', () => ({ sendOrderConfirmationEmail: jest.fn() }));
const app = require('../server');
const dbHelper = require('./dbHelper');
const User = require('../models/User');
const Order = require('../models/Order');
const Setting = require('../models/Setting');

const CODE = 'LPCPONGAL15';
const address = { name: 'A', addressLine1: '1 St', city: 'Puducherry', state: 'Puducherry', pincode: '605001', mobile: '9876543210' };
const items = [{ productId: 'test-item', productName: 'Test', quantity: 1, price: 1000, weight: '200g' }];

let user, auth;
const validate = (token = auth) => {
  const req = request(app).post('/api/orders/validate-coupon');
  if (token) req.set('Authorization', token);
  return req.send({ couponCode: CODE, orderAmount: 1000 });
};
const session = (discount) =>
  request(app).post('/api/orders/session').set('Authorization', auth).send({
    items, shippingAddress: address, orderAmount: 1000, discount, finalAmount: 1000 - discount, couponName: CODE,
  });
const pastOrder = (extra = {}) =>
  Order.create({ orderId: `ORD-${Math.random()}`, user: user._id, orderAmount: 1000, finalAmount: 1000, paymentStatus: 'completed', items, deliveryAddress: address, ...extra });

beforeAll(async () => await dbHelper.connect());
beforeEach(async () => {
  user = await User.create({ email: 'a@example.com', name: 'A', mobile: '9876543210', isEmailVerified: true });
  auth = `Bearer ${jwt.sign({ id: user._id, role: 'user' }, process.env.JWT_SECRET)}`;
  await Setting.create({ firstTimeOffer: { isEnabled: true, couponCode: CODE, discountPercent: 15 } });
  mockCashfree.createOrderSession.mockImplementation(async ({ orderId }) => ({ payment_session_id: 's', order_id: orderId }));
  mockCashfree.getCashfreeOrder.mockResolvedValue({ order_status: 'PAID', cf_order_id: '1' });
});
afterEach(async () => await dbHelper.clearDatabase());
afterAll(async () => await dbHelper.closeDatabase());

describe('Festive coupon', () => {
  it('needs a logged-in customer', async () => {
    const res = await validate(null);
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/log in/i);
  });

  it('gives new customers 15% and returning customers 10%', async () => {
    expect((await validate()).body.data.discountAmount).toBe(150);
    await pastOrder();
    expect((await validate()).body.data.discountAmount).toBe(100);
    expect((await session(150)).statusCode).toBe(400);
    expect((await session(100)).statusCode).toBe(200);
  });

  it('works once per customer, even if the browser hides the coupon', async () => {
    const paid = await session(150);
    expect(paid.statusCode).toBe(200);
    const verified = await request(app).post('/api/orders/verify').set('Authorization', auth).send({
      orderId: paid.body.data.order_id,
      orderData: { items, orderAmount: 1000, finalAmount: 850, shippingAddress: address },
    });
    expect(verified.body.data.couponCode).toBe(CODE);

    const again = await validate();
    expect(again.statusCode).toBe(400);
    expect(again.body.message).toMatch(/already used/i);
    expect((await session(100)).statusCode).toBe(400);
  });

  it('can be used again when the earlier order was cancelled', async () => {
    await pastOrder({ couponCode: CODE, orderStatus: 'cancelled' });
    expect((await validate()).statusCode).toBe(200);
  });
});
