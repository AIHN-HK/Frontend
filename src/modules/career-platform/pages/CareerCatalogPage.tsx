import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Button, Input } from "antd";
import { usePlatformQuery } from "../api/platform.api";
import { catalogSchema, codes, hasOnetSource } from "../model/contracts";
import { PlatformFrame, SourceNote } from "../components/PlatformUI";
import { CareerCover } from '../components/CareerCover';
import { SpotlightCard } from "@/shared/ui/SpotlightCard";
import { LottieIllustration } from '@/shared/ui/lottie/LottieIllustration';
import styles from "./CareerCatalogPage.module.css";

const GROUP_META = [
  { code: "R", label: "Thực tế", color: "var(--r)" },
  { code: "I", label: "Nghiên cứu", color: "var(--i)" },
  { code: "A", label: "Nghệ thuật", color: "var(--a)" },
  { code: "S", label: "Xã hội", color: "var(--s)" },
  { code: "E", label: "Quản lý", color: "var(--e)" },
  { code: "C", label: "Nghiệp vụ", color: "var(--c)" },
] as const;

function PaginationJump({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}) {
  const [value, setValue] = useState(String(currentPage));

  const commit = () => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || value.trim() === "") {
      setValue(String(currentPage));
      return;
    }
    const target = Math.max(1, Math.min(totalPages, Math.trunc(parsed)));
    setValue(String(target));
    if (target !== currentPage) {
      onPageChange(target);
    }
  };

  return (
    <div className={styles.pageJump}>
      <span>Trang</span>
      <input
        type="number"
        min={1}
        max={totalPages}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
            (e.target as HTMLInputElement).blur();
          }
        }}
        onBlur={commit}
        className={styles.pageInput}
        aria-label="Nhập số trang để chuyển"
        title="Nhập số trang và nhấn Enter để chuyển"
      />
      <span>/ {totalPages}</span>
    </div>
  );
}

