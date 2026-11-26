import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowDown, ArrowUp, Check, Clapperboard, Download, Image as ImageIcon, Loader2, Play, Sparkles, Volume2 } from 'lucide-react';
import { Lesson } from '@/types/lesson';
import { VideoDraft, VideoScene } from '@/types/video';
import { db } from '@/database/db';
import { Button } from '@/components/ui/button';
import { generateAiIllustrations, getOrCreateClientSessionId, getStoredAccessCode, setStoredAccessCode } from '@/features/ai-quiz-generator/aiQuizApiClient';
import { downloadVideo, renderVideo } from '@/services/videoService';

function lessonSource(lesson: Lesson): string {
  return [
    `${lesson.number}: ${lesson.title}`,
    lesson.scripture && `Lời Chúa: ${lesson.scripture} ${lesson.scriptureReference}`,
    ...lesson.keyPoints.map((point) => `Ý chính: ${point}`),
    ...lesson.qa.map((qa) => `${qa.number}. H. ${qa.question}\nT. ${qa.answer}`),
    lesson.poem && `Thơ: ${lesson.poem}`,
    lesson.prayer && `Cầu nguyện: ${lesson.prayer}`,
    lesson.practice && `Thực hành: ${lesson.practice}`,
  ].filter(Boolean).join('\n');
}

function initialDraft(lesson: Lesson): VideoDraft {
  return {
    lessonId: lesson.id, lessonVersion: lesson.updatedAt,
    title: `Video bài ${lesson.number}: ${lesson.title}`,
    scenes: [], voice: 'vi-VN-HoaiMyNeural', style: 'bright',
    updatedAt: new Date().toISOString(),
  };
}

async function postAi(path: string, payload: unknown, accessCode: string): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-ai-access-code': accessCode, 'x-client-session-id': getOrCreateClientSessionId() },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Không kết nối được máy chủ AI. Hãy kiểm tra kết nối rồi thử lại.');
  }
  const body = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : `Máy chủ trả lỗi HTTP ${response.status}.`);
  return body;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được tệp.'));
    reader.readAsDataURL(file);
  });
}

interface Props { lesson: Lesson; onBack: () => void }

export const VideoLessonPage: React.FC<Props> = ({ lesson, onBack }) => {
  const [draft, setDraft] = useState<VideoDraft>(() => initialDraft(lesson));
  const [sceneCount, setSceneCount] = useState(5);
  const [activeScene, setActiveScene] = useState(0);
  const [accessCode, setAccessCode] = useState(getStoredAccessCode());
  const [busy, setBusy] = useState<'script' | 'image' | 'voice' | 'export' | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [ready, setReady] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoResult, setVideoResult] = useState<{ blob: Blob; extension: string } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const exportController = useRef<AbortController | null>(null);
  const imageUploadRef = useRef<HTMLInputElement>(null);
  const audioUploadRef = useRef<HTMLInputElement>(null);
  const sourceText = lessonSource(lesson);
  const current = draft.scenes[activeScene];
  const outdated = draft.lessonVersion !== lesson.updatedAt;
  const approvedCount = draft.scenes.filter((scene) => scene.approved).length;

  useEffect(() => {
    let mounted = true;
    void db.kvStore.get(`video-draft:${lesson.id}`).then((record) => {
      if (mounted && record?.value && typeof record.value === 'object') {
        const stored = record.value as VideoDraft;
        if (stored.lessonId === lesson.id && Array.isArray(stored.scenes)) setDraft(stored);
      }
    }).catch(() => setError('Không mở được bản nháp video.'))
      .finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; audioRef.current?.pause(); window.speechSynthesis?.cancel(); };
  }, [lesson.id]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      void db.kvStore.put({ key: `video-draft:${lesson.id}`, value: draft, updatedAt: new Date().toISOString() })
        .catch(() => setError('Không lưu được bản nháp video.'));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [draft, lesson.id, ready]);

  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);

  useEffect(() => {
    if (busy !== 'export') return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  const updateScene = (index: number, patch: Partial<VideoScene>, resetApproval = true) => {
    setDraft((previous) => ({ ...previous, scenes: previous.scenes.map((scene, at) => at === index
      ? { ...scene, ...patch, approved: resetApproval ? false : (patch.approved ?? scene.approved) } : scene) }));
  };

  const createScript = async () => {
    if (draft.scenes.length && !window.confirm('Viết lại kịch bản sẽ thay toàn bộ các cảnh và âm thanh trong bản nháp này. Tiếp tục?')) return;
    if (sourceText.length < 80 || sourceText.length > 12000) {
      setError('Bài học cần 80–12.000 ký tự nội dung để tạo video. Hãy bổ sung Lời Chúa, ý chính hoặc hỏi đáp.');
      return;
    }
    setBusy('script'); setError(''); setInfo('');
    try {
      const result = await postAi('/api/ai/video-script', {
        lesson: { id: lesson.id, title: lesson.title, text: sourceText }, sceneCount, style: draft.style,
      }, accessCode);
      if (!Array.isArray(result.scenes) || result.scenes.length !== sceneCount) throw new Error('AI chưa tạo đủ cảnh.');
      const scenes: VideoScene[] = result.scenes.map((value, index) => {
        const item = value as Omit<VideoScene, 'id' | 'durationSec' | 'approved'>;
        return { ...item, id: crypto.randomUUID(), durationSec: Math.max(8, Math.min(35, Math.ceil(item.narration.length / 12))), approved: false };
      });
      setDraft((previous) => ({ ...previous, lessonVersion: lesson.updatedAt, scenes, updatedAt: new Date().toISOString() }));
      setActiveScene(0);
      setInfo('Đã tạo kịch bản. Hãy đọc và duyệt từng cảnh trước khi xuất.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Không tạo được kịch bản.'); }
    finally { setBusy(null); }
  };

  const makeImages = async (indices: number[]) => {
    if (!indices.length) return;
    setBusy('image'); setError(''); setProgress(0);
    try {
      const originalImages = new Map(indices.map((index) => [draft.scenes[index].id, draft.scenes[index].imageDataUrl || '']));
      const results = await generateAiIllustrations({
        items: indices.map((index) => ({ id: draft.scenes[index].id, title: draft.scenes[index].title,
          content: `${draft.scenes[index].visualPrompt}. ${draft.scenes[index].narration}`.slice(0, 600), style: draft.style })),
        accessCode,
        onProgress: (done, total) => setProgress(Math.round(done / total * 100)),
      });
      const byId = new Map(results.filter((item) => item.imageDataUrl).map((item) => [item.id, item.imageDataUrl]));
      setDraft((previous) => ({ ...previous, scenes: previous.scenes.map((scene) => byId.has(scene.id) && (scene.imageDataUrl || '') === originalImages.get(scene.id)
        ? { ...scene, imageDataUrl: byId.get(scene.id), approved: false } : scene) }));
      setInfo(`Đã tạo ${byId.size} hình minh họa. Hãy xem lại từng cảnh.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Không tạo được hình minh họa.'); }
    finally { setBusy(null); setProgress(0); }
  };

  const makeNarration = async (indices: number[]) => {
    if (!indices.length) return;
    setBusy('voice'); setError(''); setProgress(0);
    try {
      for (const [order, index] of indices.entries()) {
        const scene = draft.scenes[index];
        const result = await postAi('/api/ai/narration', { text: scene.narration, voice: draft.voice }, accessCode);
        if (typeof result.audioDataUrl !== 'string') throw new Error('Giọng đọc trả về không hợp lệ.');
        setDraft((previous) => ({ ...previous, scenes: previous.scenes.map((item) => item.id === scene.id && item.narration === scene.narration
          ? { ...item, audioDataUrl: result.audioDataUrl as string, approved: false } : item) }));
        setProgress(Math.round((order + 1) / indices.length * 100));
      }
      setInfo('Đã tạo lời đọc. Hãy nghe thử từng cảnh trước khi xuất.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Không tạo được lời đọc.'); }
    finally { setBusy(null); setProgress(0); }
  };

  const previewScene = (index: number) => {
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    const scene = draft.scenes[index];
    if (scene.audioDataUrl) {
      const audio = new Audio(scene.audioDataUrl);
      audioRef.current = audio;
      void audio.play().catch(() => setError('Không phát được tệp âm thanh của cảnh.'));
    } else if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(scene.narration);
      utterance.lang = 'vi-VN'; utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
      setInfo('Đang nghe bằng giọng của trình duyệt. Muốn lời đọc có trong video xuất ra, hãy tạo giọng AI hoặc tải âm thanh riêng.');
    } else setError('Trình duyệt này chưa hỗ trợ nghe thử bằng giọng đọc.');
  };

  const exportDraft = async () => {
    if (!draft.scenes.length || busy) return;
    if (outdated) { setError('Bài nguồn đã thay đổi. Hãy tạo lại kịch bản từ bài học mới.'); return; }
    if (approvedCount !== draft.scenes.length) { setError('Hãy duyệt tất cả cảnh trước khi xuất video.'); return; }
    setBusy('export'); setError(''); setInfo('Đang ghi video theo thời gian thực. Hãy giữ tab này mở.'); setProgress(0);
    try {
      const controller = new AbortController();
      exportController.current = controller;
      const result = await renderVideo(draft, setProgress, controller.signal);
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoResult(result);
      setVideoUrl(URL.createObjectURL(result.blob));
      downloadVideo(result.blob, draft.title, result.extension);
      setInfo(`Đã xuất video ${result.extension.toUpperCase()}. Có thể xem lại bên dưới.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Không xuất được video.'); }
    finally { exportController.current = null; setBusy(null); setProgress(0); }
  };

  const uploadToScene = async (file: File | undefined, kind: 'image' | 'audio') => {
    if (!file || !current) return;
    if (file.size > 2_500_000) { setError('Tệp phải nhỏ hơn 2,5 MB để lưu cùng bản nháp.'); return; }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      updateScene(activeScene, kind === 'image' ? { imageDataUrl: dataUrl } : { audioDataUrl: dataUrl });
      setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Không đọc được tệp.'); }
  };

  return <div className="min-h-screen bg-[#FFF9EE] text-[#3D2C1E]"><main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
    <Button type="button" variant="outline" disabled={busy === 'export'} onClick={onBack}><ArrowLeft className="w-4 h-4" /> Thư viện bài học</Button>
    <div><h1 className="sb-h1 flex items-center gap-2"><Clapperboard className="w-7 h-7" /> AI tạo video bài học</h1><p className="text-sm text-[#7A6352] mt-1">Tạo phim kể chuyện có cảnh minh họa chuyển động, lời đọc và phụ đề từ bài nguồn.</p></div>
    <details className="sb-card p-4 text-sm"><summary className="cursor-pointer font-semibold">Cách sử dụng</summary><ol className="list-decimal pl-5 mt-2 space-y-1 text-[#5B4636]"><li>Chọn số cảnh và nhấn “AI viết kịch bản”.</li><li>Đọc, sửa lời kể và phụ đề; tạo hoặc tải ảnh, âm thanh cho từng cảnh.</li><li>Nghe thử, duyệt đủ các cảnh rồi xuất video. Giữ tab mở trong lúc ghi.</li><li>Để có giọng AI tiếng Việt trong video, cấu hình Azure Speech theo hướng dẫn ở cuối trang. Nếu không, video xuất ra có hình và phụ đề.</li></ol></details>
    {error && <p role="alert" className="rounded-xl border border-[#DDA8B1] bg-[#F9E2E4] p-3 text-sm text-[#7A222E]">{error}</p>}
    {info && <p role="status" className="rounded-xl border border-[#A7C192] bg-[#EDF5E8] p-3 text-sm text-[#284A24]">{info}</p>}
    {outdated && <p className="rounded-xl border border-[#DFC06B] bg-[#FFF4D9] p-3 text-sm">Bài nguồn đã thay đổi sau khi tạo bản nháp video. Hãy tạo lại kịch bản trước khi xuất.</p>}
    <section className="sb-card p-5 space-y-4"><h2 className="sb-h2">1. Thiết lập video</h2><p className="text-sm">Nguồn: <strong>{lesson.number}: {lesson.title}</strong></p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="text-sm font-semibold">Tên video<input className="sb-input mt-1" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
        <label className="text-sm font-semibold">Số cảnh<select className="sb-input mt-1" value={sceneCount} onChange={(event) => setSceneCount(Number(event.target.value))}>{[3,4,5,6,7,8].map((count) => <option key={count} value={count}>{count} cảnh</option>)}</select></label>
        <label className="text-sm font-semibold">Phong cách<select className="sb-input mt-1" value={draft.style} onChange={(event) => setDraft({ ...draft, style: event.target.value as VideoDraft['style'] })}><option value="bright">Tươi sáng</option><option value="calm">Dịu nhẹ</option><option value="simple">Tối giản</option></select></label>
        <label className="text-sm font-semibold">Giọng đọc AI<select className="sb-input mt-1" value={draft.voice} onChange={(event) => setDraft({ ...draft, voice: event.target.value as VideoDraft['voice'], scenes: draft.scenes.map((scene) => ({ ...scene, audioDataUrl: undefined, approved: false })) })}><option value="vi-VN-HoaiMyNeural">Nữ · Hoài My</option><option value="vi-VN-NamMinhNeural">Nam · Nam Minh</option></select></label>
      </div>
      <label className="block max-w-sm text-sm font-semibold">Mã truy cập AI (nếu có)<input type="password" className="sb-input mt-1" value={accessCode} onChange={(event) => { setAccessCode(event.target.value); setStoredAccessCode(event.target.value); }} /></label>
      <Button type="button" variant="default" disabled={Boolean(busy)} onClick={() => void createScript()}><Sparkles className="w-4 h-4" /> {busy === 'script' ? 'Đang viết…' : draft.scenes.length ? 'AI viết lại kịch bản' : 'AI viết kịch bản'}</Button>
      {draft.scenes.length > 0 && <p className="text-xs text-[#7A6352]">Viết lại kịch bản sẽ thay các cảnh hiện tại. Bản nháp được tự lưu trong trình duyệt.</p>}
    </section>

    {draft.scenes.length > 0 && <section className="sb-card p-5 space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="sb-h2">2. Duyệt từng cảnh</h2><p className="text-sm text-[#7A6352]">Đã duyệt {approvedCount}/{draft.scenes.length} cảnh · khoảng {Math.round(draft.scenes.reduce((sum, scene) => sum + scene.durationSec, 0) / 60 * 10) / 10} phút</p></div><div className="flex gap-2 flex-wrap"><Button type="button" variant="outline" size="sm" disabled={Boolean(busy)} onClick={() => void makeImages(draft.scenes.map((_, index) => index))}><ImageIcon className="w-4 h-4" /> AI vẽ tất cả cảnh</Button><Button type="button" variant="outline" size="sm" disabled={Boolean(busy)} onClick={() => void makeNarration(draft.scenes.map((_, index) => index))}><Volume2 className="w-4 h-4" /> Tạo lời đọc tất cả</Button></div></div>
      {busy && busy !== 'script' && <p role="status" className="flex items-center gap-2 text-sm text-[#5B4636]"><Loader2 className="w-4 h-4 animate-spin" /> {busy === 'image' ? 'Đang vẽ ảnh' : busy === 'voice' ? 'Đang tạo giọng đọc' : 'Đang xuất video'} {progress}%</p>}
      <div className="flex gap-2 overflow-x-auto pb-2">{draft.scenes.map((scene, index) => <button key={scene.id} type="button" onClick={() => setActiveScene(index)} className={`shrink-0 rounded-xl border px-3 py-2 text-sm font-semibold ${index === activeScene ? 'bg-[#5B4636] text-white' : 'bg-white text-[#5B4636]'}`}>{scene.approved ? '✓ ' : ''}Cảnh {index + 1}</button>)}</div>
      {current && <div className="grid lg:grid-cols-2 gap-5"><div className="space-y-3">
        <label className="block text-sm font-semibold">Tiêu đề cảnh<input className="sb-input mt-1" maxLength={80} value={current.title} onChange={(event) => updateScene(activeScene, { title: event.target.value })} /></label>
        <label className="block text-sm font-semibold">Lời kể<textarea className="sb-input mt-1" rows={5} maxLength={600} value={current.narration} onChange={(event) => updateScene(activeScene, { narration: event.target.value, audioDataUrl: undefined })} /></label>
        <label className="block text-sm font-semibold">Phụ đề trên màn hình<input className="sb-input mt-1" maxLength={150} value={current.caption} onChange={(event) => updateScene(activeScene, { caption: event.target.value })} /></label>
        <label className="block text-sm font-semibold">Mô tả hình minh họa<textarea className="sb-input mt-1" rows={2} maxLength={300} value={current.visualPrompt} onChange={(event) => updateScene(activeScene, { visualPrompt: event.target.value })} /></label>
        <label className="block text-sm font-semibold">Thời lượng tối thiểu (giây)<input className="sb-input mt-1" type="number" min={5} max={45} value={current.durationSec} onChange={(event) => updateScene(activeScene, { durationSec: Math.max(5, Math.min(45, Number(event.target.value) || 5)) }, false)} /></label>
        <p className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-3 text-xs"><strong>Câu nguồn:</strong> “{current.sourceExcerpt}” {current.needsReview && <span className="text-[#A63434]">· Cảnh này dùng lời nguồn dự phòng; cần xem kỹ.</span>}</p>
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" disabled={Boolean(busy)} onClick={() => void makeImages([activeScene])}><ImageIcon className="w-4 h-4" /> AI vẽ lại cảnh</Button><Button type="button" variant="outline" size="sm" disabled={Boolean(busy)} onClick={() => void makeNarration([activeScene])}><Volume2 className="w-4 h-4" /> Tạo giọng đọc</Button><Button type="button" variant="outline" size="sm" onClick={() => imageUploadRef.current?.click()}>Tải ảnh riêng</Button><Button type="button" variant="outline" size="sm" onClick={() => audioUploadRef.current?.click()}>Tải âm thanh riêng</Button></div>
        <input ref={imageUploadRef} hidden type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(event) => { void uploadToScene(event.target.files?.[0], 'image'); event.target.value = ''; }} />
        <input ref={audioUploadRef} hidden type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4" onChange={(event) => { void uploadToScene(event.target.files?.[0], 'audio'); event.target.value = ''; }} />
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" disabled={activeScene === 0} onClick={() => { const scenes = [...draft.scenes]; [scenes[activeScene - 1], scenes[activeScene]] = [scenes[activeScene], scenes[activeScene - 1]]; setDraft({ ...draft, scenes }); setActiveScene(activeScene - 1); }}><ArrowUp className="w-3.5 h-3.5" /> Lên trước</Button><Button type="button" variant="outline" size="sm" disabled={activeScene === draft.scenes.length - 1} onClick={() => { const scenes = [...draft.scenes]; [scenes[activeScene + 1], scenes[activeScene]] = [scenes[activeScene], scenes[activeScene + 1]]; setDraft({ ...draft, scenes }); setActiveScene(activeScene + 1); }}><ArrowDown className="w-3.5 h-3.5" /> Xuống sau</Button></div>
        <Button type="button" variant={current.approved ? 'outline' : 'default'} onClick={() => updateScene(activeScene, { approved: !current.approved, needsReview: false }, false)}><Check className="w-4 h-4" /> {current.approved ? 'Bỏ duyệt cảnh' : 'Đã kiểm tra và duyệt cảnh này'}</Button>
      </div><div className="space-y-3"><div className="relative aspect-video overflow-hidden rounded-2xl border border-[#DECBB2] bg-[#EAEFF1]"><div className="absolute inset-0 bg-gradient-to-br from-[#DCEFF8] to-[#FFF4DA]" />{current.imageDataUrl ? <img src={current.imageDataUrl} alt={current.visualPrompt} className="absolute inset-0 w-full h-full object-cover animate-video-pan" /> : <div className="absolute inset-0 flex items-center justify-center text-6xl text-[#9A7438]">✦</div>}<div className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold">Cảnh {activeScene + 1}/{draft.scenes.length}</div><div className="absolute right-4 top-4 max-w-[40%] rounded-xl bg-white/90 p-3 text-sm font-bold">{current.title}</div><div className="absolute bottom-4 inset-x-4 rounded-xl bg-[#25302D]/90 p-3 text-center text-sm sm:text-lg font-semibold text-white">{current.caption}</div></div><div className="flex flex-wrap items-center gap-2"><Button type="button" variant="gold" onClick={() => previewScene(activeScene)}><Play className="w-4 h-4" /> Nghe thử cảnh</Button><span className="text-xs text-[#7A6352]">{current.audioDataUrl ? 'Âm thanh này sẽ có trong video.' : 'Chưa có âm thanh xuất; bản xem thử dùng giọng trình duyệt.'}</span></div></div></div>}
    </section>}

    {draft.scenes.length > 0 && <section className="sb-card p-5 space-y-3"><h2 className="sb-h2">3. Xuất video</h2><p className="text-sm text-[#5B4636]">Video 1280×720, có chuyển động nhẹ và phụ đề. Âm thanh chỉ có ở các cảnh đã tạo giọng AI hoặc tải tệp âm thanh.</p><p className="text-xs text-[#7A6352]">Đã có âm thanh {draft.scenes.filter((scene) => scene.audioDataUrl).length}/{draft.scenes.length} cảnh. Việc xuất video diễn ra theo thời gian thực; giữ tab này mở đến khi hoàn tất.</p><div className="flex gap-2"><Button type="button" variant="default" size="lg" disabled={Boolean(busy) || outdated || approvedCount !== draft.scenes.length} onClick={() => void exportDraft()}><Download className="w-4 h-4" /> {busy === 'export' ? `Đang xuất ${progress}%` : 'Xuất video bài học'}</Button>{busy === 'export' && <Button type="button" variant="outline" onClick={() => exportController.current?.abort()}>Hủy xuất</Button>}</div>{videoUrl && <div className="space-y-2"><video src={videoUrl} controls className="w-full max-w-2xl rounded-xl" /><Button type="button" variant="outline" onClick={() => videoResult && downloadVideo(videoResult.blob, draft.title, videoResult.extension)}>Tải lại video</Button></div>}</section>}
    <p className="text-xs text-[#7A6352] pb-6">Giọng AI tiếng Việt cần biến môi trường AZURE_SPEECH_KEY và AZURE_SPEECH_REGION trên máy chủ. Không cần cấu hình này nếu bạn dùng âm thanh riêng hoặc xuất video chỉ có phụ đề.</p>
  </main></div>;
};
