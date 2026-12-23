import { component, view } from '@/vue/render'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const TextForm = component(function TextForm({ label, submit, onSubmit }: { label: string; submit: string; onSubmit: (text: string) => void }) {
  return <form className="inline-form" onSubmit={(event) => {
    event.preventDefault()
    const form = event.currentTarget
    const text = String(new FormData(form).get('text')).trim()
    if (!text) return
    onSubmit(text)
    form.reset()
  }}>
    <Label><span className="sr-only">{label}</span><Input name="text" placeholder={label} required maxlength={500} /></Label>
    <Button size="lg">{submit}</Button>
  </form>
})
