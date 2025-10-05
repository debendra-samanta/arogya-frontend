import { useEffect, useRef } from 'react'
import jsPDF from 'jspdf'

function ThermalBill({
  billData,
  customerDetails,
  billItems,
  discountPercent,
  subtotal,
  discountAmount,
  total,
  onClose
}) {
  const billRef = useRef(null)

  const generateBillNumber = () => `MP-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`

  const formatDateTime = () => {
    const now = new Date()
    const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    return `${dateStr} ${timeStr}`
  }

  const numberToWords = (num) => {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

    if (num === 0) return 'Zero'
    if (num < 10) return ones[num]
    if (num < 20) return teens[num - 10]
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '')
    if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 ? ' ' + numberToWords(num % 100) : '')
    if (num < 100000) return numberToWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 ? ' ' + numberToWords(num % 1000) : '')
    if (num < 10000000) return numberToWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 ? ' ' + numberToWords(num % 100000) : '')
    return numberToWords(Math.floor(num / 10000000)) + ' Crore' + (num % 10000000 ? ' ' + numberToWords(num % 10000000) : '')
  }

  const formatAmountInWords = (amount) => {
    const rupees = Math.floor(amount)
    const paise = Math.round((amount - rupees) * 100)

    let words = numberToWords(rupees) + ' Rupees'
    if (paise > 0) words += ` ${numberToWords(paise)} Paise`
    words += ' Only'

    return words
  }

  const wrapText = (text, maxLen = 36) => {
    if (!text) return ''
    const words = String(text).split(' ')
    let line = ''
    const lines = []
    words.forEach(w => {
      if ((line + ' ' + w).trim().length <= maxLen) {
        line = (line + ' ' + w).trim()
      } else {
        if (line) lines.push(line)
        if (w.length > maxLen) {
          let start = 0
          while (start < w.length) {
            lines.push(w.slice(start, start + maxLen))
            start += maxLen
          }
          line = ''
        } else {
          line = w
        }
      }
    })
    if (line) lines.push(line)
    return lines.join('\n')
  }

  const padRight = (left, right, width = 36) => {
    const leftStr = String(left)
    const rightStr = String(right)
    if (leftStr.length + rightStr.length >= width) {
      const available = Math.max(0, width - 1 - rightStr.length)
      return leftStr.slice(0, available) + ' ' + rightStr
    }
    const spaces = ' '.repeat(width - leftStr.length - rightStr.length)
    return leftStr + spaces + rightStr
  }

  function centerText(text, width = 36) {
    const t = String(text)
    if (t.length >= width) return t.slice(0, width)
    const leftPad = Math.floor((width - t.length) / 2)
    const rightPad = width - t.length - leftPad
    return ' '.repeat(leftPad) + t + ' '.repeat(rightPad)
  }

  const renderPlainText = () => {
    const widthChars = 36
    const lines = []

    lines.push(centerText('AROGYA MEDICAL', widthChars))
    lines.push(centerText('Kakdwip Bus Stand', widthChars))
    lines.push(centerText('Ph: +91-98765-43210', widthChars))
    lines.push(centerText('GST: 22AAAAA0000A1Z5', widthChars))
    lines.push(centerText('Lic: DL-123456789', widthChars))
    lines.push('-'.repeat(widthChars))

    lines.push(padRight('Bill No:', generateBillNumber(), widthChars))
    lines.push(padRight('Date:', formatDateTime(), widthChars))
    lines.push(padRight('Customer:', customerDetails.name || '-', widthChars))
    lines.push(padRight('Phone:', customerDetails.phone || '-', widthChars))
    if (customerDetails.address) {
      lines.push('Address:')
      lines.push(wrapText(customerDetails.address, widthChars))
    }

    lines.push('-'.repeat(widthChars))
    lines.push(centerText('MEDICINE DETAILS', widthChars))
    lines.push('-'.repeat(widthChars))

    billItems.forEach((item, idx) => {
      const idxName = `${idx + 1}. ${item.name}`
      lines.push(wrapText(idxName, widthChars))
      const qtyLine = `Qty: ${item.quantity} x ₹${Number(item.price).toFixed(2)}`
      const totalLine = `₹${(item.price * item.quantity).toFixed(2)}`
      lines.push(padRight(qtyLine, totalLine, widthChars))
    })

    lines.push('-'.repeat(widthChars))
    lines.push(padRight('Sub Total:', `₹${subtotal.toFixed(2)}`, widthChars))
    if (discountPercent > 0) {
      lines.push(padRight(`Discount (${discountPercent}%):`, `-₹${discountAmount.toFixed(2)}`, widthChars))
    }
    lines.push('-'.repeat(widthChars))
    lines.push(padRight('GRAND TOTAL (after discount):', `₹${total.toFixed(2)}`, widthChars))
    lines.push('-'.repeat(widthChars))
    lines.push(centerText(`Amount: ${formatAmountInWords(total)}`, widthChars))
    lines.push('-'.repeat(widthChars))
    lines.push(padRight('Payment Mode:', 'CASH', widthChars))
    lines.push(padRight('Amount Paid:', `₹${total.toFixed(2)}`, widthChars))
    lines.push('-'.repeat(widthChars))

    lines.push(centerText('Thank you for choosing AROGYA MEDICAL', widthChars))
    lines.push(centerText('Take medicines as prescribed', widthChars))
    lines.push(centerText('* Computer generated bill *', widthChars))
    lines.push(centerText('- - - - - CUT HERE - - - - -', widthChars))

    return lines.join('\n')
  }

  const handlePrint = () => {
  // Create a narrow receipt-sized PDF (58mm wide)
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [58, 200], // width 58mm, initial height 200mm (we'll add pages if needed)
  });

  // Use monospaced font to match the <pre> preview (Courier is built-in)
  // setFont accepts 'courier' which is monospace
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(8); // adjust if you want slightly bigger/smaller

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  const marginLeft = 2; // mm
  const marginRight = 2;
  const usableWidth = pageWidth - marginLeft - marginRight;

  // We'll use a small line height that looks like a thermal printer
  const lineHeight = 3.2; // mm per line
  const topMargin = 4; // initial top offset

  const lines = renderPlainText().split('\n');

  let y = topMargin;

  lines.forEach((ln) => {
    // splitTextToSize uses units in the same as pdf (mm) when font size set,
    // but it expects a string width in points; using usableWidth gives good results
    const wrapped = pdf.splitTextToSize(ln, usableWidth);

    wrapped.forEach((wLine) => {
      // If adding the next line will overflow current page, add a page
      if (y + lineHeight > pageHeight - 4) { // 4mm bottom padding
        pdf.addPage([pageWidth, pageHeight]);
        // Re-set font & size on new page (jsPDF sometimes resets some settings)
        pdf.setFont('courier', 'normal');
        pdf.setFontSize(8);
        y = topMargin;
      }
      pdf.text(String(wLine), marginLeft, y);
      y += lineHeight;
    });
  });

  // If you want to trim blank trailing space by adjusting page height dynamically,
  // jsPDF doesn't support shrinking the page after creation. Instead we create enough pages
  // and leave them. For thermal printing the extra white space is usually fine.

  // Convert PDF to Base64 (data URI) and send to PdfChannel if available
  try {
    const dataUriString = pdf.output('datauristring'); // "data:application/pdf;base64,..."
    const pdfBase64 = dataUriString.split(',')[1];

    if (window.PdfChannel && typeof window.PdfChannel.postMessage === 'function') {
      // Send Base64 only (as you had before)
      window.PdfChannel.postMessage(pdfBase64);
    } else {
      // Fallback for browser: download file
      const fileName = `Bill_${generateBillNumber()}_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(fileName);
    }
  } catch (err) {
    // If something goes wrong with Base64 conversion, fallback to save
    console.error('PDF generation error:', err);
    const fileName = `Bill_${generateBillNumber()}_${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(fileName);
  }
};


  // const handlePrint = () => {
  //   const pdf = new jsPDF({
  //     orientation: 'portrait',
  //     unit: 'mm',
  //     format: [58, 200]
  //   })

  //   const pageWidth = pdf.internal.pageSize.getWidth()
  //   const margin = 2
  //   const usableWidth = pageWidth - margin * 2

  //   pdf.setFont('courier', 'normal')
  //   pdf.setFontSize(8)

  //   const plainText = renderPlainText().split('\n')
  //   const lineHeight = 3.2
  //   let y = margin + 2

  //   plainText.forEach((ln) => {
  //     const wrapped = pdf.splitTextToSize(ln, usableWidth)
  //     wrapped.forEach((wLine) => {
  //       if (y + lineHeight > pdf.internal.pageSize.getHeight() - margin) {
  //         pdf.addPage([58, 200])
  //         y = margin + 2
  //         pdf.setFont('courier', 'normal')
  //         pdf.setFontSize(8)
  //       }
  //       pdf.text(wLine, margin + 0.5, y)
  //       y += lineHeight
  //     })
  //   })

  //   const fileName = `Bill_${generateBillNumber()}_${new Date().toISOString().split('T')[0]}.pdf`
  //   pdf.save(fileName)
  // }

  useEffect(() => {}, [])

  return (
    <>
      <style jsx>{`
        .overlay { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.7); z-index: 50; padding: 10px; }
        .panel { width: 100%; max-width: 900px; height: 90vh; background: #fff; border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; }
        .header { display:flex; justify-content:space-between; align-items:center; padding:12px; border-bottom:1px solid #eee; background:#fafafa; }
        .content { display:flex; gap:12px; flex:1; overflow:hidden; }
        .preview { flex:1; padding:12px; overflow:auto; display:flex; align-items:center; justify-content:center; }
        .text-box { width:220px; background:#fff; border:1px solid #ddd; padding:8px; }
        pre.thermal { margin:0; font-family: "Courier New", monospace; font-size:11px; line-height:1.0; white-space:pre-wrap; word-wrap:break-word; }
        .summary { width:320px; min-width:240px; max-width:360px; padding:12px; overflow:auto; border-left:1px solid #eee; background:#fbfbfb; }
        .btn { padding:8px 12px; border-radius:6px; cursor:pointer; border:none; font-weight:600; }
      `}</style>

      <div className="overlay">
        <div className="panel" role="dialog" aria-modal="true">
          <div className="header">
            <h3 style={{margin:0}}>Bill Preview — 58 mm</h3>
            <div style={{display:'flex', gap:8}}>
              <button onClick={handlePrint} className="btn" style={{background:'#16a34a', color:'#fff'}}>Download PDF</button>
              <button onClick={onClose} className="btn" style={{background:'#6b7280', color:'#fff'}}>Close</button>
            </div>
          </div>

          <div className="content">
            <div className="preview">
              <div className="text-box" ref={billRef}>
                <pre className="thermal">{renderPlainText()}</pre>
              </div>
            </div>

            <div className="summary">
              <h4 style={{marginTop:0}}>Bill Summary</h4>
              <div style={{fontSize:13, marginBottom:8}}>
                <div><strong>Customer:</strong> {customerDetails.name}</div>
                <div><strong>Phone:</strong> {customerDetails.phone}</div>
                {customerDetails.address && <div><strong>Address:</strong> {customerDetails.address}</div>}
              </div>

              <div style={{marginBottom:10}}>
                <strong>Items ({billItems.length})</strong>
                <div style={{marginTop:8, maxHeight:220, overflow:'auto'}}>
                  {billItems.map((it, i) => (
                    <div key={it.id} style={{marginBottom:6, fontSize:13}}>
                      <div><strong>{i+1}. {it.name}</strong></div>
                      <div>Qty: {it.quantity} × ₹{Number(it.price).toFixed(2)} = ₹{(it.price * it.quantity).toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{padding:8, background:'#f0fdf4', border:'1px solid #dcfce7', borderRadius:6}}>
                <div style={{display:'flex', justifyContent:'space-between'}}><span>Sub Total</span><span>₹{subtotal.toFixed(2)}</span></div>
                {discountPercent > 0 && (
                  <div style={{display:'flex', justifyContent:'space-between', color:'#b91c1c'}}><span>Discount ({discountPercent}%)</span><span>-₹{discountAmount.toFixed(2)}</span></div>
                )}
                <div style={{borderTop:'1px dashed #bbf7d0', marginTop:8, paddingTop:8, display:'flex', justifyContent:'space-between', fontWeight:700}}><span>GRAND TOTAL</span><span>₹{total.toFixed(2)}</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default ThermalBill
