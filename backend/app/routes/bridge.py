from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from ..services.analytics import require_author
from ..services.duckdb import query

router = APIRouter(prefix='/api', tags=['Bridge Finder'])
MAX_BRIDGE_EDGES = 250_000
Parents = dict[int, tuple[int, int] | None]


class BridgeNode(BaseModel):
    author_id: int
    name: str
    papers: int


class BridgeLink(BaseModel):
    source: int
    target: int
    shared_papers: int
    explanation: str


class BridgeResponse(BaseModel):
    found: bool
    hops: int
    nodes: list[BridgeNode]
    links: list[BridgeLink]
    message: str


def _steps_to_root(parent: Parents, node: int):
    """Yield each edge toward this side's starting author, with its shared paper count."""
    while parent[node] is not None:
        previous, weight = parent[node]
        yield node, previous, weight
        node = previous


def _shortest_bridge(source: int, target: int, max_hops: int) -> list[tuple[int, int, int]]:
    frontiers = [{source}, {target}]
    parents: list[Parents] = [{source: None}, {target: None}]
    remaining = MAX_BRIDGE_EDGES

    # Expanding one complete layer increases the combined search depth by one.
    # The first intersection therefore gives a shortest path, whichever side grew.
    for _ in range(max_hops):
        side = 0 if len(frontiers[0]) <= len(frontiers[1]) else 1
        frontier = frontiers[side]
        if not frontier:
            break
        parent = parents[side]
        # One list parameter: with thousands of separate values DuckDB 2 takes over a minute.
        # Fetch one extra row to detect overflow. Don't cache large intermediate layers.
        edge_rows = query('''WITH frontier AS (SELECT unnest(?::BIGINT[]) AS id)
            SELECT author1_id AS source, author2_id AS target, weight
            FROM author_collaboration
            WHERE author1_id IN (SELECT id FROM frontier) OR author2_id IN (SELECT id FROM frontier)
            ORDER BY weight DESC, author1_id, author2_id
            LIMIT ?''', (tuple(sorted(frontier)), remaining + 1), cache=False)
        if len(edge_rows) > remaining:
            raise HTTPException(422, 'Bridge search limit reached before the search could finish.')
        remaining -= len(edge_rows)
        next_frontier: set[int] = set()
        for edge in edge_rows:
            left, right = edge['source'], edge['target']
            for current, neighbor in ((left, right), (right, left)):
                if current in frontier and neighbor not in parent:
                    parent[neighbor] = (current, edge['weight'])
                    if neighbor in parents[1 - side]:
                        path = [(previous, node, weight)
                                for node, previous, weight in _steps_to_root(parents[0], neighbor)]
                        path.reverse()
                        path.extend(_steps_to_root(parents[1], neighbor))
                        return path
                    next_frontier.add(neighbor)
        frontiers[side] = next_frontier
    return []


@router.get('/bridge', response_model=BridgeResponse)
def find_bridge(
    source: int = Query(ge=1),
    target: int = Query(ge=1),
    max_hops: int = Query(5, ge=1, le=8),
):
    require_author(source)
    require_author(target)

    if source == target:
        author = query('SELECT author_id, name, publication_count AS papers FROM author_stats WHERE author_id = ?', (source,))[0]
        return dict(found=True, hops=0, nodes=[author], links=[], message='Choose two different researchers to find a bridge.')

    path = _shortest_bridge(source, target, max_hops)
    if not path:
        return dict(found=False, hops=0, nodes=[], links=[], message=f'No co-authorship path found within {max_hops} steps.')

    ids = [source] + [right for _, right, _ in path]
    marks = ','.join('?' for _ in ids)
    nodes = query(f'''SELECT author_id, name, publication_count AS papers
        FROM author_stats WHERE author_id IN ({marks})''', tuple(ids))
    node_map = {row['author_id']: row for row in nodes}
    links = []
    for left, right, weight in path:
        links.append(dict(source=left, target=right, shared_papers=weight,
                          explanation=f"{weight} shared publication{'s' if weight != 1 else ''}"))

    return dict(
        found=True,
        hops=len(ids) - 1,
        nodes=[node_map[author_id] for author_id in ids],
        links=links,
        message=f"A {len(ids) - 1}-step co-authorship path connects these researchers."
    )
