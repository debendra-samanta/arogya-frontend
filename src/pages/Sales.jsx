import { useEffect, useState } from 'react'
import apiService from '../services/api'

function Sales() {
  const [medicines, setMedicines] = useState([])
  const [isLoadingList, setIsLoadingList] = useState(false)
  const [listError, setListError] = useState('')
  const [expandedRows, setExpandedRows] = useState({})

  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedMedicine, setSelectedMedicine] = useState(null)
  const [showModifyModal, setShowModifyModal] = useState(false)
  const [showAddStockModal, setShowAddStockModal] = useState(false)
  const [newStock, setNewStock] = useState({ batchNo: '', quantity: '', expiry: '', price: '' })
  const [isAddingStock, setIsAddingStock] = useState(false)
  const [addStockError, setAddStockError] = useState('')
  const [modifyDeltas, setModifyDeltas] = useState({})
  const [isSavingModify, setIsSavingModify] = useState(false)
  const [modifyError, setModifyError] = useState('')
  const [newMedicine, setNewMedicine] = useState({
    name: '',
    stock: '',
    price: '',
    expiryDate: '',
    batchNo: ''
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  // Remove old subtract flow; modify popup only for now

  // Fetch medicines from API
  useEffect(() => {
    const fetchMedicines = async () => {
      try {
        setIsLoadingList(true)
        setListError('')
        const data = await apiService.request('/medicines', {
          method: 'GET'
        })
        // Expecting array of medicines with stock as an array
        const normalized = Array.isArray(data) ? data : []
        setMedicines(normalized)
      } catch (err) {
        setListError(err.message || 'Failed to load medicines')
      } finally {
        setIsLoadingList(false)
      }
    }
    fetchMedicines()
  }, [])

  // Filter medicines based on search term
  const filteredMedicines = medicines.filter(medicine =>
    (medicine.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getTotalQuantity = (medicine) => {
    if (Array.isArray(medicine.stock)) return medicine.stock.reduce((sum, s) => sum + Number(s.quantity || 0), 0)
    return Number(medicine.stock?.quantity || medicine.stock || 0)
  }

  const getDisplayPrice = (medicine) => {
    // If multiple batches, show min-max or first price; here we show average price
    if (Array.isArray(medicine.stock) && medicine.stock.length > 0) {
      const prices = medicine.stock.map(s => Number(s.price || 0))
      const avg = prices.reduce((a,b)=>a+b,0) / prices.length
      return Number.isFinite(avg) ? avg : 0
    }
    return Number(medicine.stock?.price || medicine.price || 0)
  }

  const toggleExpand = (id) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const isExpiringSoon = (dateStr) => {
    if (!dateStr) return false
    const now = new Date()
    const expiry = new Date(dateStr)
    const diffMs = expiry.getTime() - now.getTime()
    const sixtyDaysMs = 60 * 24 * 60 * 60 * 1000
    return diffMs <= sixtyDaysMs
  }

  // Handle adding new medicine
  const handleAddMedicine = async (e) => {
    e.preventDefault()
    setSubmitError('')
    
    if (!(newMedicine.name && newMedicine.stock && newMedicine.price && newMedicine.expiryDate && newMedicine.batchNo)) {
      setSubmitError('Please fill all fields including Batch Number.')
      return
    }
    
    try {
      setIsSubmitting(true)
      
      // Generate unique IDs
      const medicineId = crypto.randomUUID()
      const stockId = crypto.randomUUID()
      
      const payload = {
        id: medicineId,
        name: newMedicine.name,
        stock: {
          id: stockId,
          batchNo: newMedicine.batchNo,
          quantity: parseInt(newMedicine.stock),
          expiry: newMedicine.expiryDate,
          price: parseFloat(newMedicine.price)
        }
      }
      
      const response = await apiService.request('/medicines', {
        method: 'POST',
        body: JSON.stringify(payload)
      })
      
      // Update local state with a safe fallback shape
      const created = (response && response.id && response.stock) ? response : payload
      const createdStock = created.stock || payload.stock
      setMedicines([
        ...medicines,
        {
          id: created.id,
          name: created.name,
          stock: Number(createdStock?.quantity ?? 0),
          price: Number(createdStock?.price ?? 0),
          expiryDate: createdStock?.expiry ?? ''
        }
      ])
      
      setNewMedicine({ name: '', stock: '', price: '', expiryDate: '', batchNo: '' })
      setShowAddModal(false)
    } catch (err) {
      setSubmitError(err.message || 'Failed to add medicine. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Open modify modal with selected medicine
  const openModifyModal = (medicine) => {
    setSelectedMedicine(medicine)
    setShowModifyModal(true)
    // Initialize deltas for each stock to 0
    const deltas = {}
    if (Array.isArray(medicine.stock)) {
      medicine.stock.forEach(s => { deltas[s.id] = 0 })
    }
    setModifyDeltas(deltas)
    setModifyError('')
  }

  const closeModifyModal = () => {
    setShowModifyModal(false)
    setSelectedMedicine(null)
    setModifyDeltas({})
    setModifyError('')
    setIsSavingModify(false)
  }

  const openAddStockModal = (medicine) => {
    setSelectedMedicine(medicine)
    setNewStock({ batchNo: '', quantity: '', expiry: '', price: '' })
    setAddStockError('')
    setIsAddingStock(false)
    setShowAddStockModal(true)
  }

  const closeAddStockModal = () => {
    setShowAddStockModal(false)
    setSelectedMedicine(null)
    setNewStock({ batchNo: '', quantity: '', expiry: '', price: '' })
    setAddStockError('')
    setIsAddingStock(false)
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="mb-2 text-2xl font-bold text-gray-800">Medicine Stock Management</h2>
        <p className="text-gray-600">Manage your medicine inventory and stock levels.</p>
      </div>

      {/* Search Bar and Action Buttons */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search medicines..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <svg
            className="absolute left-3 top-2.5 h-5 w-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        
        <div className="flex gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add New Medicine
          </button>
        </div>
      </div>

      {/* Medicines Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Medicine Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Current Stock
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expiry Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoadingList && (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-center text-sm text-gray-500">Loading medicines...</td>
                </tr>
              )}
              {!isLoadingList && listError && (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-center text-sm text-red-600">{listError}</td>
                </tr>
              )}
              {!isLoadingList && !listError && filteredMedicines.map((medicine) => {
                const totalQty = getTotalQuantity(medicine)
                const firstExpiry = Array.isArray(medicine.stock) && medicine.stock[0]?.expiry ? new Date(medicine.stock[0].expiry).toISOString().slice(0,10) : (medicine.expiryDate || '')
                const expanded = !!expandedRows[medicine.id]
                const mainExpiryRed = isExpiringSoon(firstExpiry)
                return (
                  <>
                    <tr key={medicine.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <button
                          onClick={() => toggleExpand(medicine.id)}
                          className="inline-flex items-center justify-center h-6 w-6 rounded border hover:bg-gray-50"
                          aria-label={expanded ? 'Collapse' : 'Expand'}
                        >
                          <svg className={`h-4 w-4 transition-transform ${expanded ? 'rotate-90' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M6 6a1 1 0 011.707-.707l4 4a1 1 0 010 1.414l-4 4A1 1 0 016 13.586L9.586 10 6.707 7.121A1 1 0 016 6z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {medicine.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          totalQty < 20 ? 'bg-red-100 text-red-800' : 
                          totalQty < 50 ? 'bg-yellow-100 text-yellow-800' : 
                          'bg-green-100 text-green-800'
                        }`}>
                          {totalQty} units
                        </span>
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${mainExpiryRed ? 'text-red-600 font-semibold' : 'text-gray-900'}`}>
                        {firstExpiry || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => openAddStockModal(medicine)}
                          className="p-2 text-white bg-green-500 hover:bg-green-600 rounded-md mr-4"
                        >
                          
                          Add
                        </button>
                        <button
                          onClick={() => openModifyModal(medicine)}
                          className="p-2 text-white bg-blue-500 hover:bg-blue-600 rounded-md"
                        >
                          Modify
                        </button>
                      </td>
                    </tr>
                    {expanded && Array.isArray(medicine.stock) && medicine.stock.length > 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 pb-6">
                          <div className="bg-gray-50 border rounded-md">
                            <div className="px-4 py-2 border-b text-xs font-semibold text-gray-600 uppercase">Batches</div>
                            <div className="divide-y">
                              {medicine.stock.map((s) => (
                                <div key={s.id} className="grid grid-cols-1 sm:grid-cols-4 gap-3 px-4 py-3 text-sm">
                                  <div><span className="text-gray-500">Batch:</span> <span className="font-medium">{s.batchNo}</span></div>
                                  <div><span className="text-gray-500">Qty:</span> <span className="font-medium">{Number(s.quantity || 0)}</span></div>
                                  <div><span className="text-gray-500">Expiry:</span> <span className={`font-medium ${isExpiringSoon(s.expiry) ? 'text-red-600' : ''}`}>{s.expiry ? new Date(s.expiry).toISOString().slice(0,10) : ''}</span></div>
                                  <div><span className="text-gray-500">Price:</span> <span className="font-medium">₹{Number(s.price || 0).toFixed(2)}</span></div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                )
              })}
            </tbody>
          </table>
        </div>
        
        {filteredMedicines.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            {searchTerm ? 'No medicines found matching your search.' : 'No medicines available.'}
          </div>
        )}
      </div>

      {/* Add Medicine Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Add New Medicine</h3>
            <form onSubmit={handleAddMedicine}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Medicine Name
                </label>
                <input
                  type="text"
                  value={newMedicine.name}
                  onChange={(e) => setNewMedicine({...newMedicine, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Batch Number
                </label>
                <input
                  type="text"
                  value={newMedicine.batchNo}
                  onChange={(e) => setNewMedicine({...newMedicine, batchNo: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., BATCH-PA-2410"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Initial Stock
                </label>
                <input
                  type="number"
                  value={newMedicine.stock}
                  onChange={(e) => setNewMedicine({...newMedicine, stock: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="1"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Price (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={newMedicine.price}
                  onChange={(e) => setNewMedicine({...newMedicine, price: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  required
                />
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expiry Date
                </label>
                <input
                  type="date"
                  value={newMedicine.expiryDate}
                  onChange={(e) => setNewMedicine({...newMedicine, expiryDate: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              {submitError && (
                <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
                  {submitError}
                </div>
              )}
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Adding...' : 'Add Medicine'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modify Stock Modal */}
      {showModifyModal && selectedMedicine && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Modify Stock - {selectedMedicine.name}</h3>
              <button
                onClick={closeModifyModal}
                className="text-gray-500 hover:text-gray-700"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="bg-gray-50 border rounded-md">
              <div className="px-4 py-2 border-b text-xs font-semibold text-gray-600 uppercase">Batches (earliest expiry first)</div>
              <div className="divide-y">
                {Array.isArray(selectedMedicine.stock) && selectedMedicine.stock.length > 0 ? (
                  [...selectedMedicine.stock]
                    .sort((a,b) => new Date(a.expiry) - new Date(b.expiry))
                    .map((s) => (
                      <div key={s.id} className="grid grid-cols-1 sm:grid-cols-6 gap-3 px-4 py-3 text-sm items-center">
                        <div className="truncate"><span className="text-gray-500">Batch:</span> <span className="font-medium">{s.batchNo}</span></div>
                        <div><span className="text-gray-500">Qty:</span> <span className="font-medium">{Number(s.quantity || 0)}</span></div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const current = Number(s.quantity || 0)
                              const delta = Number(modifyDeltas[s.id] || 0)
                              if (current + delta <= 0) return
                              setModifyDeltas(prev => ({ ...prev, [s.id]: delta - 1 }))
                            }}
                            className="h-7 w-7 flex items-center justify-center rounded border bg-white hover:bg-gray-50"
                            aria-label="Decrement"
                          >
                            -
                          </button>
                          <span className="min-w-[3ch] text-center font-medium">{Number(modifyDeltas[s.id] || 0) >= 0 ? `+${Number(modifyDeltas[s.id] || 0)}` : Number(modifyDeltas[s.id] || 0)}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const delta = Number(modifyDeltas[s.id] || 0)
                              setModifyDeltas(prev => ({ ...prev, [s.id]: delta + 1 }))
                            }}
                            className="h-7 w-7 flex items-center justify-center rounded border bg-white hover:bg-gray-50"
                            aria-label="Increment"
                          >
                            +
                          </button>
                        </div>
                        <div>
                          <span className="text-gray-500">Adjusted:</span>{' '}
                          <span className="font-semibold">{Number(s.quantity || 0) + Number(modifyDeltas[s.id] || 0)}</span>
                        </div>
                        <div><span className="text-gray-500">Expiry:</span> <span className={`font-medium ${isExpiringSoon(s.expiry) ? 'text-red-600' : ''}`}>{s.expiry ? new Date(s.expiry).toISOString().slice(0,10) : ''}</span></div>
                        <div className="sm:col-span-2"><span className="text-gray-500">Price:</span> <span className="font-medium">₹{Number(s.price || 0).toFixed(2)}</span></div>
                      </div>
                    ))
                ) : (
                  <div className="px-4 py-3 text-sm text-gray-500">No batches available.</div>
                )}
              </div>
            </div>
            {modifyError && (
              <div className="mt-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{modifyError}</div>
            )}
            <div className="mt-4 flex justify-end gap-3">
              <button
                onClick={closeModifyModal}
                className="bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
              >
                Close
              </button>
              <button
                onClick={async () => {
                  try {
                    setModifyError('')
                    setIsSavingModify(true)
                    const updates = Object.entries(modifyDeltas)
                      .filter(([, delta]) => Number(delta) !== 0)
                      .map(([stockId, delta]) => ({ stockId, quantity: Number(delta) }))
                    if (updates.length === 0) {
                      setIsSavingModify(false)
                      closeModifyModal()
                      return
                    }
                    await apiService.request(`/medicines/${selectedMedicine.id}/edit`, {
                      method: 'POST',
                      body: JSON.stringify({ updates })
                    })
                    // Update local state quantities
                    setMedicines(prev => prev.map(m => {
                      if (m.id !== selectedMedicine.id) return m
                      if (!Array.isArray(m.stock)) return m
                      const newStock = m.stock.map(s => {
                        const delta = Number(modifyDeltas[s.id] || 0)
                        return { ...s, quantity: Number(s.quantity || 0) + delta }
                      })
                      return { ...m, stock: newStock }
                    }))
                    closeModifyModal()
                  } catch (err) {
                    setModifyError(err.message || 'Failed to save changes')
                  } finally {
                    setIsSavingModify(false)
                  }
                }}
                disabled={isSavingModify}
                className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSavingModify ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Stock Modal */}
      {showAddStockModal && selectedMedicine && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Add Stock - {selectedMedicine.name}</h3>
              <button
                onClick={closeAddStockModal}
                className="text-gray-500 hover:text-gray-700"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                setAddStockError('')
                try {
                  setIsAddingStock(true)
                  const payload = {
                    id: selectedMedicine.id,
                    name: selectedMedicine.name,
                    stock: {
                      id: crypto.randomUUID(),
                      batchNo: newStock.batchNo,
                      quantity: Number(newStock.quantity || 0),
                      expiry: newStock.expiry,
                      price: Number(newStock.price || 0)
                    }
                  }
                  await apiService.request('/medicines', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                  })
                  // Update local state: append this stock to the medicine
                  setMedicines(prev => prev.map(m => {
                    if (m.id !== selectedMedicine.id) return m
                    const currentStock = Array.isArray(m.stock) ? m.stock : []
                    return { ...m, stock: [...currentStock, payload.stock] }
                  }))
                  closeAddStockModal()
                } catch (err) {
                  setAddStockError(err.message || 'Failed to add stock')
                } finally {
                  setIsAddingStock(false)
                }
              }}
            >
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Batch Number</label>
                <input
                  type="text"
                  value={newStock.batchNo}
                  onChange={(e) => setNewStock({ ...newStock, batchNo: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={newStock.quantity}
                  onChange={(e) => setNewStock({ ...newStock, quantity: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Expiry Date</label>
                <input
                  type="date"
                  value={newStock.expiry}
                  onChange={(e) => setNewStock({ ...newStock, expiry: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newStock.price}
                  onChange={(e) => setNewStock({ ...newStock, price: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              {addStockError && (
                <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{addStockError}</div>
              )}
              <div className="flex justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={closeAddStockModal}
                  className="bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingStock}
                  className="bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isAddingStock ? 'Saving...' : 'Save Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Sales

