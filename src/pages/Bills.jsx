import { useState, useEffect } from 'react'
import ThermalBill from '../components/ThermalBill'
import apiService from '../services/api'

function Bills() {
  // Medicine data from backend
  const [medicines, setMedicines] = useState([])
  const [isLoadingMedicines, setIsLoadingMedicines] = useState(false)
  const [medicinesError, setMedicinesError] = useState('')

  // Customer details
  const [customerDetails, setCustomerDetails] = useState({
    name: '',
    address: '',
    phone: ''
  })

  // Bill items and settings
  const [billItems, setBillItems] = useState([])
  const [discountPercent, setDiscountPercent] = useState(0)
  const [medicineSearch, setMedicineSearch] = useState('')
  const [showMedicineModal, setShowMedicineModal] = useState(false)
  const [selectedMedicines, setSelectedMedicines] = useState([])
  const [medicineQuantities, setMedicineQuantities] = useState({})
  const [medicineDiscounts, setMedicineDiscounts] = useState({})
  const [showThermalBill, setShowThermalBill] = useState(false)
  const [billData, setBillData] = useState(null)
  const [isCreatingBill, setIsCreatingBill] = useState(false)
  const [billError, setBillError] = useState('')

  // Fetch medicines from backend
  useEffect(() => {
    let mounted = true
    const fetchMedicines = async () => {
      try {
        setIsLoadingMedicines(true)
        setMedicinesError('')
        const data = await apiService.request('/medicines', {
          method: 'GET'
        })

        // Some apiService implementations return { data } or raw array — handle both.
        const payload = Array.isArray(data) ? data : (data && Array.isArray(data.data) ? data.data : [])
        if (mounted) setMedicines(payload)
      } catch (err) {
        setMedicinesError((err && err.message) ? err.message : 'Failed to load medicines')
      } finally {
        if (mounted) setIsLoadingMedicines(false)
      }
    }
    fetchMedicines()
    return () => { mounted = false }
  }, [])

  // Filter medicines based on search
  const filteredMedicines = medicines.filter(medicine =>
    (medicine?.name || '').toLowerCase().includes(medicineSearch.toLowerCase())
  )

  // Safe helpers
  const safeNumber = (v, fallback = 0) => {
    const n = Number(v)
    return Number.isFinite(n) ? n : fallback
  }
  const safeToFixed = (v, decimals = 2) => (safeNumber(v, 0)).toFixed(decimals)

  // Calculate bill totals with per-item discounts
  const calculateBillTotals = () => {
    let subtotal = 0
    let totalDiscountAmount = 0

    billItems.forEach(item => {
      const itemSubtotal = safeNumber(item.price) * safeNumber(item.quantity)
      subtotal += itemSubtotal

      const itemDiscountPercent = safeNumber(item.discountPercent, discountPercent)
      const itemDiscountAmount = (itemSubtotal * itemDiscountPercent) / 100
      totalDiscountAmount += itemDiscountAmount
    })

    return {
      subtotal,
      discountAmount: totalDiscountAmount,
      total: subtotal - totalDiscountAmount
    }
  }

  const { subtotal, discountAmount, total } = calculateBillTotals()

  // Helper to compute total stock for a medicine object
  const computeTotalStock = (medicine) => {
    if (!medicine) return 0
    if (Array.isArray(medicine.stock)) {
      return medicine.stock.reduce((s, b) => s + safeNumber(b.quantity), 0)
    }
    return safeNumber(medicine.stock, 0)
  }

  // Toggle medicine selection (use medicine object so we can compute stock)
  const toggleMedicineSelection = (medicine) => {
    const totalStock = computeTotalStock(medicine)

    // don't allow selecting if no stock
    if (totalStock <= 0) return

    const isSelected = selectedMedicines.some(m => m.id === medicine.id)
    if (isSelected) {
      setSelectedMedicines(selectedMedicines.filter(m => m.id !== medicine.id))
      const newQuantities = { ...medicineQuantities }
      delete newQuantities[medicine.id]
      setMedicineQuantities(newQuantities)
    } else {
      setSelectedMedicines([...selectedMedicines, medicine])
      // initialize quantity to 1 (clamped to totalStock)
      setMedicineQuantities({
        ...medicineQuantities,
        [medicine.id]: Math.min(1, Math.max(1, Math.floor(totalStock))) // effectively 1 but safe
      })
    }
  }

  // Update quantity for selected medicine (ensure between 1 and maxQty if provided)
  const updateSelectedQuantity = (medicineId, rawQuantity, maxQty = Infinity) => {
    const q = Math.floor(Number(rawQuantity) || 0)
    let newQty = q <= 0 ? 1 : q

    // clamp by maxQty
    const maxAllowed = Number.isFinite(Number(maxQty)) ? Math.max(1, Math.floor(Number(maxQty))) : Infinity
    if (newQty > maxAllowed) newQty = maxAllowed

    setMedicineQuantities(prev => ({ ...prev, [medicineId]: newQty }))
  }

  // Update discount for selected medicine
  const updateSelectedDiscount = (medicineId, discountPercent) => {
    const discount = Math.max(0, Math.min(100, Number(discountPercent) || 0))
    setMedicineDiscounts(prev => ({ ...prev, [medicineId]: discount }))
  }

  // Update discount for bill item
  const updateItemDiscount = (id, discountPercent) => {
    const discount = Math.max(0, Math.min(100, Number(discountPercent) || 0))
    setBillItems(billItems.map(item =>
      item.id === id ? { ...item, discountPercent: discount } : item
    ))
  }

  // Add selected medicines to bill (respect stock and existing quantities)
  const addSelectedMedicinesToBill = () => {
    if (!selectedMedicines.length) return

    const newBillItems = [...billItems]

    selectedMedicines.forEach(medicine => {
      // compute available total stock
      const totalStock = computeTotalStock(medicine)

      const requestedQuantity = medicineQuantities[medicine.id] || 1
      // clamp requested to available
      const qtyToAdd = Math.min(Math.max(1, Math.floor(requestedQuantity)), Math.max(0, Math.floor(totalStock)))

      const existingItem = newBillItems.find(item => item.id === medicine.id)

      if (existingItem) {
        // ensure combined quantity doesn't exceed stock
        const combined = safeNumber(existingItem.quantity) + qtyToAdd
        existingItem.quantity = Math.min(combined, Math.max(0, Math.floor(totalStock)))
      } else {
        // compute average price from stock batches or fallback price
        let avgPrice = 0
        if (Array.isArray(medicine.stock) && medicine.stock.length > 0) {
          const totalQtyInStock = medicine.stock.reduce((s, b) => s + safeNumber(b.quantity), 0)
          if (totalQtyInStock > 0) {
            const totalValue = medicine.stock.reduce((s, b) => s + (safeNumber(b.price) * safeNumber(b.quantity)), 0)
            avgPrice = totalValue / totalQtyInStock
          } else {
            avgPrice = medicine.stock.reduce((s, b) => s + safeNumber(b.price), 0) / medicine.stock.length
          }
        } else {
          avgPrice = safeNumber(medicine.price, 0)
        }

        newBillItems.push({
          id: medicine.id,
          name: medicine.name || 'Unknown',
          price: Number(avgPrice) || 0,
          quantity: qtyToAdd,
          discountPercent: medicineDiscounts[medicine.id] || 0
        })
      }
    })

    setBillItems(newBillItems)
    setSelectedMedicines([])
    setMedicineQuantities({})
    setMedicineDiscounts({})
    setShowMedicineModal(false)
    setMedicineSearch('')
  }

  // Add single medicine to bill (for backward compatibility) - capped by stock
  const addMedicineToBill = (medicine) => {
    const totalStock = computeTotalStock(medicine)
    if (totalStock <= 0) return

    const existingItem = billItems.find(item => item.id === medicine.id)

    if (existingItem) {
      const newQty = Math.min(safeNumber(existingItem.quantity) + 1, Math.floor(totalStock))
      setBillItems(billItems.map(item =>
        item.id === medicine.id
          ? { ...item, quantity: newQty }
          : item
      ))
    } else {
      // compute avg price as above
      let avgPrice = 0
      if (Array.isArray(medicine.stock) && medicine.stock.length > 0) {
        const totalQtyInStock = medicine.stock.reduce((s, b) => s + safeNumber(b.quantity), 0)
        if (totalQtyInStock > 0) {
          const totalValue = medicine.stock.reduce((s, b) => s + (safeNumber(b.price) * safeNumber(b.quantity)), 0)
          avgPrice = totalValue / totalQtyInStock
        } else {
          avgPrice = medicine.stock.reduce((s, b) => s + safeNumber(b.price), 0) / medicine.stock.length
        }
      } else {
        avgPrice = safeNumber(medicine.price, 0)
      }

      setBillItems([...billItems, {
        id: medicine.id,
        name: medicine.name || 'Unknown',
        price: Number(avgPrice) || 0,
        quantity: 1,
        discountPercent: 0
      }])
    }
  }

  // Update quantity of bill item (clamped to stock)
  const updateQuantity = (id, newQuantityRaw) => {
    let newQuantity = Math.floor(Number(newQuantityRaw) || 0)
    if (newQuantity <= 0) {
      removeFromBill(id)
      return
    }

    // find medicine to know stock
    const medicine = medicines.find(m => m.id === id)
    const maxQty = medicine ? computeTotalStock(medicine) : Infinity

    if (Number.isFinite(maxQty)) {
      newQuantity = Math.min(newQuantity, Math.max(1, Math.floor(maxQty)))
    }

    setBillItems(billItems.map(item =>
      item.id === id ? { ...item, quantity: newQuantity } : item
    ))
  }

  // Remove item from bill
  const removeFromBill = (id) => {
    setBillItems(prev => prev.filter(item => item.id !== id))
  }

  // Generate bill number (fallback local)
  const generateBillNumber = () => `BILL-${Date.now()}`

  // Create bill and show thermal bill
  const createBillAndShowModal = async () => {
    if (billItems.length === 0 || !customerDetails.name || !customerDetails.phone) {
      alert('Please add items to bill and fill customer details before printing.')
      return
    }

    try {
      setIsCreatingBill(true)
      setBillError('')

      // Prepare bill data for API
      const billPayload = {
        customer: {
          name: customerDetails.name,
          phone: customerDetails.phone,
          address: customerDetails.address || ''
        },
        discountPercent: Number(discountPercent) || 0,
        items: billItems.map(item => {
          const itemData = {
            medicineId: item.id,
            quantity: Number(item.quantity) || 1
          }
          // Only include discountPercent if it's set for this item
          if (item.discountPercent > 0) {
            itemData.discountPercent = Number(item.discountPercent)
          }
          return itemData
        })
      }

      // Ensure Content-Type header is present if apiService.request expects raw body
      const response = await apiService.request('/bills', {
        method: 'POST',
        body: JSON.stringify(billPayload)
      })

      // handle different response shapes
      const payload = response && response.bill ? response : (response && response.data ? response.data : response)
      console.log(payload)
      console.log(response)

      setBillData(payload)
      setShowThermalBill(true)

      // Optionally clear local bill items after successful create:
      // setBillItems([])
    } catch (err) {
      // try to surface message from common error shapes
      const msg = (err && (err.message || (err.response && err.response.data && err.response.data.error))) || 'Failed to create bill'
      if (msg==="HTTP error! status: 409"){
        setBillError("Quantity Unavailable")
      }else{
        setBillError(msg)
      }
    } finally {
      setIsCreatingBill(false)
    }
  }

  // Clear bill
  const clearBill = () => {
    setBillItems([])
    setCustomerDetails({ name: '', address: '', phone: '' })
    setDiscountPercent(0)
    setMedicineDiscounts({})
    setBillError('')
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="mb-2 text-2xl font-bold text-gray-800">Generate Bill</h2>
        <p className="text-gray-600">Create and print customer bills with medicine details.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer Details & Bill Settings */}
        <div className="lg:col-span-1 space-y-6">
          {/* Customer Details */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Customer Details</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={customerDetails.name}
                  onChange={(e) => setCustomerDetails({...customerDetails, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter customer name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={customerDetails.phone}
                  onChange={(e) => setCustomerDetails({...customerDetails, phone: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter phone number"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address (Optional)
                </label>
                <textarea
                  value={customerDetails.address}
                  onChange={(e) => setCustomerDetails({...customerDetails, address: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter customer address"
                  rows="3"
                />
              </div>
            </div>
          </div>

          {/* Bill Settings */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Bill Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Discount Percentage
                </label>
                <input
                  type="number"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  max="100"
                  step="0.1"
                />
              </div>
              <div className="pt-4 border-t">
                <button
                  onClick={() => setShowMedicineModal(true)}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Add Medicine
                </button>
              </div>
            </div>
          </div>

          {/* Bill Summary */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Bill Summary</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium">₹{safeToFixed(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Discount:</span>
                <span className="font-medium text-red-600">-₹{safeToFixed(discountAmount)}</span>
              </div>
              {discountPercent > 0 && (
                <div className="text-xs text-gray-500">
                  Global discount: {discountPercent}% (applies to items without specific discount)
                </div>
              )}
              <div className="border-t pt-2">
                <div className="flex justify-between">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="text-lg font-bold text-green-600">₹{safeToFixed(total)}</span>
                </div>
              </div>
            </div>
            <div className="mt-6 space-y-2">
              {billError && (
                <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
                  {billError}
                </div>
              )}
              <button
                onClick={createBillAndShowModal}
                disabled={billItems.length === 0 || !customerDetails.name || !customerDetails.phone || isCreatingBill}
                className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isCreatingBill ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Creating Bill...
                  </>
                ) : (
                  'Print Bill'
                )}
              </button>
              <button
                onClick={clearBill}
                className="w-full px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Clear Bill
              </button>
            </div>
          </div>
        </div>

        {/* Bill Items */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Bill Items</h3>
            </div>
            <div className="p-6">
              {billItems.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p>No items added to bill yet.</p>
                  <p className="text-sm">Click "Add Medicine" to start adding items.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Discount %</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {billItems.map((item) => {
                        const medicine = medicines.find(m => m.id === item.id)
                        const maxQty = medicine ? computeTotalStock(medicine) : Infinity
                        const itemSubtotal = safeNumber(item.price) * safeNumber(item.quantity)
                        const itemDiscountPercent = safeNumber(item.discountPercent, discountPercent)
                        const itemDiscountAmount = (itemSubtotal * itemDiscountPercent) / 100
                        const itemTotal = itemSubtotal - itemDiscountAmount
                        return (
                          <tr key={item.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{safeToFixed(item.price)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                  className="w-6 h-6 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-sm"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  value={item.quantity}
                                  onChange={(e) => updateQuantity(item.id, e.target.value)}
                                  className="w-16 text-center border border-gray-300 rounded px-1 py-1 text-sm"
                                  min="1"
                                  max={Number.isFinite(maxQty) ? maxQty : undefined}
                                />
                                <button
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                  className="w-6 h-6 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-sm"
                                >
                                  +
                                </button>
                              </div>
                              {Number.isFinite(maxQty) && (
                                <div className="text-xs text-gray-500">Max: {maxQty}</div>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              <input
                                type="number"
                                value={item.discountPercent || 0}
                                onChange={(e) => updateItemDiscount(item.id, e.target.value)}
                                className="w-16 text-center border border-gray-300 rounded px-1 py-1 text-sm"
                                min="0"
                                max="100"
                                step="0.1"
                                placeholder="0"
                              />
                              {!item.discountPercent && (
                                <div className="text-xs text-gray-500">Uses global: {discountPercent}%</div>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              <div>₹{safeToFixed(itemTotal)}</div>
                              {itemDiscountAmount > 0 && (
                                <div className="text-xs text-red-600">-₹{safeToFixed(itemDiscountAmount)} ({itemDiscountPercent}%)</div>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <button onClick={() => removeFromBill(item.id)} className="text-red-600 hover:text-red-900">Remove</button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Medicine Selection Modal */}
      {showMedicineModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Select Medicines</h3>
              <button
                onClick={() => {
                  setShowMedicineModal(false)
                  setSelectedMedicines([])
                  setMedicineQuantities({})
                  setMedicineDiscounts({})
                  setMedicineSearch('')
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-4">
              <input
                type="text"
                placeholder="Search medicines..."
                value={medicineSearch}
                onChange={(e) => setMedicineSearch(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="max-h-96 overflow-y-auto mb-4">
              {isLoadingMedicines ? (
                <div className="text-center py-8 text-gray-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  Loading medicines...
                </div>
              ) : medicinesError ? (
                <div className="text-center py-8 text-red-600">{medicinesError}</div>
              ) : filteredMedicines.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No medicines found matching your search.</div>
              ) : (
                <div className="space-y-2">
                  {filteredMedicines.map((medicine) => {
                    const isSelected = selectedMedicines.some(m => m.id === medicine.id)
                    const totalStock = computeTotalStock(medicine)
                    const quantity = medicineQuantities[medicine.id] || 1
                    const discount = medicineDiscounts[medicine.id] || 0

                    // only show if stock > 0 (you had this behavior)
                    return (
                      totalStock > 0 && (
                        <div
                          key={medicine.id}
                          className={`flex items-center justify-between p-3 border rounded-lg transition-colors ${
                            isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleMedicineSelection(medicine)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <div>
                              <h4 className="font-medium text-gray-900">{medicine.name}</h4>
                              <p className="text-sm text-gray-500">Stock: {totalStock} units</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            {isSelected && (
                              <>
                                <div className="flex items-center gap-2">
                                  <label className="text-sm text-gray-600">Qty:</label>
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => updateSelectedQuantity(medicine.id, quantity - 1, totalStock)}
                                      className="w-6 h-6 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-sm"
                                    >
                                      -
                                    </button>
                                    <input
                                      type="number"
                                      value={quantity}
                                      onChange={(e) => updateSelectedQuantity(medicine.id, e.target.value || 1, totalStock)}
                                      className="w-12 text-center border border-gray-300 rounded px-1 py-1 text-sm"
                                      min="1"
                                      max={totalStock || undefined}
                                    />
                                    <button
                                      onClick={() => updateSelectedQuantity(medicine.id, quantity + 1, totalStock)}
                                      className="w-6 h-6 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-sm"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <label className="text-sm text-gray-600">Discount %:</label>
                                  <input
                                    type="number"
                                    value={discount}
                                    onChange={(e) => updateSelectedDiscount(medicine.id, e.target.value)}
                                    className="w-16 text-center border border-gray-300 rounded px-1 py-1 text-sm"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                    placeholder="0"
                                  />
                                </div>
                              </>
                            )}

                            <div className="text-right">
                              <p className="text-xs text-gray-500">Exp: {medicine.expiryDate || 'N/A'}</p>
                            </div>
                          </div>
                        </div>
                      )
                    )
                  })}
                </div>
              )}
            </div>

            {/* Selected Items Summary */}
            {selectedMedicines.length > 0 && (
              <div className="border-t pt-4 mb-4">
                <h4 className="font-medium text-gray-900 mb-2">Selected Items ({selectedMedicines.length})</h4>
                <div className="space-y-1">
                  {selectedMedicines.map((medicine) => (
                    <div key={medicine.id} className="flex justify-between text-sm">
                      <span>{medicine.name}</span>
                      <div className="flex gap-2">
                        <span>Qty: {medicineQuantities[medicine.id] || 1}</span>
                        {medicineDiscounts[medicine.id] > 0 && (
                          <span className="text-green-600">Disc: {medicineDiscounts[medicine.id]}%</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={addSelectedMedicinesToBill}
                disabled={selectedMedicines.length === 0}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Add Selected ({selectedMedicines.length})
              </button>
              <button
                onClick={() => {
                  setShowMedicineModal(false)
                  setSelectedMedicines([])
                  setMedicineQuantities({})
                  setMedicineDiscounts({})
                  setMedicineSearch('')
                }}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Styles */}
      <style jsx>{`
        @media print {
          .no-print {
            display: none !important;
          }

          body {
            font-family: Arial, sans-serif;
          }

          .print-bill {
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
          }

          .bill-header {
            text-align: center;
            border-bottom: 2px solid #000;
            padding-bottom: 20px;
            margin-bottom: 20px;
          }

          .bill-details {
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
          }

          .bill-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
          }

          .bill-table th,
          .bill-table td {
            border: 1px solid #000;
            padding: 8px;
            text-align: left;
          }

          .bill-table th {
            background-color: #f3f4f6;
            font-weight: bold;
          }

          .bill-total {
            text-align: right;
            margin-top: 20px;
          }
        }
      `}</style>

      {/* Print Bill Content (hidden by default) */}
      <div className="print-bill no-print" style={{ display: 'none' }}>
        <div className="bill-header">
          <h1 className="text-2xl font-bold">PHARMACY BILL</h1>
          <p className="text-sm">Bill No: {generateBillNumber()}</p>
          <p className="text-sm">Date: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="bill-details">
          <div>
            <h3 className="font-semibold">Customer Details:</h3>
            <p><strong>Name:</strong> {customerDetails.name}</p>
            <p><strong>Phone:</strong> {customerDetails.phone}</p>
            {customerDetails.address && <p><strong>Address:</strong> {customerDetails.address}</p>}
          </div>
        </div>

        <table className="bill-table">
          <thead>
            <tr>
              <th>Medicine</th>
              <th>Price</th>
              <th>Quantity</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {billItems.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>₹{safeToFixed(item.price)}</td>
                <td>{item.quantity}</td>
                <td>₹{safeToFixed(safeNumber(item.price) * safeNumber(item.quantity))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="bill-total">
          <p><strong>Subtotal: ₹{safeToFixed(subtotal)}</strong></p>
          <p><strong>Discount ({discountPercent}%): -₹{safeToFixed(discountAmount)}</strong></p>
          <p className="text-xl"><strong>Total: ₹{safeToFixed(total)}</strong></p>
        </div>

        <div className="mt-8 text-center">
          <p>Thank you for your purchase!</p>
        </div>
      </div>

      {/* Thermal Bill Modal */}
      {showThermalBill && billData && (
        <ThermalBill
          billData={{
            billNumber: billData.bill?._id || generateBillNumber(),
            date: billData.bill?.createdAt ? new Date(billData.bill.createdAt).toLocaleDateString() : new Date().toLocaleDateString(),
            time: billData.bill?.createdAt ? new Date(billData.bill.createdAt).toLocaleTimeString() : new Date().toLocaleTimeString()
          }}
          customerDetails={{
            name: billData.bill?.customerName || customerDetails.name,
            phone: billData.bill?.phone || customerDetails.phone,
            address: billData.bill?.address || customerDetails.address
          }}
          billItems={(billData.bill?.items || billItems).map(item => ({
            id: item.medicineId || item.id,
            name: item.medicineName || item.name,
            // compute price per unit robustly
            price: safeNumber((item.lineTotal ?? item.price * item.requestedQuantity) / (item.requestedQuantity || item.quantity || 1)),
            quantity: item.requestedQuantity ?? item.quantity ?? 1
          }))}
          discountPercent={billData.bill?.discountPercent ?? discountPercent}
          subtotal={billData.summary?.totalBeforeDiscount ?? subtotal}
          discountAmount={billData.summary?.discountAmount ?? discountAmount}
          total={billData.summary?.totalAfterDiscount ?? total}
          onClose={() => {
            setShowThermalBill(false)
            setBillData(null)
          }}
        />
      )}
    </div>
  )
}

export default Bills
