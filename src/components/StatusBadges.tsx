import { CheckCircle2, Clock, CookingPot, PackageCheck, XCircle } from 'lucide-react';
import type { OrderStatus, PaymentMethod, PaymentStatus } from '../types/menu';
import { getOrderStatusLabel, getPaymentMethodLabel } from '../utils/menuHelpers';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const label = getOrderStatusLabel(status);
  switch (status) {
    case 'pending_payment':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-[#B45309] border border-amber-200 whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'processing':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-[#B45309] border border-amber-200 whitespace-nowrap">
          <CookingPot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'ready':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#15803D] border border-emerald-200 whitespace-nowrap">
          <PackageCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#15803D] border border-emerald-200 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#DC2626] border border-red-200 whitespace-nowrap">
          <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
  }
}

export function PaymentStatusText({
  status,
  method,
}: {
  status: PaymentStatus;
  method?: PaymentMethod;
}) {
  const paid = status === 'paid';
  return (
    <span
      className={`text-xs font-semibold whitespace-nowrap ${
        paid ? 'text-[#16A34A]' : 'text-[#D97706]'
      }`}
    >
      {method ? `${getPaymentMethodLabel(method)} · ` : ''}
      {paid ? 'Lunas' : 'Belum Bayar'}
    </span>
  );
}
