import { useSearchParams } from 'react-router-dom';
import { nextCursorOf, withQuery } from '../../api/envelope';
import { useResource } from '../../shared/useResource';

type Section = 'skus' | 'locations' | 'lots';
const sections: Section[] = ['skus', 'locations', 'lots'];

// 详情只携带当前仓的三个列表游标，不转带其他页面的查询参数。
export function useCatalogPages(warehouseId: string) {
  const [search, setSearch] = useSearchParams();
  const current = new URLSearchParams();
  if (search.get('warehouse') === warehouseId) {
    for (const section of sections) {
      const value = search.get(section);
      if (value) current.set(section, value);
    }
  }
  if (current.size) current.set('warehouse', warehouseId);

  function go(section: Section, cursor?: string) {
    const next = new URLSearchParams(current);
    if (cursor) next.set(section, cursor);
    else next.delete(section);
    next.delete('warehouse');
    if (next.size) next.set('warehouse', warehouseId);
    setSearch(next);
  }

  return { current, go, suffix: current.size ? '?' + current.toString() : '' };
}

export function useCatalogList(
  token: string | undefined,
  section: Section,
  path: string,
  tick: number,
  pages: ReturnType<typeof useCatalogPages>,
) {
  const cursor = pages.current.get(section) || undefined;
  const query = useResource(token, path ? [withQuery(path, { limit: '20', cursor })] : [], tick);
  const next = nextCursorOf(query.payloads[0]);
  const pager =
    path && (cursor || next)
      ? {
          hasCursor: !!cursor && !query.loading,
          nextCursor: !query.loading && next !== cursor ? next : '',
          onFirstPage: () => pages.go(section),
          onNextPage: () => pages.go(section, next),
        }
      : {};
  return { ...query, pager };
}
