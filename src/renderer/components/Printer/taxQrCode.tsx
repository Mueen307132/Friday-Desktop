import QRCode from 'react-qr-code';
import { renderToString } from 'react-dom/server';

const QRCodes = (taxInvoiceNumber: any) => {
  return renderToString(
    <QRCode
      size={256}
      style={{
        height: 'auto',
        maxWidth: '100%',
        width: '30%',
        marginLeft: '35%',
        marginTop: '10px',
      }}
      value={
        window.env.taxEntity === 'SRB'
          ? `https://pos.srb.gos.pk/InvoiceVerification/InvoiceStatus.jsp?invoiceVerification=${taxInvoiceNumber}`
          : window.env.taxEntity === 'PRA'
            ? 'https://e.pra.punjab.gov.pk/IMSFiscalReport/SearchPOSInvoice_Report.aspx'
            : `Invoice Number: ${taxInvoiceNumber}`
      }
      viewBox={`0 0 256 256`}
    />,
  );
};
export default QRCodes;
