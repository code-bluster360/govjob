import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router'
import { BookOpen, FileText, Video, ExternalLink } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import { getMaterials } from '../../api/materials.js'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import PlyrPlayer from '../../components/video/PlyrPlayer.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { youtubeIdFromUrl } from '../../lib/youtube.js'
import { Input } from '../../components/ui/inputs.jsx'

const labels = { youtube: 'ইউটিউব ক্লাস', video: 'ভিডিও', pdf: 'পিডিএফ', exam: 'পরীক্ষা', link: 'লিংক', file: 'ফাইল' }

export default function CourseMaterialsPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [video, setVideo] = useState(null)
  const query = useQuery({ queryKey: ['student-materials', user.id, id], queryFn: () => getMaterials(id), retry: false })
  const term = search.trim().toLocaleLowerCase()
  const subjects = (query.data?.subjects ?? []).map(subject => ({ ...subject, topics: subject.topics.filter(topic => !term || [subject.title, topic.title, topic.description, ...topic.materials.map(item => item.title)].some(value => value?.toLocaleLowerCase().includes(term))) })).filter(subject => subject.topics.length)
  return <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
    <Link className="text-sm font-medium text-primary-400 underline" to="/my-courses">আমার কোর্স</Link>
    <h1 className="mt-4 text-2xl font-bold sm:text-3xl">কোর্স ম্যাটেরিয়ালস</h1>
    {query.data && <p className="mt-2 text-lg text-fg-2">{query.data.course.title}</p>}
    {query.isPending && <SkeletonList rows={3} />}
    {query.isError && <ErrorState message={query.error.response?.status === 403 ? 'এই কোর্সের ম্যাটেরিয়ালস দেখতে কোর্সে ভর্তি থাকতে হবে।' : 'ম্যাটেরিয়ালস লোড করা যায়নি।'} onRetry={query.refetch} />}
    {query.isSuccess && <>
      <label className="mt-6 block space-y-2 text-sm font-medium">সাবজেক্ট, ক্লাস বা পিডিএফ খুঁজুন<Input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="নাম লিখে খুঁজুন…" /></label>
      {!subjects.length && <div className="mt-6"><EmptyState icon={BookOpen} title={term ? 'কোনো ম্যাটেরিয়াল পাওয়া যায়নি' : 'এখনো কোনো ক্লাস যোগ করা হয়নি'} ><p className="text-sm text-fg-muted">{term ? 'অন্য নাম দিয়ে খুঁজে দেখুন।' : 'ক্লাস, নোট ও পরীক্ষার লিংক এখানে পাওয়া যাবে।'}</p></EmptyState></div>}
      <div className="mt-6 space-y-8">{subjects.map(subject => <section key={subject.id}>
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold"><BookOpen className="size-5 text-primary-400" />{subject.title}</h2>
        <div className="space-y-3">{subject.topics.map(topic => <details key={topic.id} open className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <summary className="cursor-pointer text-lg font-semibold break-words">{topic.title}</summary>
          {topic.description && <p className="mt-3 whitespace-pre-wrap text-fg-2">{topic.description}</p>}
          {!topic.materials.length && <p className="mt-3 text-sm text-fg-muted">এই ক্লাসের ম্যাটেরিয়ালস শীঘ্রই যোগ করা হবে।</p>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">{topic.materials.map(item => {
            const Icon = ['youtube', 'video'].includes(item.type) ? Video : ['pdf', 'file'].includes(item.type) ? FileText : ExternalLink
            return <a onClick={event => { if (item.type === 'youtube' && youtubeIdFromUrl(item.url)) { event.preventDefault(); setVideo(item) } }} key={item.id} href={item.download_url || item.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-start gap-3 rounded-xl border border-line bg-surface-2 p-4 transition hover:border-primary-500 focus-visible:outline-2 focus-visible:outline-primary-400">
              <Icon className="mt-1 size-5 shrink-0 text-primary-400" />
              <span className="min-w-0"><span className="block text-sm text-fg-muted">{labels[item.type]}</span><span className="mt-1 block font-semibold break-words">{item.title}</span><span className="mt-2 block text-sm text-primary-400">{item.type === 'exam' ? 'পরীক্ষা দিন' : item.type === 'youtube' || item.type === 'video' ? 'ক্লাস দেখুন' : 'খুলুন'}{item.type === 'youtube' && youtubeIdFromUrl(item.url) ? '' : ' · নতুন ট্যাব'}{item.file_size ? ` · ${(item.file_size / 1048576).toFixed(1)} MB` : ''}</span></span>
            </a>
          })}</div>
        </details>)}</div>
      </section>)}</div>
    </>}
    {video && query.isSuccess && <Modal open title={video.title} size="xl" onClose={() => setVideo(null)}><PlyrPlayer youtubeId={youtubeIdFromUrl(video.url)} title={video.title} autoplay={false} /><a className="mt-3 inline-block text-sm text-primary-400 underline" href={video.url} target="_blank" rel="noopener noreferrer">ভিডিও না চললে ইউটিউবে খুলুন</a></Modal>}
  </div>
}
