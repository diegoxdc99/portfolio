export function createVideo(src: string): HTMLVideoElement {
  const video = document.createElement('video')
  video.src = src
  video.muted = true
  video.loop = true
  video.playsInline = true
  video.preload = 'auto'
  return video
}
