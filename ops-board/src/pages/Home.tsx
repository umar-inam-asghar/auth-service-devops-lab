import { Link } from "react-router-dom";
import { openRowCount } from "../lib/excel";
import { loadEgypt, loadMts } from "../lib/storage";
import { BOARD_TZ, todayIso, todayLabel } from "../lib/time";

export function Home() {
  const mts = loadMts();
  const egypt = loadEgypt(todayIso());
  const openMts = mts ? openRowCount(mts.rows, mts.headers) : 0;
  const openEgypt = egypt.items.filter((item) => !item.done).length;

  return (
    <section>
      <p className="lede">
        Coordinator desk for MTS tracking and EgyptTrade daily work. Spreadsheets stay the
        source of truth until a backend exists. Today is {todayLabel()} ({BOARD_TZ}).
      </p>
      <div className="grid cards" style={{ marginTop: 20 }}>
        <article className="panel card">
          <h2>MTS work</h2>
          <p className="count">{openMts}</p>
          <p className="muted">Open rows in the uploaded sheet (not done/closed).</p>
          <p className="note">Upload → view/edit → export .xlsx</p>
          <p style={{ marginTop: 12 }}>
            <Link to="/mts">Open MTS</Link>
          </p>
        </article>
        <article className="panel card">
          <h2>EgyptTrade</h2>
          <p className="count">{openEgypt}</p>
          <p className="muted">Open coordination items for today.</p>
          <p className="note">Daily board in this browser only (localStorage).</p>
          <p style={{ marginTop: 12 }}>
            <Link to="/egypttrade">Open EgyptTrade</Link>
          </p>
        </article>
      </div>
    </section>
  );
}
