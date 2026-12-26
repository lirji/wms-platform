import { Descriptions } from 'antd';
import { StatusChip } from './StatusChip';

export function QueryMeta({
  warehouseId,
  warehouseName,
  asOf,
  lagSeconds,
  stale,
  rowCount,
}: {
  warehouseId?: string;
  warehouseName?: string;
  asOf?: string;
  lagSeconds?: string;
  stale?: boolean;
  rowCount?: string;
}) {
  const snapshot = asOf ? new Date(asOf) : undefined;
  const time =
    snapshot && Number.isFinite(snapshot.getTime())
      ? snapshot.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
      : '—';
  return (
    <Descriptions
      size="small"
      bordered
      column={{
        xs: 1,
        sm: 1,
        md: 2,
        lg: 2,
        xl: rowCount !== undefined ? 4 : 3,
        xxl: rowCount !== undefined ? 4 : 3,
      }}
      className="query-meta"
    >
      {warehouseId ? (
        <Descriptions.Item label="当前仓">{warehouseName || warehouseId}</Descriptions.Item>
      ) : null}
      <Descriptions.Item label="数据截至（北京时间）">
        {time} {stale && <StatusChip value="STALE" />}
      </Descriptions.Item>
      <Descriptions.Item label="延迟（秒）">{lagSeconds || '—'}</Descriptions.Item>
      {rowCount !== undefined ? (
        <Descriptions.Item label="行数">{rowCount}</Descriptions.Item>
      ) : null}
    </Descriptions>
  );
}
