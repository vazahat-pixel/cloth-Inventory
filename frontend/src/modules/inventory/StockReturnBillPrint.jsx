import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { formatDateDDMMYYYY } from '../../utils/formatters';

const money = (value) => Number(value || 0).toFixed(2);

const PRINT_CSS = `
@media print {
  #root, .MuiDialogActions-root, .MuiBackdrop-root { display: none !important; }
  body { background: #fff !important; margin: 0 !important; }
  .MuiDialog-root, .MuiDialog-container, .MuiDialog-paper, .MuiDialogContent-root {
    display: block !important; position: static !important; overflow: visible !important;
    height: auto !important; max-height: none !important; max-width: none !important;
    width: 100% !important; margin: 0 !important; box-shadow: none !important;
  }
  .MuiDialogContent-root > div { padding: 0 !important; }
  .stock-return-bill thead { display: table-header-group; }
  .stock-return-bill tr, .stock-return-bill .keep-together { break-inside: avoid; }
  @page { size: A4 portrait; margin: 10mm; }
}
`;

function Party({ label, party = {} }) {
  const cityLine = [party.city, party.state].filter(Boolean).join(', ');
  return (
    <Box sx={{ flex: 1, p: 1, border: '1px solid #000' }}>
      <Typography sx={{ fontSize: 11, fontWeight: 700 }}>{label}</Typography>
      <Typography sx={{ fontSize: 13, fontWeight: 800 }}>{party.name}</Typography>
      <Typography sx={{ fontSize: 11 }}>{party.address}</Typography>
      <Typography sx={{ fontSize: 11 }}>{cityLine}{party.pincode ? ` - ${party.pincode}` : ''}</Typography>
      {party.phone && <Typography sx={{ fontSize: 11 }}>Phone: {party.phone}</Typography>}
      <Typography sx={{ fontSize: 11, fontWeight: 700 }}>GSTIN: {party.gstNumber || '-'}</Typography>
    </Box>
  );
}

function TotalRow({ label, value, strong }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', px: 1, py: 0.25 }}>
      <Typography sx={{ fontSize: strong ? 13 : 11, fontWeight: strong ? 800 : 500 }}>{label}</Typography>
      <Typography sx={{ fontSize: strong ? 13 : 11, fontWeight: strong ? 800 : 500 }}>₹{money(value)}</Typography>
    </Box>
  );
}

function StockReturnBillPrint({ stockReturn }) {
  const bill = stockReturn?.bill;
  if (!bill) return null;

  const isChallan = bill.billType === 'CHALLAN';
  const headers = ['#', 'Item', 'HSN', 'Qty', 'MRP', 'Disc %', 'Rate', ...(isChallan ? [] : ['Taxable', 'GST %', 'GST']), 'Amount'];

  return (
    <Box
      className="stock-return-bill"
      sx={{
        color: '#000',
        bgcolor: '#fff',
        fontFamily: 'Arial, sans-serif',
        '& .MuiTableCell-root': { border: '1px solid #000', color: '#000', fontSize: 11, px: 0.75, py: 0.4 },
        '& .MuiTableCell-head': { fontWeight: 800 },
      }}
    >
      <style>{PRINT_CSS}</style>

      <Box sx={{ textAlign: 'center', mb: 1 }}>
        <Typography sx={{ fontSize: 18, fontWeight: 800 }}>
          {isChallan ? 'STOCK RETURN CHALLAN' : 'STOCK RETURN BILL'}
        </Typography>
        <Typography sx={{ fontSize: 11 }}>
          {isChallan ? 'Store to warehouse, same GSTIN. Not a tax invoice.' : 'Store to warehouse'}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1, mb: 1, fontSize: 12 }}>
        <span><strong>Bill No:</strong> {bill.billNumber}</span>
        <span><strong>Bill Date:</strong> {formatDateDDMMYYYY(bill.billDate)}</span>
        <span><strong>Return No:</strong> {stockReturn.returnNumber}</span>
        <span><strong>Return Date:</strong> {formatDateDDMMYYYY(stockReturn.initiatedAt || stockReturn.createdAt)}</span>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
        <Party label="From (Store)" party={bill.from} />
        <Party label="To (Warehouse)" party={bill.to} />
      </Box>

      <Table size="small">
        <TableHead>
          <TableRow>
            {headers.map((header) => (
              <TableCell key={header} align={['#', 'Item', 'HSN'].includes(header) ? 'left' : 'right'}>{header}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {bill.items.map((item, index) => (
            <TableRow key={`${item.variantId}-${index}`}>
              <TableCell>{index + 1}</TableCell>
              <TableCell>{item.itemName}<br />{item.sku}{item.size ? ` | Size: ${item.size}` : ''}</TableCell>
              <TableCell>{item.hsnCode}</TableCell>
              <TableCell align="right">{item.qty}</TableCell>
              <TableCell align="right">{money(item.mrp)}</TableCell>
              <TableCell align="right">{money(item.discountPercent)}</TableCell>
              <TableCell align="right">{money(item.rate)}</TableCell>
              {!isChallan && (
                <>
                  <TableCell align="right">{money(item.taxableAmount)}</TableCell>
                  <TableCell align="right">{item.gstPercent}</TableCell>
                  <TableCell align="right">{money(item.cgst + item.sgst + item.igst)}</TableCell>
                </>
              )}
              <TableCell align="right">{money(item.total)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Box className="keep-together">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 1 }}>
          <Box sx={{ flex: 1, fontSize: 12 }}>
            <div><strong>Total Qty:</strong> {bill.totalQty} Pcs</div>
            {stockReturn.reason && <div><strong>Reason:</strong> {stockReturn.reason}</div>}
          </Box>
          <Box sx={{ width: 260, border: '1px solid #000', py: 0.5 }}>
            {!isChallan && <TotalRow label="Taxable Amount" value={bill.taxableAmount} />}
            {bill.cgst > 0 && <TotalRow label="CGST" value={bill.cgst} />}
            {bill.sgst > 0 && <TotalRow label="SGST" value={bill.sgst} />}
            {bill.igst > 0 && <TotalRow label="IGST" value={bill.igst} />}
            <TotalRow label={isChallan ? 'Total Value' : 'Grand Total'} value={bill.grandTotal} strong />
          </Box>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 7, fontSize: 12 }}>
          <span>Store Signature</span>
          <span>Warehouse Receiver Signature</span>
        </Box>
      </Box>
    </Box>
  );
}

export default StockReturnBillPrint;
