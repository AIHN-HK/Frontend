import { useEffect, useId, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { useSearchParams, Link } from "react-router";
import { useSession } from "@/shared/session/session";
import { Button } from "antd";
import { paths } from "@/routes/paths";
import { usePlatformCommand, usePlatformQuery } from "../api/platform.api";
import { careerIdPattern, careerSchema, catalogSchema, profileSchema, skillSchema } from "../model/contracts";
import type { CareerProfile } from "../model/contracts";
import { CommandState, ReadState } from "./PlatformUI";

function normalizeVi(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = normalizeVi(query.trim());
  if (!q) return <>{text}</>;
  const norm = normalizeVi(text);
  const idx = norm.indexOf(q);
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <strong>{text.slice(idx, idx + q.length)}</strong>
      {text.slice(idx + q.length)}
    </>
  );
}

export function CareerProfilePanel() {
  const profile = usePlatformQuery(
      "profile",
      "/api/v1/career/profile",
      profileSchema,
      true,
    ),
    skills = usePlatformQuery(
      "skills",
      "/api/v1/careers/skills",
      z.array(skillSchema),
    );
  return (
    <section className="career-platform" aria-label="Kỹ năng và mục tiêu">
      <h2>Điều bạn đang có và muốn thử</h2>
      <p>
        Tự đánh giá từ 0 đến 5: 0 là chưa làm, 5 là tự làm và hướng dẫn được. Chưa rõ thì để trống. Đây là góc nhìn của bạn, chưa phải bài đo năng lực.
      </p>
      <ReadState
        pending={profile.isPending || skills.isPending}
        error={profile.isError || skills.isError}
        retry={() => {
          void profile.refetch();
          void skills.refetch();
        }}
      />
      {profile.data && skills.data && (
        <ProfileForm
          key={profile.data.userId}
          saved={profile.data}
          skills={skills.data}
        />
      )}
    </section>
  );
}
function ProfileForm({
  saved,
  skills,
}: {
  saved: CareerProfile;
  skills: { id: string; name: string }[];
}) {
  const current = useSession(),
    [params, setParams] = useSearchParams(),
    command = usePlatformCommand<CareerProfile>();
  const formRef = useRef<HTMLFormElement>(null);
  const storageKey = `aihn.career.profile.v1.${saved.userId}`;
  const [draft, setDraft] = useState(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = profileSchema.safeParse(JSON.parse(raw));
        if (
          parsed.success &&
          parsed.data.userId === saved.userId &&
          JSON.stringify(parsed.data) !== JSON.stringify(saved)
        )
          return parsed.data;
      }
    } catch {
      /* Keep an editable in-memory draft. */
    }
    const target = params.get("target");
    return {
      ...saved,
      targetCareerId:
        target && careerIdPattern.test(target)
          ? target
          : saved.targetCareerId,
    };
  });
  const [showOthers, setShowOthers] = useState(false);
  const [careerSearch, setCareerSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [comboOpen, setComboOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const comboWrapRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(careerSearch), 250);
    return () => window.clearTimeout(timer);
  }, [careerSearch]);
  const targetValid = Boolean(draft.targetCareerId && careerIdPattern.test(draft.targetCareerId));
  const selectedCareer = usePlatformQuery(
    "career-target-detail",
    targetValid ? `/api/v1/careers/${encodeURIComponent(draft.targetCareerId!)}` : "",
    careerSchema,
    false,
    targetValid,
  );
  const careerOptionsQuery = usePlatformQuery(
    "career-target-options",
    `/api/v1/careers?q=${encodeURIComponent(debouncedSearch)}&limit=50`,
    catalogSchema,
    false,
    comboOpen,
  );
  const filteredOptions = useMemo(() => {
    const items = careerOptionsQuery.data?.items ?? [];
    const q = normalizeVi(careerSearch.trim());
    return q
      ? items.filter(
          (item) => normalizeVi(item.title).includes(q) || normalizeVi(item.id).includes(q),
        )
      : items;
  }, [careerOptionsQuery.data, careerSearch]);

  useEffect(() => {
    if (!comboOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!comboWrapRef.current?.contains(event.target as Node)) {
        setComboOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [comboOpen]);

  const requestedTarget = params.get("target");
  const hasRequestedTarget = Boolean(requestedTarget && careerIdPattern.test(requestedTarget));
  useEffect(() => {
    if (!hasRequestedTarget) return;
    const node = formRef.current;
    if (!node || typeof node.scrollIntoView !== "function") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, [hasRequestedTarget, requestedTarget]);

  const inputValue = comboOpen
    ? careerSearch
    : selectedCareer.data?.title ?? draft.targetCareerId ?? "";
  useEffect(() => {
    try {
      if (JSON.stringify(draft) !== JSON.stringify(saved)) {
        sessionStorage.setItem(storageKey, JSON.stringify(draft));
      } else {
        sessionStorage.removeItem(storageKey);
      }
    } catch {
      /* Saving to the server remains explicit. */
    }
  }, [draft, saved, storageKey]);
  const stale = draft.revision !== saved.revision;
  const hasUnsavedTarget = (draft.targetCareerId ?? null) !== (saved.targetCareerId ?? null);
  const hasUnsavedChanges =
    hasUnsavedTarget || JSON.stringify(draft.skills) !== JSON.stringify(saved.skills);
  const clearTargetParam = () => {
    if (!params.has("target")) return;
    const next = new URLSearchParams(params);
    next.delete("target");
    setParams(next, { replace: true });
  };
  const nameById = new Map(skills.map((s) => [s.id, s.name]));
  const focusSkills =
    targetValid && selectedCareer.data
      ? [...selectedCareer.data.skills]
          .sort((a, b) => b.importance - a.importance || a.skillId.localeCompare(b.skillId))
          .map((s) => ({ id: s.skillId, name: nameById.get(s.skillId) ?? s.skill.name }))
      : [];
  const focusIds = new Set(focusSkills.map((s) => s.id));
  const otherSkills = skills.filter((s) => !focusIds.has(s.id));
  const hiddenRated = draft.skills.filter((s) => !focusIds.has(s.skillId)).length;
  const hasFocus = focusSkills.length > 0;
  const renderSkill = (skill: { id: string; name: string }) => (
    <label key={skill.id}>
      {skill.name}
      <select
        aria-label={`Mức ${skill.name}`}
        value={draft.skills.find((s) => s.skillId === skill.id)?.level ?? ""}
        onChange={(e) => {
          const remaining = draft.skills.filter((s) => s.skillId !== skill.id);
          setDraft({
            ...draft,
            skills:
              e.target.value === ""
                ? remaining
                : [...remaining, { skillId: skill.id, level: Number(e.target.value) }],
          });
        }}
      >
        <option value="">Chưa tự đánh giá</option>
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </label>
  );
  return (
    <form
      ref={formRef}
      className="platform-card"
      onSubmit={(event) => {
        event.preventDefault();
        if (stale || !current.user || command.isPending) return;
        void command
          .mutateAsync({
            method: "put",
            url: "/api/v1/career/profile",
            body: {
              revision: draft.revision,
              skills: draft.skills,
              interests: draft.interests,
              targetCareerId: draft.targetCareerId || null,
            },
            schema: profileSchema,
          })
          .then((updated) => {
            setDraft(updated);
            try {
              sessionStorage.removeItem(storageKey);
            } catch {
              /* No automatic replay. */
            }
            clearTargetParam();
          })
          .catch(() => {});
      }}
    >
      {stale && (
        <div role="alert">
          <p>
            Hồ sơ đã thay đổi từ lúc tạo bản nháp. Đối chiếu bản đã lưu trước khi lưu tiếp.
          </p>
          <Button  onClick={() => setDraft(saved)}>
            Dùng hồ sơ đã lưu
          </Button>
        </div>
      )}
      {!stale && hasUnsavedChanges && (
        <div className="target-unsaved-banner" role="status">
          <p>
            {hasUnsavedTarget
              ? draft.targetCareerId
                ? `Bạn đang chọn thử “${selectedCareer.data?.title ?? draft.targetCareerId}” (mới là bản nháp tạm trên trình duyệt, chưa lưu vào hệ thống).`
                : "Bạn đang bỏ chọn nghề mục tiêu (chưa lưu vào hệ thống)."
              : "Bạn có thay đổi tự đánh giá kỹ năng chưa lưu vào hệ thống."}
          </p>
          <div className="target-unsaved-actions">
            <Button type="primary" htmlType="submit" disabled={command.isPending}>
              {hasUnsavedTarget ? "Lưu mục tiêu" : "Lưu thay đổi"}
            </Button>
            <Button
              disabled={command.isPending}
              onClick={() => {
                setDraft(saved);
                try {
                  sessionStorage.removeItem(storageKey);
                } catch {
                  /* Ignore storage errors. */
                }
                clearTargetParam();
              }}
            >
              Hủy thay đổi
            </Button>
          </div>
        </div>
      )}
      {params.get('target') && careerIdPattern.test(params.get('target')!) && params.get('target') !== draft.targetCareerId && <div><p>Bạn vừa chọn nghề {params.get('target')}. Bản nháp hiện tại vẫn được giữ.</p><Button  onClick={()=>setDraft({...draft,targetCareerId:params.get('target')})}>Dùng nghề vừa chọn</Button></div>}
      <div className="target-career-box" ref={comboWrapRef}>
        <div className="target-career-header">
          <label htmlFor="target-career-select">Nghề mục tiêu</label>
          <Link className="target-career-browse" to={paths.careers}>Duyệt danh mục nghề ↗</Link>
        </div>
        <div className="target-career-combo">
          <input
            id="target-career-select"
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={comboOpen}
            aria-controls={listboxId}
            aria-activedescendant={
              comboOpen && filteredOptions[activeIndex]
                ? `${listboxId}-opt-${filteredOptions[activeIndex].id}`
                : undefined
            }
            className={draft.targetCareerId && !comboOpen ? "target-career-input has-value" : "target-career-input"}
            value={inputValue}
            placeholder="Gõ để tìm nghề, ví dụ: Kỹ sư phần mềm"
            onFocus={() => {
              setCareerSearch("");
              setActiveIndex(0);
              setComboOpen(true);
            }}
            onChange={(event) => {
              setCareerSearch(event.target.value);
              setActiveIndex(0);
              setComboOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setComboOpen(true);
                setActiveIndex((prev) =>
                  filteredOptions.length ? (prev + 1) % filteredOptions.length : 0,
                );
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setComboOpen(true);
                setActiveIndex((prev) =>
                  filteredOptions.length
                    ? (prev - 1 + filteredOptions.length) % filteredOptions.length
                    : 0,
                );
              } else if (event.key === "Enter" && comboOpen && filteredOptions[activeIndex]) {
                event.preventDefault();
                setDraft({ ...draft, targetCareerId: filteredOptions[activeIndex].id });
                setCareerSearch("");
                setComboOpen(false);
              } else if (event.key === "Escape") {
                setComboOpen(false);
              }
            }}
          />
          {(inputValue || draft.targetCareerId) && (
            <button
              type="button"
              className="target-career-clear"
              aria-label="Xóa lựa chọn"
              onClick={() => {
                setDraft({ ...draft, targetCareerId: null });
                setCareerSearch("");
                setComboOpen(false);
              }}
            >
              ×
            </button>
          )}
          {comboOpen && (
            <ul id={listboxId} role="listbox" className="target-career-listbox">
              {careerOptionsQuery.isFetching && filteredOptions.length === 0 ? (
                <li className="target-career-empty">Đang tìm nghề…</li>
              ) : filteredOptions.length === 0 ? (
                <li className="target-career-empty">Không tìm thấy nghề phù hợp.</li>
              ) : (
                filteredOptions.map((item, idx) => (
                  <li
                    key={item.id}
                    id={`${listboxId}-opt-${item.id}`}
                    role="option"
                    aria-selected={item.id === draft.targetCareerId}
                    className={
                      idx === activeIndex
                        ? "target-career-option is-active"
                        : "target-career-option"
                    }
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      setDraft({ ...draft, targetCareerId: item.id });
                      setCareerSearch("");
                      setComboOpen(false);
                    }}
                  >
                    <span className="target-career-option-title">
                      <HighlightMatch text={item.title} query={careerSearch} />
                    </span>
                    <span className="target-career-option-code">{item.id}</span>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
        {draft.targetCareerId && (
          <div className="target-career-preview">
            <div className="target-career-meta">
              <span className="target-career-code">{draft.targetCareerId}</span>
              <strong>
                {selectedCareer.data
                  ? selectedCareer.data.title
                  : selectedCareer.isFetching
                    ? "Đang tải tên nghề…"
                    : "Mã nghề đã chọn"}
              </strong>
            </div>
            {targetValid && (
              <Link className="target-career-detail-link" to={paths.career(draft.targetCareerId)}>
                Xem chi tiết nghề →
              </Link>
            )}
          </div>
        )}
      </div>
      {targetValid && selectedCareer.isPending ? (
        <p role="status">Đang tải kỹ năng của nghề mục tiêu…</p>
      ) : hasFocus ? (
        <>
          <h3>
            Kỹ năng quan trọng của nghề {selectedCareer.data?.title} ({focusSkills.length})
          </h3>
          <p className="platform-evidence">
            Chỉ cần tự đánh giá các kỹ năng này để xem mức sẵn sàng và tạo lộ trình. Kỹ năng quan trọng nhất ở trước.
          </p>
          <div className="platform-profile-grid">{focusSkills.map(renderSkill)}</div>
        </>
      ) : (
        <p className="platform-evidence">
          Chọn nghề mục tiêu ở trên để chỉ cần tự đánh giá khoảng 8 kỹ năng quan trọng nhất của nghề đó.
        </p>
      )}
      {otherSkills.length > 0 && (
        <>
          <Button onClick={() => setShowOthers((v) => !v)} aria-expanded={showOthers}>
            {showOthers
              ? hasFocus
                ? "Ẩn kỹ năng khác"
                : "Ẩn danh sách kỹ năng"
              : hasFocus
                ? `Đánh giá thêm kỹ năng khác (${otherSkills.length})`
                : `Tự đánh giá tất cả kỹ năng (${otherSkills.length})`}
          </Button>
          {!showOthers && hiddenRated > 0 && (
            <p className="platform-evidence">
              Bạn đã tự đánh giá {hiddenRated} kỹ năng khác; các mức này vẫn được giữ khi lưu.
            </p>
          )}
          {showOthers && <div className="platform-profile-grid">{otherSkills.map(renderSkill)}</div>}
        </>
      )}
      <p className="platform-evidence">
        Phiên bản đã lưu: {saved.revision}. Tuổi, giới tính và địa chỉ không được dùng để xếp hạng nghề.
      </p>
      <Button type="primary" htmlType="submit" disabled={command.isPending || stale}>
        Lưu kỹ năng và mục tiêu
      </Button>
      <CommandState error={command.error} success={command.isSuccess} />
    </form>
  );
}
