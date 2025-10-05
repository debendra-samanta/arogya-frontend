// src/pages/OldBills.jsx
import { useEffect, useState, useRef } from 'react'
import apiService from '../services/api'
import BillViewModal from '../components/BillModal'

const PAGE_SIZE = 50

function OldBills() {
  const [bills, setBills] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [query, setQuery] = useState('')
  const debounceRef = useRef(null)

  // modal state
  const [selectedBill, setSelectedBill] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const fetchBills = async ({ page = 1, q = '' } = {}) => {
    try {
      setIsLoading(true)
      setError('')
      const qs = []
      if (q) qs.push(`q=${encodeURIComponent(q)}`)
      if (page && page > 1) qs.push(`page=${page}`)
      const path = `/bills/old${qs.length ? `?${qs.join('&')}` : ''}`
      const res = await apiService.request(path, { method: 'GET' })
      if (res && Array.isArray(res.bills)) {
        setBills(res.bills)
        setTotal(Number(res.total || 0))
        setPage(Number(res.page || page))
      } else {
        setBills(Array.isArray(res) ? res : [])
        setTotal(Array.isArray(res) ? res.length : 0)
      }
    } catch (err) {
      setError(err.message || 'Failed to load old bills')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchBills({ page: 1, q: '' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // debounce search input
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setQuery(searchTerm.trim())
      setPage(1)
      fetchBills({ page: 1, q: searchTerm.trim() })
    }, 400)
    return () => clearTimeout(debounceRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const gotoPage = (p) => {
    const next = Math.max(1, Math.min(totalPages, Number(p) || 1))
    setPage(next)
    fetchBills({ page: next, q: query })
  }

  // Open modal: use bill from list and try to refresh from server if GET /bills/:id exists
  const openBillModal = async (bill) => {
    setSelectedBill(bill)
    setIsModalOpen(true)

    const id = bill._id || bill.id || bill.billNo
    if (!id) return

    try {
      const fresh = await apiService.request(`/bills/${id}`, { method: 'GET' })
      if (fresh && typeof fresh === 'object' && (fresh._id || fresh.id)) {
        setSelectedBill(fresh)
      }
    } catch (err) {
      // ignore — backend may not have GET /bills/:id
    }
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setSelectedBill(null)
  }

  return (
    <div className="p-6">
      <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Old Bills</h2>
          <p className="text-gray-600">Browse previously generated bills (searchable by customer name).</p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-80">
            <input
              type="text"
              placeholder="Search by customer name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <svg className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <button
            onClick={() => {
              setSearchTerm('')
              setQuery('')
              setPage(1)
              fetchBills({ page: 1, q: '' })
            }}
            className="px-3 py-2 bg-gray-100 rounded-md hover:bg-gray-200 text-sm"
            aria-label="Clear search"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading && (
          <div className="p-6 text-center text-sm text-gray-500">Loading bills...</div>
        )}

        {!isLoading && error && (
          <div className="p-6 text-sm text-red-600">{error}</div>
        )}

        {!isLoading && !error && bills.length === 0 && (
          <div className="p-6 text-center text-gray-500">No bills found.</div>
        )}

        {!isLoading && bills.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bill No / ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {bills.map((bill) => (
                    <tr key={bill._id || bill.id || bill.billNo}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{bill._id || bill.id || bill.billNo || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{bill.customerName || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{bill.phone || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{bill.createdAt ? new Date(bill.createdAt).toLocaleString('en-IN') : '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ₹{Number((bill.totalAfterDiscount ?? bill.total) || 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => openBillModal(bill)}
                          className="px-3 py-1 bg-indigo-600 text-white rounded-md"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-sm text-gray-600">
                Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> — <span>{total}</span> total match{total !== 1 ? 'es' : ''}
              </div>

              <div className="flex items-center gap-2">
                <button onClick={() => gotoPage(1)} disabled={page === 1} className={`px-3 py-1 rounded-md text-sm ${page === 1 ? 'bg-gray-100 text-gray-400' : 'bg-white border hover:bg-gray-50'}`}>First</button>
                <button onClick={() => gotoPage(page - 1)} disabled={page === 1} className={`px-3 py-1 rounded-md text-sm ${page === 1 ? 'bg-gray-100 text-gray-400' : 'bg-white border hover:bg-gray-50'}`}>Prev</button>
                <button onClick={() => gotoPage(page + 1)} disabled={page === totalPages} className={`px-3 py-1 rounded-md text-sm ${page === totalPages ? 'bg-gray-100 text-gray-400' : 'bg-white border hover:bg-gray-50'}`}>Next</button>
                <button onClick={() => gotoPage(totalPages)} disabled={page === totalPages} className={`px-3 py-1 rounded-md text-sm ${page === totalPages ? 'bg-gray-100 text-gray-400' : 'bg-white border hover:bg-gray-50'}`}>Last</button>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">Go to</label>
                <input type="number" min="1" max={totalPages} value={page} onChange={(e) => {
                  const v = Number(e.target.value)
                  if (!v) return
                  gotoPage(v)
                }} className="w-20 px-2 py-1 border rounded-md text-sm" />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && selectedBill && (
        <BillViewModal bill={selectedBill} onClose={closeModal} />
      )}
    </div>
  )
}

export default OldBills
