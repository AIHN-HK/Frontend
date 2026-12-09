import { formatVietnamDateTime } from '@/shared/format/vietnam-time';
import { Link } from "react-router";
import { paths } from "@/routes/paths";
import { usePlatformQuery } from "../api/platform.api";
import { analyticsSchema, codes } from "../model/contracts";
import { ReadState } from "./PlatformUI";
export function CareerAnalyticsPanel() {
  const result = usePlatformQuery(
    "analytics",
    "/api/v1/career/analytics",
    analyticsSchema,
    true,
  );
  return (
    <section
      className="career-platform"
      aria-label="Nhìn lại các bước đã qua"
    >
      <h2>Nhìn lại các bước đã qua</h2>
      <ReadState
        pending={result.isPending}
        error={result.isError}
        retry={() => void result.refetch()}
      />
      {result.data && (
        <>
          <div className="platform-metrics">
            <p>
              <strong>{result.data.counts.assessments}</strong> bài hoàn thành
            </p>
            <p>
              <strong>{result.data.counts.runs}</strong> bản gợi ý đã tạo
            </p>
            <p>
              <strong>{result.data.counts.chats}</strong> phiên tư vấn
            </p>
          </div>
          <Link to={paths.recommendations}>Xem nghề phù hợp</Link>
          <Link to={paths.roadmap}>Xem kỹ năng và lộ trình</Link>
          <h3>RIASEC qua các lần làm</h3>
          <p>
            Tỷ lệ câu Có được tính theo bộ câu hỏi của từng lần làm. Hiển thị tối đa {result.data.timelineLimit} lần gần nhất. Điểm thay đổi không có nghĩa bạn tốt hơn hay kém đi.
          </p>
          {!result.data.timeline.length ? (
            <p>Chưa có kết quả hoàn thành.</p>
          ) : (
            <div className="platform-table-wrap">
              <table className="platform-table">
                <thead>
                  <tr>
                    <th>Lần làm</th>
                    {codes.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.data.timeline.map((t) => (
                    <tr key={t.attemptId}>
                      <td>
                        <Link to={paths.assessmentResult(t.attemptId)}>
                          {t.attemptNumber ? `Lần ${t.attemptNumber}` : `#${t.attemptId}`}
                        </Link>
                        <br />
                        {formatVietnamDateTime(t.finishAt)}
                      </td>
                      {codes.map((c) => (
                        <td key={c}>
                          {t.normalized
                            ? `${t.normalized[c].toFixed(1)}%`
                            : "Chưa chuẩn hóa"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {result.data.delta ? (
            <p>
              Chênh lệch hai lần gần nhất (điểm phần trăm):{" "}
              {codes
                .map(
                  (c) =>
                    `${c}: ${result.data.delta![c] > 0 ? "+" : ""}${result.data.delta![c].toFixed(1)}`,
                )
                .join(" · ")}
            </p>
          ) : (
            <p>
              Cần hai lần làm có bản ghi Có/Không hợp lệ để so sánh.
            </p>
          )}
          <h3>Tiến độ mục tiêu</h3>
          {result.data.goals.length ? (
            result.data.goals.map((g) => (
              <p key={g.id}>
                {g.title}: {g.completed}/{g.total} nhiệm vụ
              </p>
            ))
          ) : (
            <p>Bạn chưa chọn mục tiêu.</p>
          )}
        </>
      )}
    </section>
  );
}
