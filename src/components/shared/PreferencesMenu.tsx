import { component, view } from '@/vue/render'
import { Moon, Paintbrush, Settings, X } from '@lucide/vue'
import { Popover, Switch } from '@/vue/primitives'
import { Button } from '@/components/ui/button'
import { setPreference, usePreferences } from '@/services/preferences'

export const PreferencesMenu = component(function PreferencesMenu() {
  const { dark, paint } = usePreferences()
  const title = '환경설정'
  return <Popover.Root>
    <Popover.Trigger asChild>
      <Button size="icon" variant="ghost" aria-label={title} title={title}><Settings className="size-5" /></Button>
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content className="preferences" sideOffset={10} align="end" collisionPadding={12} aria-label={title}>
        <div className="preferences-title">
          <h2>{title}</h2>
          <Popover.Close asChild><Button size="icon-sm" variant="ghost" aria-label="닫기"><X /></Button></Popover.Close>
        </div>
        <div className="preferences-row">
          <Moon /><label for="theme-setting">다크 모드</label>
          <Switch.Root id="theme-setting" checked={dark} onCheckedChange={value => setPreference('dark', value === true)}><Switch.Thumb /></Switch.Root>
        </div>
        <div className="preferences-row">
          <Paintbrush /><label for="paint-setting">클릭 효과</label>
          <Switch.Root id="paint-setting" checked={paint} onCheckedChange={value => setPreference('paint', value === true)}><Switch.Thumb /></Switch.Root>
        </div>
        <p>{dark ? '빈 공간을 클릭하면 별이 반짝여요.' : '빈 공간을 클릭하면 물감이 찍혀요.'}</p>
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
})
