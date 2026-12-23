import { component, view, Fragment, useEffect, useState } from '@/vue/render'
import type { VNodeChild } from 'vue'
import { Search } from '@lucide/vue'
import { DetailLayout } from '@/components/shared/DetailLayout'
import { DatePicker } from '@/components/shared/DatePicker'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { listFaqs, listNotices, noticeFileUrl, noticePageSize, readNotice, SupportNotFound } from '@/services/support'
import '@/assets/support.css'

type Result<T> = { data: T } | { error: unknown }

const SupportContent = component(function SupportContent<T, Key>({ load, request, notFound, children }: {
  load: (request: Key, signal: AbortSignal) => Promise<T>
  request: Key
  notFound?: string
  children: (data: T) => VNodeChild
}) {
  const [result, setResult] = useState<Result<T>>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    load(request, signal).then(
      (data) => { if (!signal.aborted) setResult({ data }) },
      (error: unknown) => { if (!signal.aborted) setResult({ error }) },
    )
    return () => controller.abort()
  }, [load, request, attempt])

  if (!result) return <p role="status" className="muted">불러오는 중이에요.</p>
  if ('data' in result) return children(result.data)
  if (notFound && result.error instanceof SupportNotFound) return <EmptyMessage>{notFound}</EmptyMessage>
  return (
    <div className="support-error">
      <p role="alert">내용을 불러오지 못했어요.</p>
      <Button variant="outline" onClick={() => {
        setResult(undefined)
        setAttempt(attempt + 1)
      }}>다시 시도</Button>
    </div>
  )
})

const noticeBack = { label: '공지사항', href: '#/notice' }
const noticeHref = (id: string | number) => '#/notice/' + encodeURIComponent(id)
function listHref(page: number, query = '') {
  return (page === 0 ? '#/notice' : '#/notice/page/' + (page + 1)) + (query ? '?' + query : '')
}

const NoticeDate = component(function NoticeDate({ value }: { value: string }) {
  return <time datetime={value}>{value.slice(0, 10).replaceAll('-', '.')}</time>
})

export const NoticeList = component(function NoticeList({ page, query }: { page: number; query: string }) {
  const filters = new URLSearchParams(query)
  const request = new URLSearchParams({ page: String(page), size: String(noticePageSize) })
  for (const field of ['startDate', 'endDate', 'keyword']) {
    const value = filters.get(field)
    if (value) request.set(field, value)
  }

  return (
    <main id="main" className="wrap detail support-notice-page">
      <h1>공지사항</h1>
      <form key={query} className="support-notice-filters" role="search" aria-label="공지사항 검색" onSubmit={(event) => {
        event.preventDefault()
        const next = new URLSearchParams()
        for (const [name, value] of new FormData(event.currentTarget)) {
          if (typeof value === 'string' && value.trim()) next.set(name, value.trim())
        }
        location.hash = listHref(0, next.toString()).slice(1)
      }}>
        <div className="support-notice-period" role="group" aria-label="작성일 범위">
          <DatePicker name="startDate" label="시작일" defaultValue={filters.get('startDate') ?? ''} />
          <span aria-hidden="true">–</span>
          <DatePicker name="endDate" label="종료일" defaultValue={filters.get('endDate') ?? ''} />
        </div>
        <div className="support-notice-search">
          <Input name="keyword" type="search" aria-label="공지 제목" placeholder="제목 검색" defaultValue={filters.get('keyword') ?? ''} />
          <Button type="submit" variant="outline" size="icon-sm" aria-label="검색"><Search /></Button>
          {query && <Button variant="ghost" size="sm" asChild><a href="#/notice">초기화</a></Button>}
        </div>
      </form>
      <SupportContent key={request.toString()} load={listNotices} request={request.toString()}>{({ content, totalPages, totalElements }) => (
        <>
          <div className="support-notice-table-wrap" role="region" aria-label="공지사항 목록" tabindex={0}>
            <table className="support-notice-table">
              <thead><tr>
                <th scope="col">번호</th><th scope="col">제목</th><th scope="col">작성자</th><th scope="col">작성날짜</th><th scope="col">조회수</th>
              </tr></thead>
              <tbody>
                {content.map((notice, index) => (
                  <tr key={notice.id}>
                    <td>{notice.pinOrder != null ? <span className="support-pin">중요</span> : totalElements != null ? totalElements - page * noticePageSize - index : page * noticePageSize + index + 1}</td>
                    <td><a href={noticeHref(notice.id)}>{notice.title}</a></td>
                    <td>{notice.authorName || '—'}</td>
                    <td><NoticeDate value={notice.createdAt} /></td>
                    <td>{notice.views}</td>
                  </tr>
                ))}
                {!content.length && <tr><td colspan={5}>{query ? '검색 조건에 맞는 공지가 없어요.' : page ? '이 페이지에 표시할 공지가 없어요.' : '등록된 공지가 없어요.'}</td></tr>}
              </tbody>
            </table>
          </div>
          {(totalPages > 0 || page > 0) && <nav className="support-pager" aria-label="공지사항 페이지">
            {page > 0 ? <Button variant="outline" size="sm" asChild><a href={listHref(page - 1, query)}>이전</a></Button> : <Button variant="outline" size="sm" disabled>이전</Button>}
            <span aria-current="page">{page + 1}</span>
            {page + 1 < totalPages ? <Button variant="outline" size="sm" asChild><a href={listHref(page + 1, query)}>다음</a></Button> : <Button variant="outline" size="sm" disabled>다음</Button>}
          </nav>}
        </>
      )}</SupportContent>
    </main>
  )
})

