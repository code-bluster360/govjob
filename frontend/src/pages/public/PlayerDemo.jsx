import PlyrPlayer from '../../components/video/PlyrPlayer.jsx'

export default function PlayerDemo() {
  return <main className="min-h-dvh bg-bg px-4 py-10 text-fg">
    <div className="mx-auto max-w-4xl">
      <p className="text-sm font-semibold text-primary-400">GOVJOB · PLAYER SAMPLE</p>
      <h1 className="mt-3 text-3xl font-bold">YouTube + Plyr controls</h1>
      <p className="mt-3 mb-6 text-fg-2">Use the gear inside the video to choose YouTube quality. The toolbar below provides Plyr playback, volume, speed and fullscreen controls.</p>
      <PlyrPlayer youtubeId="M7lc1UVf-VE" title="YouTube Developers — combined controls sample" autoplay={false} />
      <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-4"><h2 className="font-semibold">Inside the video: YouTube</h2><p className="mt-2 text-fg-muted">Settings → Quality → choose an available resolution. YouTube controls which options are available.</p></section>
        <section className="rounded-xl border border-line bg-surface p-4"><h2 className="font-semibold">Below the video: Plyr</h2><p className="mt-2 text-fg-muted">Play, pause, seek, volume, speed and fullscreen. Both toolbars control the same video.</p></section>
      </div>
      <p className="mt-4 text-sm text-fg-muted">This combined layout is used for free classes and enrolled course materials throughout GovJob.</p>
    </div>
  </main>
}
