import { useApp } from '../state'
import { Sparkle } from './Icons'

export default function Toast() {
  const { toastMsg } = useApp()
  if (!toastMsg) return null
  return (
    <div className="toast" role="status" key={toastMsg.id}>
      <span className="toast-ic"><Sparkle size={16} /></span>
      <span>{toastMsg.msg}</span>
    </div>
  )
}
