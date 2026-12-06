import { Request, Response } from 'express';
import * as orderService from '../services/orderService.js';
import { ApiResponse, Order, CreateOrderPayload, OrderStatus, PaymentStatus } from '../types/index.js';
import { resolveChatOwner } from '../middleware/chatIdentity.js';
import { verifyAuthToken } from '../services/jwtService.js';
import { ChatError } from '../types/chat.js';

async function resolveOrderUserId(req: Request, res: Response): Promise<number | null> {
  if (req.get('authorization')) {
    const owner = await resolveChatOwner(req, res).catch(() => null);
    if (owner?.userId) return owner.userId;
  }

  const tokenCookie = req.headers.cookie
    ?.split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith('nutrimate_auth='));
  const token = tokenCookie?.slice('nutrimate_auth='.length);
  if (!token) return null;

  const claims = verifyAuthToken(token);
  if (!claims) return null;
  const userId = Number(claims.sub);
  return Number.isSafeInteger(userId) && userId > 0 ? userId : null;
}

export async function createOrder(req: Request, res: Response<ApiResponse<Order>>): Promise<void> {
  try {
    const payload = req.body as CreateOrderPayload;
    const ownerUserId = await resolveOrderUserId(req, res);
    const order = await orderService.createOrder(payload, ownerUserId);
    res.status(201).json({
      success: true,
      message: `Đặt hàng thành công! Mã đơn: ${order.orderCode}`,
      data: order,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi khi tạo đơn hàng';
    const status = err instanceof ChatError ? err.status : 400;
    res.status(status).json({ success: false, message });
  }
}

export async function getOrders(req: Request, res: Response<ApiResponse<Order[]>>): Promise<void> {
  try {
    const ownerUserId = await resolveOrderUserId(req, res);
    const orders = await orderService.getOrders(ownerUserId);
    res.json({
      success: true,
      total: orders.length,
      data: orders,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi khi tải danh sách đơn hàng';
    res.status(500).json({ success: false, message });
  }
}

export async function getOrderById(req: Request<{ id: string }>, res: Response<ApiResponse<Order>>): Promise<void> {
  try {
    const { id } = req.params;
    const order = await orderService.getOrderById(id);
    if (!order) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng yêu cầu' });
      return;
    }
    res.json({ success: true, data: order });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi khi tra cứu đơn hàng';
    res.status(500).json({ success: false, message });
  }
}

const VALID_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'pending',
  'confirmed',
  'packing',
  'shipping',
  'delivered',
  'cancelled',
]);

export async function updateOrderStatus(
  req: Request<{ id: string }, ApiResponse<Order>, { status?: OrderStatus }>,
  res: Response<ApiResponse<Order>>
): Promise<void> {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!status || !VALID_ORDER_STATUSES.has(status)) {
      res.status(400).json({ success: false, message: 'Trạng thái đơn hàng không hợp lệ' });
      return;
    }
    const updated = await orderService.updateStatus(id, status);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng để cập nhật' });
      return;
    }
    res.json({
      success: true,
      message: `Đã cập nhật trạng thái đơn hàng ${updated.orderCode} sang ${status}`,
      data: updated,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi khi cập nhật trạng thái đơn hàng';
    const statusCode = err instanceof orderService.OrderStatusTransitionError ? 400 : 500;
    res.status(statusCode).json({ success: false, message });
  }
}

export async function updatePaymentStatus(
  req: Request<{ id: string }, ApiResponse<Order>, { paymentStatus?: PaymentStatus; status?: OrderStatus }>,
  res: Response<ApiResponse<Order>>
): Promise<void> {
  try {
    const { id } = req.params;
    const { paymentStatus, status } = req.body;
    if (!paymentStatus) {
      res.status(400).json({ success: false, message: 'Thiếu trạng thái thanh toán' });
      return;
    }
    const updated = await orderService.updatePaymentStatus(id, paymentStatus, status);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng để cập nhật' });
      return;
    }
    res.json({
      success: true,
      message: `Đã cập nhật trạng thái thanh toán đơn hàng ${updated.orderCode} sang ${paymentStatus}`,
      data: updated,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi khi cập nhật trạng thái thanh toán';
    res.status(500).json({ success: false, message });
  }
}

export async function cancelOrder(
  req: Request<{ id: string }, ApiResponse<Order>, { reason?: string }>,
  res: Response<ApiResponse<Order>>
): Promise<void> {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const cancelled = await orderService.cancelOrder(id, reason);
    if (!cancelled) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng để hủy' });
      return;
    }
    res.json({
      success: true,
      message: `Đã hủy đơn hàng #${cancelled.orderCode} thành công`,
      data: cancelled,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi khi hủy đơn hàng';
    res.status(400).json({ success: false, message });
  }
}
