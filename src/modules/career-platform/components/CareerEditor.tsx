import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useHttpClient } from '@/shared/api/api-context';
import { ApiError } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/Button';
import { usePlatformCommand } from '../api/platform.api';
import { careerSchema, careerSourceUrl, codes, validCareerSource } from '../model/contracts';
import type { Career } from '../model/contracts';
import styles from './CareerEditor.module.css';

const careerDataUrl = '/api/v1/admin/career-data';
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];

function SavedImage({ path, alt }: { path: string; alt: string }) {
  const http = useHttpClient();
  const [result, setResult] = useState<{ path: string; url: string | null }>();
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    void http.get<Blob>(path, { responseType: 'blob', signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!(data instanceof Blob) || data.type !== 'image/webp' || !data.size) throw new Error('Invalid career image');
      url = URL.createObjectURL(data);
      setResult({ path, url });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ path, url: null });
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [http, path]);
  if (result?.path !== path) return <p role="status">Đang tải ảnh đã lưu…</p>;
  return result.url ? <img className={styles.cover} src={result.url} alt={alt} /> : <p>Chưa tải được ảnh đã lưu.</p>;
}

export function CareerEditor({ initial, skills, reload, loading, onSaved }: {
  initial: Career | null;
  skills: { id: string; name: string }[];
  reload?: () => void;
  loading: boolean;
  onSaved(career: Career): void;
}) {
  const http = useHttpClient();
  const [baseline] = useState(initial);
  const [saved, setSaved] = useState(baseline);
  const [sourceKind, setSourceKind] = useState(baseline?.sourceKind ?? 'internal');
  const [requirements, setRequirements] = useState(baseline?.skills.map(skill => skill.skillId) ?? []);
  const [validation, setValidation] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkingDraft, setCheckingDraft] = useState(false);
  const draftId = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const imageForm = useRef<HTMLFormElement>(null);
  const command = usePlatformCommand<Career>();
  const targetUrl = saved ? `${careerDataUrl}/${encodeURIComponent(saved.id)}` : careerDataUrl;
  const conflict = command.error instanceof ApiError && command.error.status === 409;
  const unknown = command.error instanceof ApiError && command.error.outcomeUnknown;
  const busy = command.isPending || loading || checkingDraft;
  useEffect(() => { heading.current?.focus(); }, []);

  async function saveContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation(null);
    setNotice(null);
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    const tasks = value('tasks').split('\n').map(line => line.trim()).filter(Boolean);
    const sourceUrl = value('sourceUrl') || null;
    const sourceVersion = value('sourceVersion');
    if (!value('title') || !value('description') || !sourceVersion) {
      setValidation('Nhập tên, mô tả và tên nguồn của nghề.');
      return;
    }
    if (!careerSourceUrl.safeParse(sourceUrl).success || !validCareerSource({ sourceKind, sourceVersion, sourceUrl })) {
      setValidation('Nhập đường dẫn HTTPS hợp lệ cho nguồn tham khảo.');
      return;
    }
    if (tasks.length > 50 || tasks.some(task => task.length > 1000)) {
      setValidation('Nhập tối đa 50 công việc, mỗi dòng tối đa 1.000 ký tự.');
      return;
    }
    const id = saved ? saved.id : draftId.current ??= crypto.randomUUID();
    const body = {
      ...(saved ? { revision: saved.revision } : { draftId: id }),
      title: value('title'), description: value('description'), tasks,
      education: value('education') || null, sourceKind, sourceVersion, sourceUrl,
      riasec: Object.fromEntries(codes.map(code => [code, Number(value(code))])),
      skills: requirements.map(skillId => ({
        skillId, importance: Number(value(`importance-${skillId}`)), level: Number(value(`level-${skillId}`)),
      })),
    };
    try {
      const career = await command.mutateAsync({ method: saved ? 'patch' : 'post', url: targetUrl, body, schema: careerSchema.refine(item => item.id === id) });
      setSaved(career);
      setNotice(saved ? 'Đã lưu nội dung.' : 'Đã tạo nghề nháp. Bạn có thể thêm ảnh hoặc xuất bản từ danh sách.');
      onSaved(career);
    } catch {
      // The mutation state keeps the form and exposes the failure.
    }
  }

  async function checkCreatedDraft() {
    if (!draftId.current || busy) return;
    setCheckingDraft(true);
    setValidation(null);
    setNotice(null);
    try {
      const id = draftId.current;
      const response = await http.get<{ data?: unknown }>(`${careerDataUrl}/${encodeURIComponent(id)}`);
      const career = careerSchema.parse(response.data?.data);
      if (career.id !== id) throw new Error('Unexpected career ID');
      setSaved(career);
      onSaved(career);
      command.reset();
      setNotice('Đã tìm thấy nghề nháp đã lưu.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        command.reset();
        setNotice('Chưa thấy nghề nháp. Bạn có thể lưu lại.');
      } else {
        setValidation('Chưa kiểm tra được nghề nháp. Hãy thử kiểm tra lại.');
      }
    } finally {
      setCheckingDraft(false);
    }
  }

  async function saveImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!saved) return;
    const form = new FormData(event.currentTarget);
    const image = form.get('image');
    const alt = String(form.get('alt') ?? '').trim();
    setNotice(null);
    if (!(image instanceof File) || !imageTypes.includes(image.type) || !image.size || image.size > 5 * 1024 * 1024 || !alt) {
      setValidation('Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB và nhập mô tả ảnh.');
      return;
    }
    setValidation(null);
    form.set('revision', String(saved.revision));
    form.set('alt', alt);
    try {
      const career = await command.mutateAsync({ method: 'put', url: `${targetUrl}/image`, body: form, schema: careerSchema });
      setSaved(career);
      setNotice('Đã lưu ảnh nghề.');
      const input = imageForm.current?.elements.namedItem('image');
      if (input instanceof HTMLInputElement) input.value = '';
    } catch {
      // The selected file stays available while the editor is open.
    }
  }

  async function removeImage() {
    if (!saved) return;
    setNotice(null);
    setValidation(null);
    try {
      const career = await command.mutateAsync({ method: 'delete', url: `${targetUrl}/image?revision=${saved.revision}`, body: undefined, schema: careerSchema });
      setSaved(career);
      imageForm.current?.reset();
      setNotice('Đã xóa ảnh nghề.');
    } catch {
      // Keep showing the previous image until the deletion is confirmed.
    }
  }

  return <div className={styles.editor}>
    <h1 ref={heading} tabIndex={-1}>{saved ? `Chỉnh sửa ${saved.title}` : 'Tạo nghề nháp'}</h1>
    {saved && <p>{saved.active ? 'Đang xuất bản' : 'Chưa xuất bản'} · Phiên bản {saved.revision}</p>}
    {validation && <p className="adm-alert" role="alert">{validation}</p>}
    {command.error && <p className="adm-alert" role="alert">{conflict
      ? saved
        ? 'Nghề đã được cập nhật. Tải bản mới để tiếp tục. Bản đang nhập sẽ được thay thế.'
        : 'Nghề nháp có thể đã được lưu. Kiểm tra trước khi lưu lại.'
      : unknown
        ? 'Chưa xác nhận kết quả lưu. Kiểm tra bản đã lưu trước khi thử lại.'
        : `Chưa lưu được. ${command.error.message} Dữ liệu đang nhập vẫn còn.`}</p>}
    {(conflict || unknown) && !saved && <Button variant="secondary" disabled={busy} onClick={() => void checkCreatedDraft()}>Kiểm tra nghề nháp</Button>}
    {(conflict || unknown) && reload && <Button variant="secondary" disabled={busy} onClick={reload}>Tải bản mới</Button>}
    {notice && <p className="adm-success" role="status">{notice}</p>}
    <form className="adm-card" onSubmit={saveContent}>
      <fieldset className={styles.fields} disabled={busy || conflict || unknown}>
        <legend>Thông tin nghề</legend>
        <label>Tên nghề<input name="title" maxLength={200} required defaultValue={baseline?.title} /></label>
        <label>Mô tả công việc<textarea name="description" rows={4} maxLength={10000} required defaultValue={baseline?.description} /></label>
        <label>Công việc thường gặp <span>Mỗi công việc một dòng</span><textarea name="tasks" rows={4} defaultValue={baseline?.tasks.join('\n')} /></label>
        <label>Đào tạo và bằng cấp<textarea name="education" rows={3} maxLength={5000} defaultValue={baseline?.education ?? ''} /></label>
        <div className={styles.row}>
          <label>Loại nguồn<select value={sourceKind} onChange={event => setSourceKind(event.target.value === 'internal' ? 'internal' : 'external')}>
            <option value="internal">Biên tập nội bộ</option><option value="external">Nguồn tham khảo</option>
          </select></label>
          <label>Tên và phiên bản nguồn<input name="sourceVersion" required maxLength={200} defaultValue={baseline?.sourceVersion} /></label>
        </div>
        <label>Đường dẫn nguồn<input type="url" name="sourceUrl" maxLength={2000} required={sourceKind === 'external'} defaultValue={baseline?.sourceUrl ?? ''} /></label>
        <fieldset className={styles.group}>
          <legend>Điểm RIASEC của nghề (0–7)</legend>
          <div className={styles.scores}>{codes.map((code, i) => <label key={code}>
            {code} · {['Thực tế', 'Nghiên cứu', 'Nghệ thuật', 'Xã hội', 'Quản lý', 'Nghiệp vụ'][i]}
            <input name={code} type="number" min={0} max={7} step="any" required defaultValue={baseline?.riasec[code]} />
          </label>)}</div>
        </fieldset>
        <fieldset className={styles.group}>
          <legend>Kỹ năng yêu cầu</legend>
          <label>Thêm kỹ năng<select value="" onChange={event => {
            if (event.target.value) setRequirements([...requirements, event.target.value]);
          }}>
            <option value="">Chọn kỹ năng</option>
            {skills.filter(skill => !requirements.includes(skill.id)).map(skill => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
          </select></label>
          {requirements.map(id => {
            const original = baseline?.skills.find(skill => skill.skillId === id);
            const name = skills.find(skill => skill.id === id)?.name ?? original?.skill.name ?? id;
            return <fieldset className={styles.group} key={id}><legend>{name}</legend>
              <div className={styles.row}>
                <label>Mức yêu cầu /5<input name={`level-${id}`} type="number" min={0} max={5} step="any" required defaultValue={original?.level} /></label>
                <label>Tầm quan trọng /5<input name={`importance-${id}`} type="number" min={0} max={5} step="any" required defaultValue={original?.importance} /></label>
              </div>
              <Button variant="secondary" onClick={() => setRequirements(requirements.filter(skillId => skillId !== id))} aria-label={`Bỏ kỹ năng ${name}`}>Bỏ kỹ năng</Button>
            </fieldset>;
          })}
        </fieldset>
        <div><Button type="submit">{busy ? 'Đang lưu…' : saved ? 'Lưu nội dung' : 'Lưu nghề nháp'}</Button></div>
      </fieldset>
    </form>
    {saved && <form ref={imageForm} className="adm-card" onSubmit={saveImage}>
      <fieldset className={styles.fields} disabled={busy || conflict || unknown}>
        <legend>Ảnh nghề</legend>
        {saved.imageUrl ? <SavedImage path={saved.imageUrl} alt={saved.imageAlt ?? saved.title} /> : <p>Chưa có ảnh nghề.</p>}
        <label>Ảnh JPG, PNG hoặc WebP, tối đa 5 MB<input name="image" type="file" accept={imageTypes.join(',')} required /></label>
        <label>Mô tả ảnh<input name="alt" required maxLength={240} defaultValue={saved.imageAlt ?? ''} /></label>
        <div className="adm-actions">
          <Button type="submit">Lưu ảnh</Button>
          {saved.imageUrl && <Button variant="secondary" onClick={() => void removeImage()}>Xóa ảnh</Button>}
        </div>
      </fieldset>
    </form>}
  </div>;
}
