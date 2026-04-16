"use client"

import { useEffect, useState, useMemo } from "react"
import { supabase } from "../lib/supabase"
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  Filler
} from "chart.js"
import { Bar } from "react-chartjs-2"

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

type Order = {
  id: string
  created_at: string
  total: number
  first_name: string
  last_name: string
  phone: string
}

export default function Home() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchOrders()
  }, [])

  async function fetchOrders() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: true })

      if (error) throw error
      setOrders(data || [])
    } catch (err: any) {
      console.error("Fetch error:", err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const stats = useMemo(() => {
    const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0)
    const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0
    return {
      revenue: totalRevenue,
      count: orders.length,
      aov: avgOrderValue
    }
  }, [orders])

  const chartData = useMemo(() => {
    const map: Record<string, number> = {}
    
    // Aggregate by date
    orders.forEach((order) => {
      const date = new Date(order.created_at).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric'
      })
      map[date] = (map[date] || 0) + (order.total || 0)
    })

    const labels = Object.keys(map)
    const data = Object.values(map)

    return {
      labels,
      datasets: [
        {
          label: "Daily Revenue",
          data: data,
          backgroundColor: "rgba(59, 130, 246, 0.5)",
          borderColor: "#3b82f6",
          borderWidth: 2,
          borderRadius: 8,
          hoverBackgroundColor: "#3b82f6",
        }
      ]
    }
  }, [orders])

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        titleFont: { size: 14 },
        bodyFont: { size: 14 },
        padding: 12,
        cornerRadius: 8,
        displayColors: false,
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: "rgba(255, 255, 255, 0.05)" },
        ticks: { color: "rgba(255, 255, 255, 0.6)" }
      },
      x: {
        grid: { display: false },
        ticks: { color: "rgba(255, 255, 255, 0.6)" }
      }
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 border-4 border-accent border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-xl font-medium">Loading Dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen p-6 md:p-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-500 bg-clip-text text-transparent">
            Orders Dashboard
          </h1>
          <p className="text-white/50 mt-1">Real-time performance overview</p>
        </div>
        <button 
          onClick={fetchOrders}
          className="px-6 py-2 bg-accent hover:bg-blue-600 transition-colors rounded-full font-semibold self-start md:self-center"
        >
          Refresh Data
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Revenue" value={`${stats.revenue.toLocaleString()} ₸`} subtitle="Total income generated" />
        <StatCard title="Orders Count" value={stats.count.toString()} subtitle="Total number of sales" />
        <StatCard title="Avg Order Value" value={`${Math.round(stats.aov).toLocaleString()} ₸`} subtitle="Average spending per order" />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <div className="glass p-6 min-h-[400px] flex flex-col">
          <h2 className="text-xl font-semibold mb-6">Revenue Overview</h2>
          <div className="flex-1 min-h-[300px]">
            {orders.length > 0 ? (
              <Bar data={chartData} options={chartOptions} />
            ) : (
              <EmptyState />
            )}
          </div>
        </div>

        {/* Recent Orders List */}
        <div className="glass p-6 overflow-hidden flex flex-col">
          <h2 className="text-xl font-semibold mb-6">Recent Orders</h2>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left">
              <thead>
                <tr className="text-white/40 border-b border-white/10 text-sm">
                  <th className="pb-4 font-medium">Customer</th>
                  <th className="pb-4 font-medium">Date</th>
                  <th className="pb-4 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {orders.slice(-8).reverse().map((order) => (
                  <tr key={order.id} className="group transition-colors hover:bg-white/5">
                    <td className="py-4">
                      <div className="font-medium text-white/90">{order.first_name} {order.last_name}</div>
                      <div className="text-xs text-white/40">{order.phone}</div>
                    </td>
                    <td className="py-4 text-sm text-white/60">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-4 text-right font-mono font-bold text-accent">
                      {order.total.toLocaleString()} ₸
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders.length === 0 && <EmptyState />}
          </div>
        </div>
      </div>

      {error && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-red-500/90 backdrop-blur text-white px-6 py-3 rounded-full shadow-2xl">
          Error: {error}
        </div>
      )}
    </main>
  )
}

function StatCard({ title, value, subtitle }: { title: string, value: string, subtitle: string }) {
  return (
    <div className="glass glow-hover p-6">
      <div className="text-white/50 text-sm font-medium mb-1 uppercase tracking-wider">{title}</div>
      <div className="text-3xl font-bold mb-2">{value}</div>
      <div className="text-white/30 text-xs">{subtitle}</div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-white/30 space-y-2">
      <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <p>No data available</p>
    </div>
  )
}