function CatalogSearch({
  q,
  code,
  apply,
}: {
  q: string;
  code: string;
  apply(q: string, code: string): void;
}) {
  const [keyword, setKeyword] = useState(q);
  return (
    <div className={styles.filterBlock}>
      <form
        className={styles.search}
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          apply(keyword.trim(), code);
        }}
      >
        <label className={styles.keyword}>
          Tìm nghề theo tên hoặc mô tả
          <Input
            name="q"
            type="search"
            maxLength={120}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: Kiến trúc, Tâm lý, Phần mềm…"
          />
        </label>
        <button type="submit" className={styles.searchBtn}>
          Tìm kiếm
        </button>
      </form>

      <div className={styles.chipBar} role="group" aria-label="Lọc theo nhóm RIASEC">
        <button
          type="button"
          className={`${styles.chip} ${code === "" ? styles.chipActive : ""}`}
          onClick={() => apply(keyword.trim(), "")}
        >
          Tất cả
        </button>
        {GROUP_META.map((item) => (
          <button
            key={item.code}
            type="button"
            className={`${styles.chip} ${code === item.code ? styles.chipActive : ""}`}
            onClick={() => apply(keyword.trim(), code === item.code ? "" : item.code)}
          >
            <span className={styles.chipDot} style={{ background: item.color }} aria-hidden="true" />
            <span>
              {item.code} · {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function CareerCatalogPage() {
  const [params, setParams] = useSearchParams();
  const q = (params.get("q") ?? "").slice(0, 120);
  const rawCode = params.get("code") ?? "";
  const code = codes.some((c) => c === rawCode) ? rawCode : "";
  const value = Number(params.get("page"));
  const page = Number.isSafeInteger(value) && value > 0 && value <= 10000 ? value : 1;
  const query = new URLSearchParams({ q, page: String(page), limit: "12" });
  if (code) query.set("code", code);
  const result = usePlatformQuery("catalog", `/api/v1/careers?${query}`, catalogSchema);
  const change = (next: number) => {
    const out = new URLSearchParams(params);
    out.set("page", String(next));
    setParams(out);
  };
  const data = result.isError ? undefined : result.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  return (
    <PlatformFrame
      title="Tra cứu nghề nghiệp"
      className={styles.page}
      showTitle={false}
      animationKey={data ? query.toString() : "pending"}
    >
      <header className={styles.heroHeader} data-ce-enter="">
        <h1>Tra cứu nghề nghiệp</h1>
        <p>
          Tìm hiểu mô tả công việc và kỹ năng tham khảo từ 923 nghề O*NET, rồi mang nghề bạn quan tâm vào trò chuyện cùng AIHN.
        </p>
      </header>
      <div className={styles.stats} aria-label="Thông tin danh mục">
        <div>
          <strong>{data ? data.total.toLocaleString("vi-VN") : "—"}</strong>
          <span>Nghề tìm thấy</span>
        </div>
        <div>
          <strong>{codes.length}</strong>
          <span>Nhóm RIASEC</span>
        </div>
      </div>
      <CatalogSearch
        key={`${q}:${code}`}
        q={q}
        code={code}
        apply={(keyword, group) => {
          setParams(new URLSearchParams({ q: keyword, code: group, page: "1" }));
        }}
      />
      {result.isPending && <p role="status">Đang tải thông tin nghề…</p>}
      {result.isError && (
        <div className={styles.state} role="alert">
          <p>Chưa tải được thông tin nghề. Kiểm tra mạng rồi thử lại.</p>
          <Button onClick={() => void result.refetch()}>Tải lại</Button>
        </div>
      )}
      {data && (
        <>
          <p className={styles.resultStatus} role="status">
            {data.total.toLocaleString("vi-VN")} nghề có nguồn · Trang {data.page} / {totalPages}
          </p>
          {!data.items.length ? (
            <section className={styles.state}>
              {data.total === 0 && <LottieIllustration kind="empty" />}
              <h2>
                {data.total > 0
                  ? "Trang này không có kết quả"
                  : q || code
                    ? "Chưa tìm thấy nghề theo tiêu chí này"
                    : "Danh mục đang được bổ sung"}
              </h2>
              <p>{data.total > 0 ? "Về trang đầu để xem các nghề hiện có." : "Thử từ khóa khác hoặc mở rộng nhóm RIASEC."}</p>
              <Button onClick={() => (data.total > 0 ? change(1) : setParams({}))}>
                {data.total > 0 ? "Về trang đầu" : "Đặt lại bộ lọc"}
              </Button>
            </section>
          ) : (
            <div className={styles.grid}>
              {data.items.map((career) => (
                <SpotlightCard className={styles.card} key={career.id}>
                  <CareerCover
                    career={career}
                    className={styles.cover}
                    fallback={career.imageUrl ? <p>Chưa tải được ảnh nghề.</p> : null}
                  />
                  <div className={styles.cardTop}>
                    <span className={styles.id}>{career.id}</span>
                    <span className={styles.icon} aria-hidden="true">
                      ↗
                    </span>
                  </div>
                  <h2>
                    <Link to={`/careers/${encodeURIComponent(career.id)}`}>{career.title}</Link>
                  </h2>
                  <p className={styles.description}>
                    {career.description || "Nguồn tham khảo chưa có mô tả."}
                  </p>
                  <div className={styles.cardFooter}>
                    <span>{career.sourceVersion}</span>
                    {career.sourceUrl && (
                      <a
                        href={career.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${hasOnetSource(career) ? "Nguồn O*NET" : "Nguồn"}: ${career.title}`}
                      >
                        {hasOnetSource(career) ? "Nguồn O*NET ↗" : "Xem nguồn"}
                      </a>
                    )}
                  </div>
                  <Link className={styles.detail} to={`/careers/${encodeURIComponent(career.id)}`}>
                    Xem chi tiết <span aria-hidden="true">→</span>
                  </Link>
                </SpotlightCard>
              ))}
            </div>
          )}
          {data.items.length > 0 && (
            <nav className={styles.pagination} aria-label="Phân trang nghề">
              <Button disabled={page <= 1} onClick={() => change(page - 1)}>
                Trang trước
              </Button>
              <PaginationJump key={data.page} currentPage={data.page} totalPages={totalPages} onPageChange={change} />
              <Button disabled={page >= totalPages || page >= 10000} onClick={() => change(page + 1)}>
                Trang sau
              </Button>
            </nav>
          )}
        </>
      )}
      <footer className={styles.source}>
        <SourceNote />
      </footer>
    </PlatformFrame>
  );
}
