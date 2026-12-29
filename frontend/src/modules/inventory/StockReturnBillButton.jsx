import { useState } from 'react';
import { Button } from '@mui/material';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { useDispatch } from 'react-redux';
import BillPrintDialog from '../../components/BillPrintDialog';
import { useNotification } from '../../context/NotificationProvider';
import { createStockReturnBill } from './stockReturnSlice';
import StockReturnBillPrint from './StockReturnBillPrint';

/** "Make Bill" until the return has a bill, then "Print Bill". */
function StockReturnBillButton({ stockReturn }) {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const hasBill = Boolean(stockReturn.bill?.billNumber);

  if (!hasBill && stockReturn.status === 'CANCELLED') return null;

  const handleClick = async () => {
    if (hasBill) {
      setOpen(true);
      return;
    }
    setSaving(true);
    try {
      const updated = await dispatch(createStockReturnBill(stockReturn._id || stockReturn.id)).unwrap();
      showNotification(`Bill ${updated.bill.billNumber} is ready.`, 'success');
      setOpen(true);
    } catch (err) {
      showNotification(typeof err === 'string' ? err : 'Failed to make the return bill', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button
        size="small"
        variant={hasBill ? 'outlined' : 'contained'}
        startIcon={hasBill ? <PrintOutlinedIcon /> : <ReceiptLongOutlinedIcon />}
        onClick={handleClick}
        disabled={saving}
        sx={{ whiteSpace: 'nowrap' }}
      >
        {saving ? 'Making...' : hasBill ? 'Print Bill' : 'Make Bill'}
      </Button>
      <BillPrintDialog open={open && hasBill} onClose={() => setOpen(false)}>
        <StockReturnBillPrint stockReturn={stockReturn} />
      </BillPrintDialog>
    </>
  );
}

export default StockReturnBillButton;
