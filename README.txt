CLIPORA — VIDEO REPURPOSING MVP v0.1

Brand: Clipora
Tagline: One video. Multiple possibilities.
Design: Premium Emerald + White
Target: Mobile-first web app

WORKING IN THIS MVP
- Upload a local video file
- Read video duration and dimensions
- Configure clip duration (15/30/45/60/90 seconds)
- Choose max number of clips
- Choose 9:16, 1:1 or 16:9 output canvas
- Choose center crop or fit framing
- Automatically split source video into consecutive time-based clips
- Record each segment in browser as WebM
- Preview each clip
- Download individual clips
- Bundle generated clips into a ZIP

IMPORTANT HONEST LIMITATIONS
This is a functional browser-based MVP, not a complete production AI SaaS.
It does NOT yet include AI semantic highlight detection, transcription, subtitle generation, face tracking, silence detection, MP4 export, cloud projects, login, billing, or server-side processing.
The current automatic splitting is time-based, not AI-selected highlights.
Browser recording depends on MediaRecorder, canvas captureStream, video captureStream/audio support and available device memory. Support differs between browsers and Android devices. Start with a short test video. If audio is missing, browser captureStream audio may not be supported by that device.
WebM output is intentional for browser-native encoding. MP4 export requires a separate encoding engine or backend.
The JSZip library is loaded from jsDelivr CDN for ZIP download; individual clip download works without it.

RUN
1. Extract ZIP.
2. Open index.html in a recent Chrome browser, or deploy the folder to Cloudflare Pages.
3. Allow local video playback if browser prompts.
4. Upload a short video first and test one or two clips.

ZERO-BUDGET DEVELOPMENT STRATEGY
- Static hosting can start on Cloudflare Pages free tier.
- Local processing avoids uploading source video and avoids server GPU costs.
- AI transcription/highlight detection should be added only after selecting a genuinely free/affordable API or self-hosted processing environment.
- Do not put API secrets in app.js or frontend source.
- Do not sell unlimited AI processing on a free backend.
- Production SaaS still needs secure authentication, job queue, storage, usage metering, privacy/terms and payment integration.
- As the founder is under 18, a parent/guardian should handle contracts, business registration and payment accounts where required.
