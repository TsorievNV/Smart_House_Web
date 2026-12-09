"""Compare one filter query and the real catalogue SQL before and after its index."""
import argparse
import asyncio
from pathlib import Path
import re
from statistics import median

from sqlalchemy import text

from api.smart_devices import catalogue_statements
from core.config import settings
from core.current_user import CurrentUser
from db.session import engine
from scripts.seed_indices_demo import verify_demo_database

INDEX = "idx_smart_devices_status_traffic_mean"
SIMPLE_QUERY = """
SELECT id, title, traffic_mean
FROM smart_devices
WHERE status = 'published' AND traffic_mean <= 0.5
ORDER BY id
""".strip()


async def measure(conn, sql, repeats):
    explain = "EXPLAIN (ANALYZE, BUFFERS) " + sql
    await conn.exec_driver_sql(explain)  # warm-up in each state
    plans = []
    for _ in range(repeats):
        result = await conn.exec_driver_sql(explain)
        plans.append("\n".join(result.scalars()))
    return plans


async def run(repeats):
    results = {}
    try:
        async with engine.connect() as conn:
            await conn.exec_driver_sql("ANALYZE smart_devices")
            published = await conn.scalar(text("SELECT count(*) FROM smart_devices WHERE status = 'published'"))
            matches = await conn.scalar(text("SELECT count(*) FROM smart_devices WHERE status = 'published' AND traffic_mean <= 0.5"))
            version = await conn.scalar(text("SHOW server_version"))
            if published <= 100_000 or not 0 < matches < published:
                raise SystemExit("Seed the demonstration database before benchmarking.")
            if await conn.scalar(text("SELECT to_regclass(:index)"), {"index": INDEX}) is None:
                raise SystemExit("Run alembic upgrade head before benchmarking.")
            await conn.commit()

            count, page = catalogue_statements(CurrentUser(), 0.5, 2, 20)
            queries = {"filter": SIMPLE_QUERY, "api_count": count, "api_page": page}
            queries = {name: query if isinstance(query, str) else str(query.compile(
                dialect=conn.dialect, compile_kwargs={"literal_binds": True}
            )) for name, query in queries.items()}
            tx = await conn.begin()
            try:
                await conn.exec_driver_sql("SET LOCAL lock_timeout = '5s'")
                await conn.exec_driver_sql(f"DROP INDEX {INDEX}")
                results["without"] = {name: await measure(conn, sql, repeats) for name, sql in queries.items()}
                await conn.exec_driver_sql(f"CREATE INDEX {INDEX} ON smart_devices (status, traffic_mean)")
                results["with"] = {name: await measure(conn, sql, repeats) for name, sql in queries.items()}
            finally:
                # Restore the migration's original index even if a measurement fails.
                await tx.rollback()
            assert await conn.scalar(text("SELECT to_regclass(:index)"), {"index": INDEX}) is not None
    finally:
        await engine.dispose()
    return queries, results, published, matches, version


def report(output, data):
    queries, results, published, matches, version = data
    output.mkdir(parents=True, exist_ok=True)
    lines = [f"PostgreSQL {version}", f"База {settings.DB_NAME}",
             f"Опубликовано {published}, traffic_mean <= 0.5: {matches}",
             "Один прогрев и медиана запусков для каждого запроса и состояния.", ""]
    for name, sql in queries.items():
        times = {}
        for state, plans_by_query in results.items():
            plans = plans_by_query[name]
            times[state] = median(float(re.search(r"Execution Time: ([\d.]+)", p)[1]) for p in plans)
            sections = [sql, *(f"Замер {i}\n{plan}" for i, plan in enumerate(plans, 1))]
            (output / f"{name}-{state}.txt").write_text("\n\n".join(sections) + "\n", encoding="utf-8")
        lines.append(f"{name}: без индекса {times['without']:.3f} мс, "
                     f"с индексом {times['with']:.3f} мс, отношение {times['without']/times['with']:.2f}")
    plan_used = all(INDEX in plan for plan in results["with"]["filter"])
    lines.append(f"Целевой индекс использован во всех замерах фильтра: {'да' if plan_used else 'нет'}.")
    (output / "summary.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(*lines, sep="\n")
    if not plan_used:
        raise SystemExit("PostgreSQL did not choose the target index for the selective filter.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", required=True)
    parser.add_argument("--repeats", type=int, default=5, choices=range(1, 21), metavar="1..20")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    verify_demo_database(args.database)
    report(args.output, asyncio.run(run(args.repeats)))
