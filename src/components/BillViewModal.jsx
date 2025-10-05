// // src/components/BillViewModal.jsx
// import { useEffect, useRef } from 'react'
// import ThermalBill from '../ThermalBill' // adjust path if your ThermalBill is located elsewhere

// export default function BillViewModal({ bill, onClose }) {
//   const printStyleRef = useRef(null)
//   const containerRef = useRef(null)

//   useEffect(() => {
//     function onKey(e) {
//       if (e.key === 'Escape') onClose()
//     }
//     document.addEventListener('keydown', onKey)
//     return () => document.removeEventListener('keydown', onKey)
//   }, [onClose])

//   if (!bill) return null

//   const ensurePrintStyle = () => {
//     if (printStyleRef.current) return
//     const style = document.createElement('style')
//     style.setAttribute('data-thermal-print', '1')
//     style.innerHTML = `
//       @media print {
//         html, body { height: auto !important; margin: 0 !important; padding: 0 !important; }
//         body * { visibility: hidden !important; }
//         .thermal-print, .thermal-print * { visibility: visible !important; }
//         .thermal-print { position: absolute !important; left: 0; top: 0; width: 100% !important; }
//       }
//     `
//     document.head.appendChild(style)
//     printStyleRef.current = style
//   }

//   const removePrintStyle = () => {
//     if (printStyleRef.current) {
//       try { printStyleRef.current.remove() } catch (e) {}
//       printStyleRef.current = null
//     }
//   }

//   const handlePrint = () => {
//     ensurePrintStyle()
//     // small delay to ensure style applied
//     setTimeout(() => {
//       try {
//         window.print()
//       } finally {
//         // cleanup a bit later
//         setTimeout(removePrintStyle, 500)
//       }
//     }, 40)
//   }

//   return (
//     <div className="fixed inset-0 z-60 flex items-center justify-center">
//       {/* backdrop */}
//       <div
//         className="absolute inset-0 bg-black/50"
//         onClick={onClose}
//         aria-hidden="true"
//       />

//       {/* modal */}
//       <div
//         ref={containerRef}
//         className="relative z-70 w-full max-w-2xl mx-4 bg-white rounded-lg shadow-lg overflow-auto max-h-[90vh]"
//       >
//         <div className="flex items-center justify-between px-4 py-3 border-b">
//           <h3 className="text-lg font-semibold">Thermal Bill</h3>
//           <div className="flex items-center gap-2">
//             <button
//               onClick={handlePrint}
//               className="px-3 py-1 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
//             >
//               Print
//             </button>
//             <button
//               onClick={onClose}
//               aria-label="Close"
//               className="px-3 py-1 text-sm bg-gray-100 rounded hover:bg-gray-200"
//             >
//               Close
//             </button>
//           </div>
//         </div>

//         {/* Thermal area only */}
//         <div className="p-4">
//           <div className="thermal-print">
//             {/* Render exactly how ThermalBill expects props (bill object). */}
//             <ThermalBill bill={bill} />
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }
