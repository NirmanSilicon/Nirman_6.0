import React from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  DollarSign,
  FileSpreadsheet,
  FileText,
  Filter,
  IndianRupee,
  Layers,
  PieChart,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  Trash2,
  X
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { day, inr, inrFull } from '../format.js'
import { useT } from '../i18n.jsx'
import { Badge, Spinner } from '../components/ui.jsx'

export default function Finance() {
  const { t, lang } = useT()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('actual_vs_estimated')
  const [metrics, setMetrics] = useState(null)
  const [pnl, setPnl] = useState(null)
  const [monthly, setMonthly] = useState([])
  const [expensesBreakdown, setExpensesBreakdown] = useState([])
  const [orders, setOrders] = useState([])
  const [insights, setInsights] = useState([])
  const [revenueLedger, setRevenueLedger] = useState([])
  const [expenseLedger, setExpenseLedger] = useState([])
  const [ledgerType, setLedgerType] = useState('revenue')
  const [searchLedger, setSearchLedger] = useState('')
  const [expandedOrder, setExpandedOrder] = useState(null)
  const [showAddRevenue, setShowAddRevenue] = useState(false)
  const [showAddExpense, setShowAddExpense] = useState(false)
  const [actionMsg, setActionMsg] = useState('')

  // Form states
  const [revForm, setRevForm] = useState({
    customer: '', product_code: '', description: '', quantity: 100, unit_price: 2400,
    discount: 0, date: new Date().toISOString().slice(0, 10), payment_status: 'Paid', notes: ''
  })
  const [expForm, setExpForm] = useState({
    vendor_name: '', category: 'Raw Materials', classification: 'COGS', description: '',
    amount: 50000, date: new Date().toISOString().slice(0, 10), payment_status: 'Paid', notes: ''
  })

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      const [mRes, pRes, moRes, ebRes, ordRes, inRes, revRes, expRes] = await Promise.all([
        api('/finance/dashboard'),
        api('/finance/profit-loss'),
        api('/finance/monthly-performance'),
        api('/finance/expense-breakdown'),
        api('/finance/order-profitability'),
        api('/finance/insights'),
        api('/finance/revenue'),
        api('/finance/expenses'),
      ])
      setMetrics(mRes.data)
      setPnl(pRes.data)
      setMonthly(moRes.data || [])
      setExpensesBreakdown(ebRes.data || [])
      setOrders(ordRes.data || [])
      setInsights(inRes.data || [])
      setRevenueLedger(revRes.data || [])
      setExpenseLedger(expRes.data || [])
    } catch (err) {
      console.error('Failed to load finance data', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const notify = (msg) => {
    setActionMsg(msg)
    setTimeout(() => setActionMsg(''), 4000)
  }

  const handleResetDemo = async () => {
    if (!confirm('Reset financial ledger to Shakti Polypack demo baseline?')) return
    try {
      await api('/finance/reset-demo', { method: 'POST' })
      notify('Demo financial data successfully reset to Shakti Polypack baseline')
      loadData()
    } catch {
      notify('Error resetting demo financials')
    }
  }

  const handleAddRevenue = async (e) => {
    e.preventDefault()
    try {
      await api('/finance/revenue', {
        method: 'POST',
        body: {
          ...revForm,
          quantity: parseFloat(revForm.quantity) || 1,
          unit_price: parseFloat(revForm.unit_price) || 0,
          discount: parseFloat(revForm.discount) || 0,
        }
      })
      setShowAddRevenue(false)
      notify('Revenue invoice recorded successfully')
      loadData()
    } catch {
      alert('Failed to save revenue transaction')
    }
  }

  const handleAddExpense = async (e) => {
    e.preventDefault()
    try {
      await api('/finance/expenses', {
        method: 'POST',
        body: {
          ...expForm,
          amount: parseFloat(expForm.amount) || 0,
        }
      })
      setShowAddExpense(false)
      notify('Expense record saved successfully')
      loadData()
    } catch {
      alert('Failed to save expense record')
    }
  }

  const handleDeleteRevenue = async (id) => {
    if (!confirm('Delete this revenue invoice?')) return
    try {
      await api(`/finance/revenue/${id}`, { method: 'DELETE' })
      notify('Invoice removed')
      loadData()
    } catch {
      alert('Failed to delete')
    }
  }

  const handleDeleteExpense = async (id) => {
    if (!confirm('Delete this expense entry?')) return
    try {
      await api(`/finance/expenses/${id}`, { method: 'DELETE' })
      notify('Expense entry removed')
      loadData()
    } catch {
      alert('Failed to delete')
    }
  }

  if (loading || !metrics) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: 300 }}>
        <Spinner />
      </div>
    )
  }

  const act = metrics.actual
  const pipe = metrics.estimatedPipeline

  // Filter ledgers
  const filteredRevenue = revenueLedger.filter(r =>
    (r.customer || '').toLowerCase().includes(searchLedger.toLowerCase()) ||
    (r.invoice_no || '').toLowerCase().includes(searchLedger.toLowerCase()) ||
    (r.description || '').toLowerCase().includes(searchLedger.toLowerCase())
  )
  const filteredExpense = expenseLedger.filter(e =>
    (e.vendor_name || '').toLowerCase().includes(searchLedger.toLowerCase()) ||
    (e.expense_id || '').toLowerCase().includes(searchLedger.toLowerCase()) ||
    (e.category || '').toLowerCase().includes(searchLedger.toLowerCase()) ||
    (e.description || '').toLowerCase().includes(searchLedger.toLowerCase())
  )

  // Max value for monthly chart scaling
  const maxMonthlyVal = Math.max(...monthly.map(m => Math.max(m.revenue, m.totalExpenses)), 1000000)

  return (
    <div className="stack" style={{ gap: 24 }}>
      {actionMsg && <div className="toast">{actionMsg}</div>}

      {/* Header */}
      <div className="page-head" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="row" style={{ gap: 10 }}>
            <h1 className="h1">Manufacturing Finance & Commercial Intelligence</h1>
            <span className="label-tag confirmed" style={{ fontSize: 12 }}>
              FY {metrics.fy} (Apr–Mar)
            </span>
          </div>
          <p className="lede mt-1" style={{ marginBottom: 0 }}>
            Accrual accounting, strict realization segregation, BOM material economics & executive P&L
          </p>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn secondary sm" onClick={handleResetDemo} title="Restore Shakti Polypack seed records">
            <RefreshCw size={13} /> Reset Demo Data
          </button>
        </div>
      </div>

      {/* Insights Bar */}
      {insights.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          {insights.map((ins, i) => (
            <div key={i} className={`badge ${ins.type === 'risk' ? 'risk' : ins.type === 'warning' ? 'watch' : 'safe'}`}
              style={{ padding: '12px 14px', borderRadius: 10, display: 'flex', gap: 10, alignItems: 'flex-start', whiteSpace: 'normal', lineHeight: 1.4 }}>
              {ins.type === 'risk' ? <AlertTriangle size={18} style={{ flex: 'none', marginTop: 1 }} /> :
               ins.type === 'warning' ? <AlertTriangle size={18} style={{ flex: 'none', marginTop: 1 }} /> :
               <TrendingUp size={18} style={{ flex: 'none', marginTop: 1 }} />}
              <div>
                <div style={{ fontWeight: 650, fontSize: 13 }}>{ins.title}</div>
                <div style={{ fontSize: 12.5, opacity: 0.9, marginTop: 2 }}>{ins.detail}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Top 5 KPI Cards */}
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}>
        <div className="kpi">
          <div className="lbl row between">
            <span>Recognized Turnover</span>
            <span className="badge safe" style={{ fontSize: 10 }}>Actual Realized</span>
          </div>
          <div className="n" style={{ color: 'var(--wine-900)' }}>{inr(act.annualTurnover, lang)}</div>
          <div className="sub">Gross {inr(act.grossTurnover, lang)} · Disc {inr(act.discounts, lang)}</div>
        </div>

        <div className="kpi">
          <div className="lbl row between">
            <span>Total Expenses</span>
            <span className="badge watch" style={{ fontSize: 10 }}>COGS + Opex</span>
          </div>
          <div className="n">{inr(act.totalExpenses, lang)}</div>
          <div className="sub">COGS {inr(act.cogs, lang)} · Opex {inr(act.operatingExpenses, lang)}</div>
        </div>

        <div className="kpi">
          <div className="lbl row between">
            <span>Gross Profit</span>
            <span className="badge safe" style={{ fontSize: 10 }}>{act.grossMargin}% Margin</span>
          </div>
          <div className="n" style={{ color: 'var(--sage-700)' }}>{inr(act.grossProfit, lang)}</div>
          <div className="sub">After Raw Materials, Labour & Packing</div>
        </div>

        <div className="kpi">
          <div className="lbl row between">
            <span>Net Profit (PAT)</span>
            <span className="badge safe" style={{ fontSize: 10 }}>{act.netMargin}% Net</span>
          </div>
          <div className="n" style={{ color: 'var(--sage-700)' }}>{inr(act.netProfit, lang)}</div>
          <div className="sub">Provision for 25% tax: {inr(act.estimatedTax, lang)}</div>
        </div>

        <div className="kpi" style={{ borderLeft: '3px solid var(--coral-500)', background: 'var(--paper-2)' }}>
          <div className="lbl row between">
            <span>Sales Order Pipeline</span>
            <span className="badge risk" style={{ fontSize: 10 }}>Unrealized</span>
          </div>
          <div className="n" style={{ color: 'var(--coral-700)' }}>{inr(pipe.potentialRevenue, lang)}</div>
          <div className="sub">{pipe.openOrderCount} Open Orders · Not counted in P&L</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="row wrap" style={{ borderBottom: '1px solid var(--line)', gap: 8, paddingBottom: 6 }}>
        {[
          { id: 'actual_vs_estimated', label: 'Actual vs Estimated Segregation', icon: <Layers size={15} /> },
          { id: 'profit_loss', label: 'P&L Statement & Trends', icon: <BarChart3 size={15} /> },
          { id: 'order_economics', label: 'Order Economics & BOM', icon: <IndianRupee size={15} /> },
          { id: 'ledger', label: 'Financial Ledger & Transactions', icon: <FileText size={15} /> },
          { id: 'audit', label: 'Workbook Ingestion & Audit', icon: <FileSpreadsheet size={15} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`btn sm ${activeTab === tab.id ? '' : 'secondary'}`}
            style={{ borderRadius: 8, gap: 6 }}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: ACTUAL VS ESTIMATED SEGREGATION */}
      {activeTab === 'actual_vs_estimated' && (
        <div className="stack" style={{ gap: 20 }}>
          <div style={{ background: 'var(--wine-50)', border: '1px solid var(--wine-200)', borderRadius: 12, padding: '14px 18px', display: 'flex', gap: 14 }}>
            <ShieldCheck size={24} style={{ color: 'var(--wine-700)', flex: 'none', marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 650, color: 'var(--wine-900)', fontSize: 14 }}>
                Strict Statutory Recognition vs. Potential Revenue Segregation
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.5 }}>
                Under standard Indian accounting standards and ClearView policy, pending customer orders and raw material quotes
                are strictly treated as potential commercial pipeline and NOT recognized as turnover. Actual turnover is backed by
                verified sales invoices.
              </p>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 20 }}>
            {/* Realized Actuals */}
            <div className="card card-pad stack" style={{ gap: 16 }}>
              <div className="row between">
                <div className="h2" style={{ fontSize: 18, color: 'var(--wine-900)' }}>
                  A. Realized & Verified Financials
                </div>
                <span className="label-tag confirmed">Audited Basis</span>
              </div>
              <div className="stack-sm" style={{ gap: 10 }}>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Net Recognized Turnover</span>
                  <b>{inrFull(act.annualTurnover)}</b>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Direct COGS (Materials + Labour)</span>
                  <span style={{ color: 'var(--coral-700)', fontWeight: 600 }}>- {inrFull(act.cogs)}</span>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Gross Profit ({act.grossMargin}%)</span>
                  <b style={{ color: 'var(--sage-700)' }}>{inrFull(act.grossProfit)}</b>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Operating Expenses (Power, Rent, Freight)</span>
                  <span style={{ color: 'var(--coral-700)', fontWeight: 600 }}>- {inrFull(act.operatingExpenses)}</span>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">EBITDA / Operating Cash Surplus</span>
                  <b>{inrFull(act.ebitda)}</b>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Net Profit After Tax ({act.netMargin}%)</span>
                  <b style={{ color: 'var(--sage-700)', fontSize: 16 }}>{inrFull(act.netProfit)}</b>
                </div>
              </div>
              <div className="row between small muted" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
                <span>Verified Invoices: <b>{act.verifiedInvoicesCount}</b></span>
                <span>Verified Expense Vouchers: <b>{act.verifiedExpenseCount}</b></span>
              </div>
            </div>

            {/* Estimated Pipeline */}
            <div className="card card-pad stack" style={{ gap: 16 }}>
              <div className="row between">
                <div className="h2" style={{ fontSize: 18, color: 'var(--coral-700)' }}>
                  B. Forward Commercial Horizon
                </div>
                <span className="label-tag forecast">Pipeline Estimates</span>
              </div>
              <div className="stack-sm" style={{ gap: 10 }}>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Open Customer Orders Pipeline</span>
                  <b style={{ color: 'var(--wine-900)' }}>{inrFull(pipe.potentialRevenue)}</b>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Total Open Production Orders</span>
                  <b>{pipe.openOrderCount} Sales Orders</b>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Raw Material Stock Valuation</span>
                  <b style={{ color: 'var(--blue-700)' }}>{inrFull(pipe.inventoryValuation)}</b>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Stock Valuation Method</span>
                  <span>Closing Qty × Supplier Rate Quotes</span>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Uncosted Orders (Missing BOM)</span>
                  <span className="badge watch">1 Order (SO-2421)</span>
                </div>
                <div className="row between" style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8 }}>
                  <span className="muted">Net Cash Flow Generated</span>
                  <b style={{ color: 'var(--sage-700)' }}>{inrFull(act.netCashFlow)}</b>
                </div>
              </div>
              <div className="small muted" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
                Source: Shakti Polypack Stock Register & Sales Orders workbook sheets.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: P&L STATEMENT & TRENDS */}
      {activeTab === 'profit_loss' && (
        <div className="stack" style={{ gap: 24 }}>
          {/* 12-Month Performance Trend Chart */}
          <div className="card card-pad stack" style={{ gap: 14 }}>
            <div className="row between">
              <div>
                <div className="h2" style={{ fontSize: 18 }}>Monthly Financial Trajectory (FY {metrics.fy})</div>
                <div className="small muted">Revenue realized vs. total monthly operational expenditure</div>
              </div>
              <div className="row" style={{ gap: 12, fontSize: 12 }}>
                <span className="row" style={{ gap: 5 }}><i style={{ width: 12, height: 12, background: 'var(--wine-700)', borderRadius: 3, display: 'inline-block' }} /> Turnover</span>
                <span className="row" style={{ gap: 5 }}><i style={{ width: 12, height: 12, background: 'var(--coral-500)', borderRadius: 3, display: 'inline-block' }} /> Expenses</span>
                <span className="row" style={{ gap: 5 }}><i style={{ width: 12, height: 12, background: 'var(--sage-500)', borderRadius: 3, display: 'inline-block' }} /> Net Profit</span>
              </div>
            </div>

            {/* Native SVG Bar Chart */}
            <div style={{ width: '100%', overflowX: 'auto', paddingTop: 10 }}>
              <div style={{ minWidth: 640, height: 200, display: 'flex', alignItems: 'flex-end', gap: 12, borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
                {monthly.map((m) => {
                  const revHeight = (m.revenue / maxMonthlyVal) * 160
                  const expHeight = (m.totalExpenses / maxMonthlyVal) * 160
                  const profitHeight = (Math.max(0, m.netProfit) / maxMonthlyVal) * 160
                  return (
                    <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                      <div className="row" style={{ alignItems: 'flex-end', gap: 3, height: 160 }}>
                        <div title={`Revenue: ${inrFull(m.revenue)}`} style={{ width: 12, height: `${Math.max(4, revHeight)}px`, background: 'var(--wine-700)', borderRadius: '3px 3px 0 0' }} />
                        <div title={`Expenses: ${inrFull(m.totalExpenses)}`} style={{ width: 12, height: `${Math.max(4, expHeight)}px`, background: 'var(--coral-500)', borderRadius: '3px 3px 0 0' }} />
                        <div title={`Profit: ${inrFull(m.netProfit)}`} style={{ width: 12, height: `${Math.max(4, profitHeight)}px`, background: 'var(--sage-500)', borderRadius: '3px 3px 0 0' }} />
                      </div>
                      <div className="small muted" style={{ fontSize: 11, marginTop: 6, whiteSpace: 'nowrap' }}>
                        {m.label.slice(0, 3)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Statutory P&L Statement Table */}
          <div className="card card-pad stack" style={{ gap: 16 }}>
            <div className="row between">
              <div>
                <div className="h2" style={{ fontSize: 18 }}>Profit & Loss Account (Statutory Format)</div>
                <div className="small muted">Formal schedule compliant with Indian MSME disclosure guidelines</div>
              </div>
              <span className="badge safe">Audited Basis</span>
            </div>

            <div className="table-wrap">
              <table className="table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ width: '60%' }}>Particulars</th>
                    <th style={{ width: '20%', textAlign: 'right' }}>Amount (₹)</th>
                    <th style={{ width: '20%', textAlign: 'right' }}>% of Turnover</th>
                  </tr>
                </thead>
                <tbody>
                  {pnl?.sections?.map((sec, sIdx) => (
                    <React.Fragment key={sIdx}>
                      <tr style={{ background: 'var(--paper-2)' }}>
                        <td colSpan={3} style={{ fontWeight: 650, fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--wine-900)' }}>
                          {sec.title}
                        </td>
                      </tr>
                      {sec.items.map((item, iIdx) => {
                        const pct = act.annualTurnover > 0 ? ((Math.abs(item.amount) / act.annualTurnover) * 100).toFixed(1) + '%' : '—'
                        return (
                          <tr key={iIdx} style={{
                            fontWeight: item.isTotal ? 650 : 400,
                            background: item.highlight ? 'var(--wine-50)' : 'transparent',
                            borderTop: item.isTotal ? '1px solid var(--line-2)' : 'none'
                          }}>
                            <td style={{ paddingLeft: item.isTotal ? 14 : 28 }}>
                              {item.label}
                            </td>
                            <td style={{ textAlign: 'right', color: item.amount < 0 ? 'var(--coral-700)' : 'inherit' }}>
                              {inrFull(item.amount)}
                            </td>
                            <td style={{ textAlign: 'right', color: 'var(--muted)', fontSize: 13 }}>
                              {item.marginPct !== undefined ? `${item.marginPct}%` : pct}
                            </td>
                          </tr>
                        )
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ORDER ECONOMICS & BOM */}
      {activeTab === 'order_economics' && (
        <div className="stack" style={{ gap: 16 }}>
          <div className="row between">
            <div>
              <div className="h2" style={{ fontSize: 18 }}>Order Economics & BOM Costing Breakdown</div>
              <div className="small muted">
                Estimated material costs computed from normalized Bill of Materials (BOM) & regular vendor quotes
              </div>
            </div>
            <div className="row small muted">
              <span>Orders Analyzed: <b>{orders.length}</b></span>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th style={{ textAlign: 'right' }}>Qty (1000 pcs)</th>
                  <th style={{ textAlign: 'right' }}>Order Value</th>
                  <th style={{ textAlign: 'right' }}>Est. Material Cost</th>
                  <th style={{ textAlign: 'right' }}>Est. Margin</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'center' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => {
                  const isExp = expandedOrder === ord.orderNo
                  return (
                    <React.Fragment key={ord.orderNo}>
                      <tr>
                        <td>
                          <b>{ord.orderNo}</b>
                          {ord.dueDate && <div className="small muted">{day(ord.dueDate, lang)}</div>}
                        </td>
                        <td>
                          <div>{ord.customer}</div>
                          <div className="small muted">{ord.sector}</div>
                        </td>
                        <td>
                          <div>{ord.productName}</div>
                          <div className="small muted">{ord.productCode}</div>
                        </td>
                        <td style={{ textAlign: 'right' }}>{ord.quantity}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{inrFull(ord.orderValue)}</td>
                        <td style={{ textAlign: 'right', color: ord.hasBom ? 'var(--coral-700)' : 'var(--muted)' }}>
                          {ord.hasBom ? inrFull(ord.estimatedMaterialCost) : '—'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {ord.hasBom ? (
                            <div>
                              <b style={{ color: ord.marginPct >= 25 ? 'var(--sage-700)' : 'var(--amber-700)' }}>
                                {inrFull(ord.estimatedMargin)}
                              </b>
                              <div className="small muted">{ord.marginPct}%</div>
                            </div>
                          ) : (
                            <span className="small muted">Uncosted</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {ord.hasBom ? (
                            <span className={`label-tag ${ord.marginPct >= 25 ? 'confirmed' : 'forecast'}`}>
                              {ord.flag}
                            </span>
                          ) : (
                            <span className="label-tag unverified" title="Product missing from BOM master sheet">
                              Missing BOM
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {ord.hasBom && ord.breakdown?.length > 0 && (
                            <button
                              className="btn secondary sm"
                              style={{ padding: '3px 8px', fontSize: 12 }}
                              onClick={() => setExpandedOrder(isExp ? null : ord.orderNo)}
                            >
                              {isExp ? <ChevronDown size={14} /> : <ChevronRight size={14} />} BOM
                            </button>
                          )}
                        </td>
                      </tr>

                      {/* Expandable BOM Drilldown */}
                      {isExp && ord.breakdown && (
                        <tr style={{ background: 'var(--paper-2)' }}>
                          <td colSpan={9} style={{ padding: '12px 20px' }}>
                            <div className="stack-sm" style={{ gap: 6 }}>
                              <div style={{ fontWeight: 650, fontSize: 12.5, color: 'var(--wine-900)' }}>
                                Raw Material Recipe Consumption for {ord.productName} (per 1,000 units):
                              </div>
                              <div className="row wrap" style={{ gap: 12 }}>
                                {ord.breakdown.map((b, bIdx) => (
                                  <div key={bIdx} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 8, padding: '6px 12px', fontSize: 12 }}>
                                    <b>{b.materialName}</b> ({b.materialCode}): {b.qtyPerUnit} kg @ ₹{b.ratePerKg}/kg = <b>₹{b.lineCost}</b>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: TRANSACTIONS LEDGER */}
      {activeTab === 'ledger' && (
        <div className="stack" style={{ gap: 16 }}>
          <div className="row between wrap" style={{ gap: 12 }}>
            <div className="row" style={{ gap: 8 }}>
              <button
                className={`btn sm ${ledgerType === 'revenue' ? '' : 'secondary'}`}
                onClick={() => setLedgerType('revenue')}
              >
                Invoiced Revenue ({revenueLedger.length})
              </button>
              <button
                className={`btn sm ${ledgerType === 'expense' ? '' : 'secondary'}`}
                onClick={() => setLedgerType('expense')}
              >
                Expense Records ({expenseLedger.length})
              </button>
            </div>

            <div className="row" style={{ gap: 10 }}>
              <div className="row" style={{ background: 'var(--paper)', border: '1px solid var(--line)', borderRadius: 8, padding: '4px 10px' }}>
                <Search size={14} className="muted" />
                <input
                  type="text"
                  placeholder="Search customer, vendor, ID..."
                  value={searchLedger}
                  onChange={(e) => setSearchLedger(e.target.value)}
                  style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 13, width: 180 }}
                />
              </div>

              {ledgerType === 'revenue' ? (
                <button className="btn sm" onClick={() => setShowAddRevenue(true)}>
                  <Plus size={14} /> Record Invoiced Sale
                </button>
              ) : (
                <button className="btn sm" onClick={() => setShowAddExpense(true)}>
                  <Plus size={14} /> Record Expense
                </button>
              )}
            </div>
          </div>

          {/* Revenue Table */}
          {ledgerType === 'revenue' && (
            <div className="table-wrap">
              <table className="table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Description</th>
                    <th style={{ textAlign: 'right' }}>Qty (1000s)</th>
                    <th style={{ textAlign: 'right' }}>Gross</th>
                    <th style={{ textAlign: 'right' }}>Discount</th>
                    <th style={{ textAlign: 'right' }}>Net Turnover</th>
                    <th style={{ textAlign: 'right' }}>GST Collected</th>
                    <th style={{ textAlign: 'center' }}>Payment</th>
                    <th style={{ textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRevenue.map((r) => (
                    <tr key={r.id}>
                      <td><b>{r.invoice_no}</b></td>
                      <td>{day(r.date, lang)}</td>
                      <td>{r.customer}</td>
                      <td className="small muted">{r.description || '—'}</td>
                      <td style={{ textAlign: 'right' }}>{r.quantity}</td>
                      <td style={{ textAlign: 'right' }}>{inrFull(r.gross_amount)}</td>
                      <td style={{ textAlign: 'right', color: r.discount > 0 ? 'var(--coral-700)' : 'inherit' }}>
                        {r.discount > 0 ? `- ${inrFull(r.discount)}` : '—'}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 650, color: 'var(--wine-900)' }}>
                        {inrFull(r.net_amount)}
                      </td>
                      <td style={{ textAlign: 'right', color: 'var(--muted)', fontSize: 12.5 }}>
                        {inrFull(r.gst_collected)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="label-tag confirmed">{r.payment_status}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="icon-btn"
                          onClick={() => handleDeleteRevenue(r.id)}
                          title="Delete transaction"
                          style={{ color: 'var(--coral-700)' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Expense Table */}
          {ledgerType === 'expense' && (
            <div className="table-wrap">
              <table className="table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Expense #</th>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Classification</th>
                    <th>Vendor / Payee</th>
                    <th>Description</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                    <th style={{ textAlign: 'center' }}>Payment</th>
                    <th style={{ textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpense.map((e) => (
                    <tr key={e.id}>
                      <td><b>{e.expense_id}</b></td>
                      <td>{day(e.date, lang)}</td>
                      <td>
                        <span className="badge" style={{ fontSize: 11 }}>{e.category}</span>
                      </td>
                      <td>
                        <span className={`label-tag ${e.classification === 'COGS' ? 'confirmed' : 'forecast'}`}>
                          {e.classification}
                        </span>
                      </td>
                      <td>{e.vendor_name}</td>
                      <td className="small muted">{e.description}</td>
                      <td style={{ textAlign: 'right', fontWeight: 650, color: 'var(--coral-700)' }}>
                        {inrFull(e.amount)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="label-tag confirmed">{e.payment_status}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="icon-btn"
                          onClick={() => handleDeleteExpense(e.id)}
                          title="Delete expense"
                          style={{ color: 'var(--coral-700)' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: DATA QUALITY & INGESTION AUDIT */}
      {activeTab === 'audit' && (
        <div className="stack" style={{ gap: 20 }}>
          <div className="card card-pad stack" style={{ gap: 14 }}>
            <div className="h2" style={{ fontSize: 18 }}>Shakti Polypack Workbook Ingestion Audit</div>
            <p className="small muted" style={{ margin: 0 }}>
              Automated reconciliation checks across the 7 sheets of Shakti_Polypack_records_DEMO.xlsx.
            </p>

            <div className="stack" style={{ gap: 12 }}>
              <div style={{ background: '#fdf7f4', border: '1px solid var(--coral-500)', borderRadius: 10, padding: 14, display: 'flex', gap: 12 }}>
                <AlertTriangle size={20} color="var(--coral-700)" style={{ flex: 'none', marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 650, color: 'var(--coral-700)' }}>1. Negative Closing Stock Flagged: PET-01</div>
                  <div className="small muted" style={{ marginTop: 2 }}>
                    Stock register records PET Preform Resin at <b>-150 kg</b>. Negative inventory balances must be reconciled
                    before inventory valuation. Not treated as an expense.
                  </div>
                </div>
              </div>

              <div style={{ background: '#fefce8', border: '1px solid var(--amber-500)', borderRadius: 10, padding: 14, display: 'flex', gap: 12 }}>
                <AlertTriangle size={20} color="var(--amber-700)" style={{ flex: 'none', marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 650, color: 'var(--amber-700)' }}>2. Duplicate Vendor Code Detected: SUP-02</div>
                  <div className="small muted" style={{ marginTop: 2 }}>
                    Vendor sheet contains conflicting entries for SUP-02 (Eastern Polymers Depot vs Old Entry with different lead times).
                    Flagged for manual reconciliation; not silently merged.
                  </div>
                </div>
              </div>

              <div style={{ background: '#fefce8', border: '1px solid var(--amber-500)', borderRadius: 10, padding: 14, display: 'flex', gap: 12 }}>
                <AlertTriangle size={20} color="var(--amber-700)" style={{ flex: 'none', marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 650, color: 'var(--amber-700)' }}>3. Missing BOM Master: Product P-XX9 in SO-2421</div>
                  <div className="small muted" style={{ marginTop: 2 }}>
                    Sales Order SO-2421 (Sunrise Snacks, ₹1,00,000) specifies product P-XX9 which has no entry in the BOM sheet.
                    The order is flagged as uncosted; material margin cannot be calculated.
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--sage-100)', border: '1px solid var(--sage-500)', borderRadius: 10, padding: 14, display: 'flex', gap: 12 }}>
                <CheckCircle2 size={20} color="var(--sage-700)" style={{ flex: 'none', marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 650, color: 'var(--sage-700)' }}>4. Unit Normalization: 1,000 pcs vs. kg BOM Consumption</div>
                  <div className="small muted" style={{ marginTop: 2 }}>
                    Normalized product sales unit (per 1,000 bottles/pouches/caps) against material consumption in kg.
                    Calculations normalized correctly.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD REVENUE */}
      {showAddRevenue && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'grid', placeItems: 'center', padding: 20 }}>
          <form className="card card-pad stack" onSubmit={handleAddRevenue} style={{ width: 'min(500px, 100%)', gap: 14, background: '#fff' }}>
            <div className="row between">
              <div className="h3">Record Invoiced Revenue</div>
              <button type="button" className="icon-btn" onClick={() => setShowAddRevenue(false)}><X size={18} /></button>
            </div>
            <div className="field">
              <label className="label">Customer Name</label>
              <input className="input" required value={revForm.customer} onChange={e => setRevForm({ ...revForm, customer: e.target.value })} placeholder="e.g. PharmaCare Labs" />
            </div>
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label className="label">Product Code</label>
                <input className="input" value={revForm.product_code} onChange={e => setRevForm({ ...revForm, product_code: e.target.value })} placeholder="e.g. P-HB100" />
              </div>
              <div className="field">
                <label className="label">Date</label>
                <input className="input" type="date" value={revForm.date} onChange={e => setRevForm({ ...revForm, date: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label className="label">Description</label>
              <input className="input" value={revForm.description} onChange={e => setRevForm({ ...revForm, description: e.target.value })} placeholder="e.g. 100k bottles delivered" />
            </div>
            <div className="grid-3" style={{ gap: 10 }}>
              <div className="field">
                <label className="label">Quantity (1000s)</label>
                <input className="input" type="number" step="any" value={revForm.quantity} onChange={e => setRevForm({ ...revForm, quantity: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Rate per Unit (₹)</label>
                <input className="input" type="number" step="any" value={revForm.unit_price} onChange={e => setRevForm({ ...revForm, unit_price: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Discount (₹)</label>
                <input className="input" type="number" step="any" value={revForm.discount} onChange={e => setRevForm({ ...revForm, discount: e.target.value })} />
              </div>
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
              <button type="button" className="btn secondary" onClick={() => setShowAddRevenue(false)}>Cancel</button>
              <button type="submit" className="btn">Save Invoice</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD EXPENSE */}
      {showAddExpense && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'grid', placeItems: 'center', padding: 20 }}>
          <form className="card card-pad stack" onSubmit={handleAddExpense} style={{ width: 'min(500px, 100%)', gap: 14, background: '#fff' }}>
            <div className="row between">
              <div className="h3">Record Expense Voucher</div>
              <button type="button" className="icon-btn" onClick={() => setShowAddExpense(false)}><X size={18} /></button>
            </div>
            <div className="field">
              <label className="label">Vendor / Payee</label>
              <input className="input" required value={expForm.vendor_name} onChange={e => setExpForm({ ...expForm, vendor_name: e.target.value })} placeholder="e.g. Gujarat Polychem Traders" />
            </div>
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label className="label">Category</label>
                <select className="input" value={expForm.category} onChange={e => setExpForm({ ...expForm, category: e.target.value })}>
                  <option value="Raw Materials">Raw Materials</option>
                  <option value="Direct Labour">Direct Labour</option>
                  <option value="Packaging">Packaging</option>
                  <option value="Electricity">Electricity</option>
                  <option value="Factory Rent">Factory Rent</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Freight">Freight</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div className="field">
                <label className="label">Classification</label>
                <select className="input" value={expForm.classification} onChange={e => setExpForm({ ...expForm, classification: e.target.value })}>
                  <option value="COGS">COGS (Direct Production)</option>
                  <option value="Operating">Operating (Overheads)</option>
                </select>
              </div>
            </div>
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label className="label">Amount (₹)</label>
                <input className="input" type="number" step="any" required value={expForm.amount} onChange={e => setExpForm({ ...expForm, amount: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Date</label>
                <input className="input" type="date" value={expForm.date} onChange={e => setExpForm({ ...expForm, date: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label className="label">Description</label>
              <input className="input" value={expForm.description} onChange={e => setExpForm({ ...expForm, description: e.target.value })} placeholder="e.g. HDPE Granules 10 MT" />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
              <button type="button" className="btn secondary" onClick={() => setShowAddExpense(false)}>Cancel</button>
              <button type="submit" className="btn">Save Expense</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
