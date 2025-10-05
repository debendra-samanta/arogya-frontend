// src/components/BillViewModal.jsx
import { useEffect } from 'react'

export default function BillViewModal({ bill, onClose }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!bill) return null

  const formatCurrency = (v) => `₹${Number(v ?? 0).toFixed(2)}`
  const formatDate = (d) => (d ? new Date(d).toLocaleString('en-IN') : '-')

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center">
      {/* backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* modal */}
      <div className="relative z-70 w-full max-w-4xl mx-4 bg-white rounded-lg shadow-lg overflow-auto max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-semibold">Bill — {bill._id || bill.id || bill.billNo || ''}</h3>
          <div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="px-3 py-1 text-sm bg-gray-100 rounded hover:bg-gray-200"
            >
              Close
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Customer / meta */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <h4 className="text-sm font-medium text-gray-600">Customer</h4>
              <div className="mt-1 text-sm text-gray-900">{bill.customerName || '-'}</div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-600">Phone</h4>
              <div className="mt-1 text-sm text-gray-900">{bill.phone || '-'}</div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-600">Date</h4>
              <div className="mt-1 text-sm text-gray-900">{formatDate(bill.createdAt)}</div>
            </div>

            <div className="sm:col-span-3">
              <h4 className="text-sm font-medium text-gray-600">Address</h4>
              <div className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{bill.address || '-'}</div>
            </div>
          </section>

          {/* Items */}
          <section>
            <h4 className="text-sm font-medium text-gray-600 mb-2">Purchased Items</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left">Medicine</th>
                    <th className="px-3 py-2 text-left">Requested Qty</th>
                    <th className="px-3 py-2 text-left">Batches Used</th>
                    <th className="px-3 py-2 text-left">Line Total</th>
                    <th className="px-3 py-2 text-left">Discount</th>
                    <th className="px-3 py-2 text-left">After Discount</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {Array.isArray(bill.items) && bill.items.length > 0 ? (
                    bill.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 align-top w-48">
                          <div className="font-medium">{it.medicineName || it.medicineId || '-'}</div>
                        </td>

                        <td className="px-3 py-2 align-top">{it.requestedQuantity ?? '-'}</td>

                        <td className="px-3 py-2 align-top">
                          {Array.isArray(it.usedStocks) && it.usedStocks.length > 0 ? (
                            <div className="text-xs text-gray-700">
                              {it.usedStocks.map((s, si) => (
                                <div key={si} className="flex gap-2">
                                  <span className="min-w-[80px]">{s.batchNo || s.stockId}</span>
                                  <span>Qty: {s.quantity}</span>
                                  <span>@ {formatCurrency(s.unitPrice)}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-gray-500">—</span>
                          )}
                        </td>

                        <td className="px-3 py-2 align-top">{formatCurrency(it.lineTotal)}</td>

                        <td className="px-3 py-2 align-top">
                          {it.discountPercent ? `${it.discountPercent}% (${formatCurrency(it.discountAmount || 0)})` : '—'}
                        </td>

                        <td className="px-3 py-2 align-top">{formatCurrency(it.lineTotalAfterDiscount)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="px-3 py-4 text-sm text-gray-500">No items found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Totals */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="text-sm text-gray-700 space-y-1">
              <div className="flex justify-between"><span>Subtotal:</span><strong>{formatCurrency(bill.totalBeforeDiscount)}</strong></div>
              <div className="flex justify-between"><span>Total Discount:</span><strong>{formatCurrency(bill.totalDiscountAmount)}</strong></div>
              <div className="flex justify-between"><span>Grand Total:</span><strong>{formatCurrency(bill.totalAfterDiscount ?? bill.total)}</strong></div>
            </div>

            <div className="text-sm text-gray-700">
              <div><span className="font-medium">Overall Discount:</span> {bill.discountPercent ? `${bill.discountPercent}%` : '—'}</div>
              <div className="mt-2"><span className="font-medium">Created:</span> {formatDate(bill.createdAt)}</div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
