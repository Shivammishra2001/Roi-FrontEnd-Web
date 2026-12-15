import { text, filled } from "@/lib/cms";
import "@/public/styles/DiscoveryBlocks.css";

// Strapi `sections.discovery-comparison`: a comparison / stats table.
// `columns` are the headings left to right (strings); each row is its label
// (first column) + one cell per remaining column. `highlightColumn` (1-based)
// marks one column in yellow, e.g. the ROI Mantra column.
export default function DiscoveryComparisonSection({ eyebrow, heading, description, columns, rows, highlightColumn, footnote }) {
    const items = (Array.isArray(rows) ? rows : []).filter((r) => filled(r?.label));
    if (!items.length) return null;

    const heads = (Array.isArray(columns) ? columns : []).map((c) => text(c));
    const width = Math.max(heads.length, ...items.map((r) => 1 + (r.cells?.length ?? 0)));
    const hl = Number.isInteger(highlightColumn) && highlightColumn >= 1 && highlightColumn <= width ? highlightColumn - 1 : -1;
    const cls = (i) => (i === hl ? "dpb-col-hl" : undefined);

    return (
        <section className="dpb-section dpb-comparison-section">
            <div className="srcn-container">
                <div className="dpb-inner">
                    {filled(eyebrow) && (
                        <div className="discovery-how-label">
                            <span className="arr"><i className="fa fa-long-arrow-right" aria-hidden="true"></i></span>
                            {text(eyebrow)}
                        </div>
                    )}
                    <h2 className="dpb-heading">{text(heading)}</h2>
                    {filled(description) && <p className="dpb-lead">{text(description)}</p>}
                    <div className="dpb-table-wrap">
                        <table className="dpb-table">
                            {heads.some(Boolean) && (
                                <thead>
                                    <tr>
                                        {Array.from({ length: width }, (_, i) => (
                                            <th key={i} scope="col" className={cls(i)}>{heads[i] ?? ""}</th>
                                        ))}
                                    </tr>
                                </thead>
                            )}
                            <tbody>
                                {items.map((row, r) => (
                                    <tr key={r}>
                                        <th scope="row" className={cls(0)}>{text(row.label)}</th>
                                        {Array.from({ length: width - 1 }, (_, i) => (
                                            <td key={i} className={cls(i + 1)}>{text(row.cells?.[i])}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {filled(footnote) && <p className="dpb-footnote">{text(footnote)}</p>}
                </div>
            </div>
        </section>
    );
}
