import { ActionItem, GraphEdge, GraphNode, LanguageMode, SchemeEvaluationSummary } from "../types/api";
import { getGraphStrings, translateGraphNodeLabel, translateNodeStatus } from "../utils/i18n";

interface DependencyGraphProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  language: LanguageMode;
  schemeSummaries: SchemeEvaluationSummary[];
  actions: ActionItem[];
  onToggleDocument: (docId: string) => void;
}

const NODE_COLORS: Record<string, { fill: string; stroke: string; text: string; badge: string }> = {
  SATISFIED: { fill: "#ECFDF5", stroke: "#047857", text: "#065F46", badge: "bg-[#ECFDF5] border-[#047857] text-[#065F46]" },
  AVAILABLE: { fill: "#ECFDF5", stroke: "#047857", text: "#065F46", badge: "bg-[#ECFDF5] border-[#047857] text-[#065F46]" },
  SELECTED_ACTION: { fill: "#EFF4FF", stroke: "#0041CA", text: "#1E3A8A", badge: "bg-[#EFF4FF] border-[#0041CA] text-[#1E3A8A]" },
  RECOMMENDED: { fill: "#0041CA", stroke: "#0034A3", text: "#FFFFFF", badge: "bg-[#0041CA] border-[#0034A3] text-white" },
  MISSING: { fill: "#FFFBEB", stroke: "#B45309", text: "#92400E", badge: "bg-[#FFFBEB] border-[#B45309] text-[#92400E]" },
  UNSATISFIED: { fill: "#FEF2F2", stroke: "#B42318", text: "#991B1B", badge: "bg-[#FEF2F2] border-[#B42318] text-[#991B1B]" },
  BLOCKED: { fill: "#FEF2F2", stroke: "#B42318", text: "#991B1B", badge: "bg-[#FEF2F2] border-[#B42318] text-[#991B1B]" },
  ALTERNATIVE_SKIPPED: { fill: "#F3F4F6", stroke: "#9CA3AF", text: "#4B5563", badge: "bg-[#F3F4F6] border-[#9CA3AF] text-[#4B5563]" },
};

export function DependencyGraph({
  nodes,
  edges,
  language,
  schemeSummaries,
  actions,
  onToggleDocument,
}: DependencyGraphProps) {
  const g = getGraphStrings(language);
  const nodeMap = new Map<string, GraphNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const maxY = Math.max(360, ...nodes.map((n) => n.y + 80));
  const schemeNodes = nodes.filter((n) => n.kind === "scheme");
  const docNodes = nodes.filter((n) => n.kind === "document");
  const actNodes = nodes.filter((n) => n.kind === "action");

  const labelFor = (n: GraphNode) =>
    translateGraphNodeLabel(n, schemeSummaries, actions, language);

  return (
    <div className="rounded-2xl border border-[#E4E0D5] bg-[#FAF9F6] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-semibold text-[#4B5563]">
        <span>{g.title}</span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#047857]" /> {g.satisfied}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0041CA]" /> {g.action}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B42318]" /> {g.blocked}
          </span>
        </div>
      </div>

      {/* Mobile-friendly responsive stacked graph (< 640px) — zero horizontal clipping */}
      <div className="space-y-4 sm:hidden">
        <div>
          <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            {g.mobileSchemes}
          </p>
          <div className="grid gap-1.5">
            {schemeNodes.map((n) => {
              const p = NODE_COLORS[n.status] || NODE_COLORS.MISSING;
              return (
                <div key={n.id} className={`min-w-0 rounded-xl border px-3 py-2 text-xs font-bold ${p.badge}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 flex-1 break-words">{labelFor(n)}</span>
                    <span className="shrink-0 font-mono text-[10px]">
                      {translateNodeStatus(n.status, language)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            {g.mobileDocs}
          </p>
          <div className="grid gap-1.5">
            {docNodes.map((n) => {
              const p = NODE_COLORS[n.status] || NODE_COLORS.MISSING;
              const docId = String(n.meta.document_id || "");
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => docId && onToggleDocument(docId)}
                  className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold ${p.badge}`}
                >
                  <span className="min-w-0 flex-1 break-words">{labelFor(n)}</span>
                  <span className="shrink-0 font-mono text-[10px]">
                    {translateNodeStatus(n.status, language)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            {g.mobileActions(actNodes.length)}
          </p>
          <div className="grid gap-1.5">
            {actNodes.length === 0 ? (
              <div className="rounded-xl border border-[#047857]/30 bg-[#ECFDF5] px-3 py-2 text-xs font-bold text-[#047857]">
                {g.allSatisfied}
              </div>
            ) : (
              actNodes.map((n) => {
                const p = NODE_COLORS[n.status] || NODE_COLORS.RECOMMENDED;
                return (
                  <div key={n.id} className={`min-w-0 break-words rounded-xl border px-3 py-2 text-xs font-bold ${p.badge}`}>
                    {labelFor(n)}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Desktop interactive SVG graph (>= 640px) */}
      <div className="hidden overflow-x-auto sm:block">
        <svg
          viewBox={`0 0 940 ${maxY}`}
          className="h-auto w-full"
          role="img"
          aria-label="Welfare Dependency Graph connecting schemes, documents, and consolidated actions"
        >
          <text x="145" y="24" textAnchor="middle" className="fill-[#6B7280] text-[11px] font-bold">
            {g.colSchemes}
          </text>
          <text x="485" y="24" textAnchor="middle" className="fill-[#6B7280] text-[11px] font-bold">
            {g.colDocs}
          </text>
          <text x="805" y="24" textAnchor="middle" className="fill-[#6B7280] text-[11px] font-bold">
            {g.colActions}
          </text>

          {edges.map((edge) => {
            const src = nodeMap.get(edge.source);
            const dst = nodeMap.get(edge.target);
            if (!src || !dst) return null;

            const x1 = src.x + 190;
            const y1 = src.y + 26;
            const x2 = dst.x;
            const y2 = dst.y + 26;
            const cx = (x1 + x2) / 2;

            const strokeColor = edge.satisfied
              ? "#047857"
              : edge.active
                ? "#0041CA"
                : "#CBD5E1";

            return (
              <path
                key={edge.id}
                d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                fill="none"
                stroke={strokeColor}
                strokeWidth={edge.active ? 2.6 : 1.5}
                strokeDasharray={edge.relation === "REQUIRES_OR" ? "6 4" : undefined}
                opacity={edge.active ? 0.9 : 0.45}
              />
            );
          })}

          {nodes.map((node) => {
            const palette = NODE_COLORS[node.status] || NODE_COLORS.MISSING;
            const docId = node.kind === "document" ? String(node.meta.document_id || "") : "";
            const clickable = Boolean(docId);

            return (
              <g
                key={node.id}
                onClick={clickable ? () => onToggleDocument(docId) : undefined}
                className={clickable ? "cursor-pointer" : undefined}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={195}
                  height={52}
                  rx={12}
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth={2}
                />
                <text
                  x={node.x + 12}
                  y={node.y + 23}
                  fill={palette.text}
                  className="text-[11px] font-bold"
                >
                  {(() => {
                    const lbl = labelFor(node);
                    return lbl.length > 25 ? lbl.slice(0, 24) + "…" : lbl;
                  })()}
                </text>
                <text
                  x={node.x + 12}
                  y={node.y + 40}
                  fill={palette.text}
                  opacity={0.85}
                  className="font-mono text-[9.5px] font-semibold"
                >
                  {translateNodeStatus(node.status, language)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
