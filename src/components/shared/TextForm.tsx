import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function TextForm({ label, submit, onSubmit }: { label: string; submit: string; onSubmit: (text: string) => void | Promise<boolean> }) {
  return <form className="inline-form" onSubmit={async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const text = String(new FormData(form).get('text')).trim()
    if (!text) return
    if (await onSubmit(text) !== false) form.reset()
  }}>
    <Label><span className="sr-only">{label}</span><Input name="text" placeholder={label} required maxLength={500} /></Label>
    <Button size="lg">{submit}</Button>
  </form>
}
