import { startChat, canChat } from '@/services/chat'
import { Globe, LogOut, Pencil, Plus } from 'lucide-react'
import {
  FaArtstation, FaBehance, FaBluesky, FaDribbble, FaFacebook, FaGithub, FaInstagram,
  FaLinkedin, FaPinterest, FaThreads, FaTiktok, FaXTwitter, FaYoutube,
} from 'react-icons/fa6'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { Artwork, Member } from '@/types/artwork'
import type { ProfileDetails } from '@/types/mock-state'
import type { ScreenProps } from '@/types/screen'

const fields = [
  ['headline', '한 줄 소개', '한 줄 소개를 입력해주세요.', 60],
  ['about', '자기소개', '작업 방향과 나의 이야기를 자유롭게 소개해주세요.', 500],
  ['medium', '활동 분야', '예시 : 회화·일러스트', 50],
  ['region', '활동 지역', '예시 : 서울', 40],
  ['sns', 'SNS 링크', 'https://www.instagram.com/…', 300],
] as const

function socialUrl(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url
  } catch { return }
}

const platforms = [
  ['instagram.com', 'Instagram', FaInstagram],
  ['x.com', 'X', FaXTwitter],
  ['twitter.com', 'X', FaXTwitter],
  ['youtube.com', 'YouTube', FaYoutube],
  ['youtu.be', 'YouTube', FaYoutube],
  ['pinterest.com', 'Pinterest', FaPinterest],
  ['pin.it', 'Pinterest', FaPinterest],
  ['behance.net', 'Behance', FaBehance],
  ['artstation.com', 'ArtStation', FaArtstation],
  ['dribbble.com', 'Dribbble', FaDribbble],
  ['github.com', 'GitHub', FaGithub],
  ['threads.net', 'Threads', FaThreads],
  ['threads.com', 'Threads', FaThreads],
  ['facebook.com', 'Facebook', FaFacebook],
  ['tiktok.com', 'TikTok', FaTiktok],
  ['linkedin.com', 'LinkedIn', FaLinkedin],
  ['bsky.app', 'Bluesky', FaBluesky],
] as const

function SocialBrand({ url }: { url: URL }) {
  const host = url.hostname.replace(/^www\./, '')
  const platform = platforms.find(([domain]) => host === domain || host.endsWith('.' + domain))
  const Icon = platform?.[2] ?? Globe
  return <span className="inline-flex items-center gap-2">
    <Icon size={19} aria-hidden="true" className="shrink-0" />
    <span className="break-all">{platform?.[1] ?? host}</span>
  </span>
}

type Props = Pick<ScreenProps, 'state' | 'update'> & {
  member: Member
  works: Artwork[]
  onLogout: () => void
}

export function ProfileSidebar({ member, works, state, update, onLogout }: Props) {
  const own = member.id === state.userId
  const profile = state.profiles?.[member.id] ?? {
    headline: member.bio, about: '', medium: '', region: '', sns: '',
  }
  const [draft, setDraft] = useState<ProfileDetails>()
  const preview = draft && socialUrl(draft.sns.trim())
  const link = socialUrl(profile.sns)
  const bids = new Set(state.transactions.filter(t => t.authorId === member.id && t.type === '입찰').map(t => t.workId))
  const sold = works.filter(w => w.sold || w.closed && state.transactions.some(t => t.workId === w.id && t.type === '구매 요청'))
  const auctions = works.filter(w => w.type === 'auction')

  return <aside className="profile-info">
    <div className="profile-avatar">
      {member.avatarUrl ? <img src={member.avatarUrl} alt={member.name + ' 프로필'} /> : <span aria-hidden="true">{Array.from(member.name)[0]}</span>}
    </div>
    <div>
      <h1>{member.name}</h1>
      <span className="profile-handle">@{member.id}</span>
      {(profile.headline || own) && <p className={!profile.headline ? 'profile-hint' : ''}>{profile.headline || fields[0][2]}</p>}
    </div>
    {(profile.about || own) && <section className="profile-about">
      <h2>자기소개</h2>
      <p className={!profile.about ? 'profile-hint' : ''}>{profile.about || fields[1][2]}</p>
      {own && <Button variant="outline" className="mt-4 w-full" onClick={() => setDraft(profile)}><Pencil />프로필 수정</Button>}
    </section>}
    {!own && (!state.userId || canChat(state.userId)) && canChat(member.id) && <Button variant="outline" className="col-span-full" onClick={() => startChat(member.id)}>메시지 보내기</Button>}
    <section className="profile-stats">
      <h2>활동 정보</h2>
      <dl>
        <div><dt>등록한 작품</dt><dd>{works.length}</dd></div>
        <div><dt>판매 완료</dt><dd>{sold.length}</dd></div>
        <div><dt>경매</dt><dd>출품 {auctions.length}  ·  참여 {bids.size}</dd></div>
        <div><dt>활동 지역</dt><dd>{profile.region || '—'}</dd></div>
        <div><dt>SNS 링크</dt><dd>{link ? <a href={link.href} title={link.href} target="_blank" rel="noopener noreferrer">
          <SocialBrand url={link} /></a> : '—'}</dd></div>
      </dl>
    </section>
    {own && <div className="profile-actions">
      <Button asChild><a href="#/compose"><Plus />작품 등록</a></Button>
      <button type="button" onClick={onLogout}><LogOut size={14} />로그아웃</button>
    </div>}
    {own && <Dialog open={!!draft} onOpenChange={open => { if (!open) setDraft(undefined) }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle>프로필 수정</DialogTitle>
        <DialogDescription>입력한 정보는 이 브라우저에만 저장됩니다.</DialogDescription>
        {draft && <form className="grid gap-4" onSubmit={event => {
          event.preventDefault()
          if (draft.sns.trim() && !socialUrl(draft.sns.trim())) return
          const next = { ...draft }
          for (const [key] of fields) next[key] = next[key].trim()
          update(current => ({ ...current, profiles: { ...current.profiles, [member.id]: next } }))
          setDraft(undefined)
        }}>
          {fields.map(([key, label, placeholder, maxLength]) => {
            const Control = key === 'about' ? Textarea : Input
            return <label key={key} className="grid gap-2 text-sm font-medium">{label}
              <Control placeholder={placeholder} maxLength={maxLength} value={draft[key]}
                onChange={e => setDraft({ ...draft, [key]: e.target.value })} />
              {key === 'sns' && preview && <SocialBrand url={preview} />}
              {key === 'sns' && draft.sns.trim() && !preview &&
                <span role="alert" className="text-destructive">https://로 시작하는 SNS 주소를 입력해주세요.</span>}
            </label>
          })}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDraft(undefined)}>취소</Button>
            <Button type="submit">저장</Button>
          </DialogFooter>
        </form>}
      </DialogContent>
    </Dialog>}
  </aside>
}
