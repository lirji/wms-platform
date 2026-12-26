import { Link } from 'react-router-dom';
import { Card, Col, List, Row, Space, Statistic, Typography } from 'antd';
import { asOfMeta, recordId } from '../../api/envelope';
import { DataTable } from '../../shared/ui/DataTable';
import { EmptyState } from '../../shared/ui/EmptyState';
import { errorBanner } from '../../shared/ui/errorBanner';
import { PageHead } from '../../shared/ui/PageHead';
import { QueryMeta } from '../../shared/ui/QueryMeta';
import { StatusBanner } from '../../shared/ui/StatusBanner';
import { countText, useSettledResource } from '../../shared/useSettledResource';
import { canQuery } from '../../auth/can';
import { useWorkspace } from '../../shell/WorkspaceContext';

export function HomePage() {
  const workspace = useWorkspace();
  const { token, warehouseId, warehouseName } = workspace;
  const ready = Boolean(warehouseId && warehouseId !== '_');
  const { buckets, loading } = useSettledResource(
    token,
    ready
      ? [
          '/api/wms/v1/warehouses',
          '/api/wms/v1/skus',
          `/api/wms/v1/warehouses/${warehouseId}/locations`,
          `/api/wms/v1/inventory?warehouseIds=${encodeURIComponent(warehouseId)}`,
          `/api/wms/v1/warehouses/${warehouseId}/inbound-orders`,
          `/api/wms/v1/warehouses/${warehouseId}/outbound-orders`,
          `/api/wms/v1/jobs?warehouseId=${encodeURIComponent(warehouseId)}`,
        ].filter((path) => canQuery(workspace, path))
      : [],
  );
  const by = Object.fromEntries(buckets.map((bucket) => [bucket.path, bucket]));
  const stock = by[`/api/wms/v1/inventory?warehouseIds=${encodeURIComponent(warehouseId)}`];
  const inbound = by[`/api/wms/v1/warehouses/${warehouseId}/inbound-orders`];
  const outbound = by[`/api/wms/v1/warehouses/${warehouseId}/outbound-orders`];
  const jobs = by[`/api/wms/v1/jobs?warehouseId=${encodeURIComponent(warehouseId)}`];
  const counts = {
    warehouses: countText(by['/api/wms/v1/warehouses']),
    skus: countText(by['/api/wms/v1/skus']),
    locations: countText(by[`/api/wms/v1/warehouses/${warehouseId}/locations`]),
    stock: countText(stock),
    inbound: countText(inbound),
    outbound: countText(outbound),
    jobs: countText(jobs),
  };
  const meta = stock?.payload ? asOfMeta(stock.payload) : null;
  const firstError = buckets.find((bucket) => bucket.error)?.error;
  const notes = [
    inbound && !inbound.error && inbound.rows.length === 0
      ? '本仓暂无入库单，收货入口可从 PDA 打开。'
      : '',
    stock && !stock.error && stock.rows.length === 0 ? '本仓暂无库存记录。' : '',
    jobs && !jobs.error && jobs.rows.length === 0 ? '没有正在跟踪的任务运行。' : '',
    meta?.stale ? `库存数据已滞后 ${meta.lagSeconds} 秒，提交前请核对最新库存。` : '',
  ].filter(Boolean);

  return (
    <Space orientation="vertical" size={16} style={{ display: 'flex' }}>
      <PageHead
        eyebrow="作业总览"
        title="仓库工作台"
        sub="入库、出库和任务各显示前 8 条。指标按本次查询返回的记录数统计。"
        extra={
          <QueryMeta
            warehouseId={warehouseId}
            warehouseName={warehouseName}
            asOf={meta?.asOf}
            lagSeconds={meta?.lagSeconds}
            stale={meta?.stale}
          />
        }
      />
      {!ready ? (
        <StatusBanner kind="empty" title="还没有可作业的仓库" detail="请在顶栏选择有权限的仓库。" />
      ) : null}
      {firstError ? errorBanner(firstError) : null}
      <Row className="warehouse-summary" gutter={[12, 12]}>
        {[
          { label: '可访问仓', value: loading ? '…' : counts.warehouses, hint: '当前权限可见' },
          { label: 'SKU', value: loading ? '…' : counts.skus, hint: '企业主数据' },
          { label: '本仓库位', value: loading ? '…' : counts.locations, hint: '当前作业仓' },
          { label: '库存行', value: loading ? '…' : counts.stock, hint: '按记录计数' },
          { label: '入库单', value: loading ? '…' : counts.inbound, hint: '本仓收货单据' },
          { label: '出库单', value: loading ? '…' : counts.outbound, hint: '本仓出库单据' },
        ].map((item) => (
          <Col xs={12} md={8} xl={4} key={item.label}>
            <Card size="small">
              <Statistic title={item.label} value={item.value} />
              <Typography.Text type="secondary">{item.hint}</Typography.Text>
            </Card>
          </Col>
        ))}
      </Row>
      <Row gutter={[12, 12]}>
        <Col xs={24}>
          <Card
            title={
              <>
                本仓入库 <Typography.Text type="secondary">{counts.inbound}</Typography.Text>
              </>
            }
            extra={
              ready && inbound ? <Link to={`/w/${warehouseId}/inbound`}>查看全部入库</Link> : null
            }
          >
            <DataTable
              rows={(inbound?.rows ?? []).slice(0, 8)}
              loading={loading && ready}
              emptyText={
                !ready
                  ? '选仓后查看'
                  : !inbound || inbound.error
                    ? '当前无法查看入库记录'
                    : '本仓暂无入库记录'
              }
              hrefFor={(row) =>
                ready ? `/w/${warehouseId}/inbound/${recordId(row, 'id', 'orderId')}` : undefined
              }
              columns={[
                { key: 'id', label: '单据', keys: ['id', 'orderId'] },
                { key: 'status', label: '状态', keys: ['status', 'state'] },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24}>
          <Card
            title={
              <>
                本仓出库 <Typography.Text type="secondary">{counts.outbound}</Typography.Text>
              </>
            }
            extra={
              ready && outbound ? (
                <Link to={`/w/${warehouseId}/fulfillment`}>查看全部出库</Link>
              ) : null
            }
          >
            <DataTable
              rows={(outbound?.rows ?? []).slice(0, 8)}
              loading={loading && ready}
              emptyText={
                !ready
                  ? '选仓后查看'
                  : !outbound || outbound.error
                    ? '当前无法查看出库记录'
                    : '本仓暂无出库记录'
              }
              hrefFor={(row) => (ready ? `/w/${warehouseId}/outbound/${recordId(row)}` : undefined)}
              columns={[
                { key: 'id', label: '单据', keys: ['id', 'orderId'] },
                { key: 'status', label: '状态', keys: ['status', 'state'] },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24}>
          <Card
            title={
              <>
                本仓任务 <Typography.Text type="secondary">{counts.jobs}</Typography.Text>
              </>
            }
            extra={ready && jobs ? <Link to={`/w/${warehouseId}/jobs`}>查看全部任务</Link> : null}
          >
            <DataTable
              rows={(jobs?.rows ?? []).slice(0, 8)}
              loading={loading && ready}
              emptyText={
                !ready
                  ? '选仓后查看'
                  : !jobs || jobs.error
                    ? '当前无法查看任务记录'
                    : '本仓暂无任务记录'
              }
              hrefFor={(row) => (ready ? `/w/${warehouseId}/jobs/${recordId(row)}` : undefined)}
              columns={[
                { key: 'id', label: '任务', keys: ['id', 'jobId', 'run_key'] },
                { key: 'status', label: '状态', keys: ['state', 'status'] },
              ]}
            />
          </Card>
        </Col>
      </Row>
      <Card title="本仓注意" extra={<Typography.Text type="secondary">当前仓库</Typography.Text>}>
        {loading ? <StatusBanner kind="loading" title="正在汇总本仓只读指标" /> : null}
        {ready && !firstError && !loading && notes.length === 0 ? (
          <EmptyState title="没有需要单独提示的查询异常" detail="可从上方队列打开单据详情。" />
        ) : null}
        {!loading && notes.length > 0 ? (
          <List dataSource={notes} renderItem={(note) => <List.Item>{note}</List.Item>} />
        ) : null}
      </Card>
    </Space>
  );
}
