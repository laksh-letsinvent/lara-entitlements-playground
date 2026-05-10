import AdminPanel from '../components/AdminPanel.jsx'

export default function StudioPage({ dark }) {
  return (
    <div className="h-full overflow-hidden bg-surface text-text-primary">
      <AdminPanel dark={dark} />
    </div>
  )
}
