import { useEffect, useState } from 'react';
import apiService from '../services/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

function Stat({ color, title, value, icon }) {
  return (
    <div className="flex items-center gap-4 rounded-lg border bg-white p-4 shadow-sm border-gray-300">
      <div className={`flex h-12 w-12 items-center justify-center rounded ${color} text-white`}>{icon}</div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-xl font-semibold text-gray-800">{value}</p>
      </div>
    </div>
  );
}

function Home() {
  const [stats, setStats] = useState({
    totalSale: 0,
    totalDiscount: 0,
    netAfterDiscount: 0,
    totalOrders: 0
  });

  const [chartData, setChartData] = useState([]);
  const [offsetDays, setOffsetDays] = useState(0); // Tracks pagination offset
  const [cache, setCache] = useState({}); // Cache for previously fetched data

  const fetchStats = async () => {
  try {
    const now = new Date();
    let fromDate = new Date();
    fromDate.setHours(4, 0, 0, 0);

    // If now is before 4 AM, use yesterday's 4 AM as fromDate
    if (now < fromDate) {
      fromDate.setDate(fromDate.getDate() - 1);
    }

    const payload = {
      from: fromDate.toISOString(),
      to: now.toISOString()
    };

    const response = await apiService.request('/bills/query', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    const bills = response.bills || [];

    let totalSale = 0;
    let totalDiscount = 0;
    let netAfterDiscount = 0;

    bills.forEach(bill => {
      totalSale += bill.totalBeforeDiscount || 0;
      totalDiscount += bill.discountAmount || 0;
      netAfterDiscount += bill.totalAfterDiscount || 0;
    });

    setStats({
      totalSale: Math.round(totalSale * 100) / 100,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      netAfterDiscount: Math.round(netAfterDiscount * 100) / 100,
      totalOrders: bills.length
    });
  } catch (err) {
    console.error('Failed to fetch dashboard stats', err);
  }
};


  const fetchChartData = async (offset) => {
    const key = offset;
    if (cache[key]) {
      setChartData(cache[key]);
      return;
    }

    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    endDate.setDate(endDate.getDate() - offset);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 9);
    startDate.setHours(0, 0, 0, 0);

    const payload = {
      from: startDate.toISOString(),
      to: endDate.toISOString()
    };

    try {
      const response = await apiService.request('/bills/daily-summary', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      const data = response.data || [];

      // Fill missing days with 0 totals
      const filledData = [];
      for (let i = 0; i < 10; i++) {
        const currentDate = new Date(endDate);
        currentDate.setDate(currentDate.getDate() - i);
        const dateStr = currentDate.toISOString().split('T')[0];

        const dayData = data.find(d => d.date === dateStr);
        filledData.unshift({
          day: dateStr,
          sales: dayData ? dayData.totalBeforeDiscount : 0
        });
      }

      setChartData(filledData);
      setCache(prev => ({ ...prev, [key]: filledData }));

    } catch (err) {
      console.error('Failed to fetch chart data', err);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchChartData(offsetDays);
  }, []);

  const handleLeftArrow = () => {
    const newOffset = offsetDays + 10;
    setOffsetDays(newOffset);
    fetchChartData(newOffset);
  };

  const handleRightArrow = () => {
    if (offsetDays <= 0) return;
    const newOffset = offsetDays - 10;
    setOffsetDays(newOffset);
    fetchChartData(newOffset);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          color="bg-amber-500"
          title="Total Sale Today"
          value={`₹${stats.totalSale}`}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5m.75-9 3-3 2.148 2.148A12.061 12.061 0 0 1 16.5 7.605" />
            </svg>
          }
        />
        <Stat
          color="bg-green-500"
          title="Total Discount Given Today"
          value={`₹${stats.totalDiscount}`}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
              <path d="M3 3h18v2H3zM3 7h18v2H3zM3 11h18v2H3zM3 15h18v2H3zM3 19h18v2H3z" />
            </svg>
          }
        />
        <Stat
          color="bg-rose-500"
          title="Net After Discount"
          value={`₹${stats.netAfterDiscount}`}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
              <path d="M4 4h16v12H4z" />
              <path d="M22 20H2v-2h20v2z" />
            </svg>
          }
        />
        <Stat
          color="bg-indigo-600"
          title="Orders"
          value={stats.totalOrders}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
              <path d="M7 4h10l1 2h4v2H2V6h4l1-2z" />
              <path d="M5 20h14l1-10H4l1 10z" />
            </svg>
          }
        />
      </div>


      <div className="rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold text-gray-700">Sales Per Day</h3>

        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="day" label={{ value: "Date", position: "insideBottomRight", offset: -5 }} />
            <YAxis label={{ value: "Sales (₹)", angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Line type="monotone" dataKey="sales" stroke="#4F46E5" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>

        <div className="flex justify-center gap-4 mt-4">
          <button onClick={handleLeftArrow} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">←</button>
          <button onClick={handleRightArrow} disabled={offsetDays <= 0} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50">→</button>
        </div>
      </div>
    </div>
  );
}

export default Home;