export const NoticeDetail = component(function NoticeDetail({ id }: { id: string }) {
  return (
    <DetailLayout title="공지사항" back={noticeBack} className="support-notice-page">
      <SupportContent key={id} load={readNotice} request={id} notFound="공지를 찾을 수 없어요.">{(notice) => (
        <article className="support-detail">
          <header>
            <h2>{notice.title}</h2>
            <p className="support-meta"><NoticeDate value={notice.createdAt} /><span>조회 {notice.views}</span></p>
          </header>
          <p className="support-body">{notice.content}</p>
          {notice.images?.map(({ url, alt }, index) => <img src={url} alt={alt ?? ''} loading="lazy" key={index} />)}
          {!!notice.files?.length && <section aria-label="첨부파일">
            <h3>첨부파일</h3>
            <ul>{notice.files.map((file) => <li key={file.id}><a className="text-link" href={noticeFileUrl(notice.id, file.id)}>{file.name}</a></li>)}</ul>
          </section>}
          {(notice.previous || notice.next) && <nav className="support-adjacent" aria-label="다른 공지">
            {notice.previous && <a className="text-link" href={noticeHref(notice.previous.id)}>이전 글 · {notice.previous.title}</a>}
            {notice.next && <a className="text-link" href={noticeHref(notice.next.id)}>다음 글 · {notice.next.title}</a>}
          </nav>}
        </article>
      )}</SupportContent>
    </DetailLayout>
  )
})

export const FaqScreen = component(function FaqScreen() {
  return (
    <main id="main" className="wrap detail support-faq-page">
      <h1>자주 묻는 질문</h1>
      <SupportContent load={listFaqs} request={undefined}>{(faqs) => faqs.length ? (
        <Accordion type="multiple" className="support-faqs">
          {faqs.map((faq) => <AccordionItem key={faq.id} value={String(faq.id)}>
            <AccordionTrigger>{faq.title}</AccordionTrigger>
            <AccordionContent className="support-body">{faq.content}</AccordionContent>
          </AccordionItem>)}
        </Accordion>
      ) : <EmptyMessage>등록된 질문이 없어요.</EmptyMessage>}</SupportContent>
    </main>
  )
})
