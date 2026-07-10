import Row from 'renderer/components/common/Row';
import TextElement from 'renderer/components/common/TextElement';
import { DecoratedPrice } from 'utils/helper';
import { STRINGS } from 'utils/language/en';
import { ORDER } from 'utils/types';

interface IOrderInvoiceProps {
  order: ORDER;
  refundOrder: ORDER;
}

const OrderInvoice: React.FC<IOrderInvoiceProps> = ({ order, refundOrder }) => {
  // An item-based refund populates orderProducts; an amount-only refund leaves it empty.
  const hasRefundItems = (refundOrder?.orderProducts?.length ?? 0) > 0;
  const refundedTotal = refundOrder?.accumulatedPayment?.totalAmount || 0;

  return (
    <div className="space-y-1">
      <Row className="justify-between">
        <TextElement>{STRINGS.subTotal}</TextElement>
        <TextElement>
          {DecoratedPrice(
            order?.accumulatedPayment?.subTotal -
              (hasRefundItems
                ? refundOrder?.accumulatedPayment?.subTotal || 0
                : 0),
          )}
        </TextElement>
      </Row>

      <Row className="justify-between">
        <TextElement>{STRINGS.discount}</TextElement>
        <TextElement>
          {DecoratedPrice(
            order?.accumulatedPayment?.discount -
              (hasRefundItems
                ? refundOrder?.accumulatedPayment?.discount || 0
                : 0),
          )}
        </TextElement>
      </Row>

      <Row className="justify-between">
        <TextElement>{STRINGS.Tax}</TextElement>
        <TextElement>
          {DecoratedPrice(
            order?.accumulatedPayment?.tax -
              (hasRefundItems ? refundOrder?.accumulatedPayment?.tax || 0 : 0),
          )}
        </TextElement>
      </Row>

      {order.type === 2 && (
        <Row className="justify-between">
          <TextElement>{STRINGS.deliveryCharges}</TextElement>

          <TextElement>
            {DecoratedPrice(
              (order?.accumulatedPayment?.customDeliveryCharges || 0) -
                (hasRefundItems
                  ? refundOrder?.accumulatedPayment?.customDeliveryCharges || 0
                  : 0),
            )}
          </TextElement>
        </Row>
      )}

      {order?.loyaltySaving ? (
        <Row className="justify-between">
          <TextElement>{STRINGS.loyaltyDiscount}</TextElement>

          <TextElement>{DecoratedPrice(order?.loyaltySaving)}</TextElement>
        </Row>
      ) : (
        ''
      )}

      {refundedTotal > 0 && (
        <Row className="justify-between">
          <TextElement>{STRINGS.refunded}</TextElement>

          <TextElement>
            {DecoratedPrice(order?.accumulatedPayment.tip || 0)}
          </TextElement>
        </Row>
      )}

      {order?.accumulatedPayment?.tip ? (
        <Row className="justify-between">
          <TextElement>{STRINGS.tip}</TextElement>

          <TextElement>
            {DecoratedPrice(order?.accumulatedPayment.tip)}
          </TextElement>
        </Row>
      ) : (
        ''
      )}

      <Row className="justify-between">
        <TextElement as="h4">{STRINGS.total}</TextElement>

        <TextElement as="h4">
          {DecoratedPrice(
            order?.accumulatedPayment?.totalAmount -
              (refundOrder?.accumulatedPayment?.totalAmount || 0) -
              (order?.loyaltySaving || 0) +
              (order?.accumulatedPayment?.customDeliveryCharges || 0) -
              (refundOrder?.accumulatedPayment?.customDeliveryCharges || 0),
          )}
        </TextElement>
      </Row>
    </div>
  );
};

export default OrderInvoice;
