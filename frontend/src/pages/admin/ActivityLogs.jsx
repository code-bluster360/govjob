import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client.js'
import { useAuth } from '../../context/AuthContext.jsx'

export default function ActivityLogs() {
  const { user } = useAuth()
  const [filters, setFilters] = useState({ search: '', from: '', to: '', page: 1 })
  const query = useQuery({
    queryKey: ['activity-logs', user?.id, filters],
    queryFn: () => api.get('/admin/activity-logs', { params: filters }).then(r => r.data),
  })
  const change = (key, value) => setFilters(f => ({ ...f, [key]: value, page: 1 }))
  const input = 'rounded-lg border border-line bg-surface px-3 py-2 text-fg'
  return <section className="space-y-5">
    <h1 className="text-2xl font-bold">Activity logs</h1>
    <p className="text-sm text-fg-muted">Admin and staff API activity, including sign-in and sign-out. Records cannot be edited or deleted through this application. Times are Bangladesh time (UTC+6).</p>
    <div className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm">Search<input className={input} value={filters.search} onChange={e => change('search', e.target.value)} placeholder="Name, IP, activity or path" maxLength={100} /></label>
      <label className="grid gap-1 text-sm">From<input type="date" className={input} value={filters.from} onChange={e => change('from', e.target.value)} /></label>
      <label className="grid gap-1 text-sm">To<input type="date" className={input} value={filters.to} min={filters.from} onChange={e => change('to', e.target.value)} /></label>
      <button className={input} onClick={() => query.refetch()}>Refresh</button>
    </div>
    {query.isPending ? <p>Loading activity…</p> : query.isError ? <p role="alert">Could not load logs. Check the date range and try Refresh.</p> : <>
      <div className="overflow-x-auto rounded-xl border border-line"><table className="w-full text-left text-sm">
        <thead className="bg-surface"><tr>{['Time (BD)', 'Actor', 'IP address', 'Activity / target', 'HTTP status'].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>{query.data.data.map(log => <tr key={log.id} className="border-t border-line">
          <td className="whitespace-nowrap p-3">{new Date(log.created_at.replace(' ', 'T') + 'Z').toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })}</td>
          <td className="p-3">{log.actor_name}<div className="text-xs text-fg-muted">{log.actor_role} · #{log.actor_id}</div></td>
          <td className="p-3 font-mono">{log.ip_address || 'Unknown'}</td>
          <td className="p-3">{log.activity}<div className="break-all text-xs text-fg-muted">{log.method} {log.path}</div></td>
          <td className="p-3">{log.status}</td>
        </tr>)}</tbody>
      </table>{!query.data.data.length && <p className="p-4">No activity found.</p>}</div>
      <div className="flex items-center gap-4">
        <button className={input} disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}>Previous</button>
        <span>Page {query.data.current_page} of {query.data.last_page}</span>
        <button className={input} disabled={!query.data.next_page_url} onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}>Next</button>
      </div>
    </>}
  </section>
}
