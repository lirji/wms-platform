import { useState } from 'react';
import { ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Dropdown, Form, Input, Select, Space, Tooltip } from 'antd';
import { api } from '../../api/client';
import { asOfMeta, recordId } from '../../api/envelope';
import { CommandCard } from '../../shared/command/CommandCard';
import { CommandDrawer } from '../../shared/command/CommandDrawer';
import { DataTable } from '../../shared/ui/DataTable';
import { errorBanner } from '../../shared/ui/errorBanner';
import { PageHead } from '../../shared/ui/PageHead';
import { QueryMeta } from '../../shared/ui/QueryMeta';
import { WmsToolbar } from '../../shared/ui/WmsToolbar';
import { useCatalogList, useCatalogPages } from './useCatalogPages';
import { useWorkspace } from '../../shell/WorkspaceContext';

export function CatalogPage() {
  const { token, warehouseId, warehouseName } = useWorkspace();
  const ready = Boolean(warehouseId && warehouseId !== '_');
  const [tick, setTick] = useState(0);
  const pages = useCatalogPages(warehouseId);
  const sku = useCatalogList(token, 'skus', '/api/wms/v1/skus', tick, pages);
  const location = useCatalogList(
    token,
    'locations',
    ready ? `/api/wms/v1/warehouses/${warehouseId}/locations` : '',
    tick,
    pages,
  );
  const lot = useCatalogList(
    token,
    'lots',
    ready ? `/api/wms/v1/warehouses/${warehouseId}/lots` : '',
    tick,
    pages,
  );
  const meta = sku.payloads[0] ? asOfMeta(sku.payloads[0]) : null;
  const loading = sku.loading || location.loading || lot.loading;
  const error = sku.error || location.error || lot.error;
  const reload = () => setTick((current) => current + 1);

  return (
    <Space orientation="vertical" size={16} style={{ display: 'flex' }}>
      <PageHead
        eyebrow={warehouseName || warehouseId || '未选仓'}
        title="商品 / 库位"
        sub="商品、库位和批次分别翻页，每页最多 20 条。点击标识查看详情。"
        extra={
          <div className="list-toolbar">
            <CommandDrawer
              triggerLabel="创建商品"
              title="创建商品"
              hint="编码即标识。基础单位会写成 1:1 换算。"
              requireScope="masterdata.write"
              resourceType="enterprise"
              disabled={!token}
              onSubmitted={reload}
            >
              <CommandCard
                embedded
                requireScope="masterdata.write"
                resourceType="enterprise"
                title="创建商品"
                hint="数量精度 0–6。序列号商品必须是整数精度。"
                operation={`sku-create:${warehouseId}`}
                submitLabel="创建商品"
                disabled={!token}
                onRun={(key, values) =>
                  api('/api/wms/v1/skus', token, {
                    method: 'POST',
                    idempotencyKey: key,
                    body: {
                      code: values.code,
                      name: values.name,
                      baseUnit: values.baseUnit || 'EA',
                      quantityScale: Number(values.quantityScale || '0'),
                      lotEnabled: values.lotEnabled === 'true',
                      serialEnabled: values.serialEnabled === 'true',
                      expiryEnabled: values.expiryEnabled === 'true',
                      clientOperationId: key,
                    },
                  })
                }
              >
                <Form.Item label="编码" name="code" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item label="名称" name="name" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item label="基础单位" name="baseUnit" initialValue="EA">
                  <Input />
                </Form.Item>
                <Form.Item label="数量精度" name="quantityScale" initialValue="0">
                  <Input inputMode="numeric" />
                </Form.Item>
                <Form.Item label="批次" name="lotEnabled" initialValue="false">
                  <Select
                    options={[
                      { value: 'false', label: '否' },
                      { value: 'true', label: '是' },
                    ]}
                  />
                </Form.Item>
                <Form.Item label="序列号" name="serialEnabled" initialValue="false">
                  <Select
                    options={[
                      { value: 'false', label: '否' },
                      { value: 'true', label: '是' },
                    ]}
                  />
                </Form.Item>
                <Form.Item label="效期" name="expiryEnabled" initialValue="false">
                  <Select
                    options={[
                      { value: 'false', label: '否' },
                      { value: 'true', label: '是' },
                    ]}
                  />
                </Form.Item>
              </CommandCard>
            </CommandDrawer>
            <CommandDrawer
              triggerLabel="创建库位"
              title="创建库位"
              hint="会同时写入 OPEN 门禁。容量与单位必须成对。"
              triggerType="default"
              requireScope="masterdata.write"
              disabled={!token || !ready}
              onSubmitted={reload}
            >
              <CommandCard
                embedded
                requireScope="masterdata.write"
                title="创建库位"
                hint="编码即库位标识。"
                operation={`location-create:${warehouseId}`}
                submitLabel="创建库位"
                disabled={!token || !ready}
                onRun={(key, values) =>
                  api(`/api/wms/v1/warehouses/${warehouseId}/locations`, token, {
                    method: 'POST',
                    idempotencyKey: key,
                    body: {
                      code: values.code,
                      zoneCode: values.zoneCode,
                      locationType: values.locationType,
                      capacityQty: values.capacityQty || undefined,
                      capacityUnit: values.capacityUnit || undefined,
                      clientOperationId: key,
                    },
                  })
                }
              >
                <Form.Item label="编码" name="code" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item label="库区" name="zoneCode" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item label="类型" name="locationType" rules={[{ required: true }]}>
                  <Input placeholder="STORAGE" />
                </Form.Item>
                <Form.Item label="容量" name="capacityQty">
                  <Input inputMode="decimal" />
                </Form.Item>
                <Form.Item label="容量单位" name="capacityUnit">
                  <Input />
                </Form.Item>
              </CommandCard>
            </CommandDrawer>
            <CommandDrawer
              triggerLabel="登记批次"
              title="登记批次"
              hint="无批次商品不要调用。不把空日期写成 00:00 UTC。"
              triggerType="default"
              requireScope="masterdata.write"
              disabled={!token || !ready}
              onSubmitted={reload}
            >
              <CommandCard
                embedded
                requireScope="masterdata.write"
                title="登记批次"
                hint="启用效期时才填生产/失效时刻。"
                operation={`lot-create:${warehouseId}`}
                submitLabel="登记批次"
                disabled={!token || !ready}
                onRun={(key, values) =>
                  api(`/api/wms/v1/warehouses/${warehouseId}/lots`, token, {
                    method: 'POST',
                    idempotencyKey: key,
                    body: {
                      ownerId: values.ownerId,
                      skuId: values.skuId,
                      lotCode: values.lotCode,
                      businessLotKey: values.businessLotKey,
                      producedAt: values.producedAt || undefined,
                      expiresAt: values.expiresAt || undefined,
                      sourceDate: values.sourceDate || undefined,
                      expiryRuleVersion: Number(values.expiryRuleVersion || '0'),
                      clientOperationId: key,
                    },
                  })
                }
              >
                <Form.Item label="货主" name="ownerId" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item label="SKU" name="skuId" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item label="批次编码" name="lotCode" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item label="跨仓批次键" name="businessLotKey" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item label="生产时刻 UTC" name="producedAt">
                  <Input placeholder="可选 ISO-8601" />
                </Form.Item>
                <Form.Item label="失效时刻 UTC" name="expiresAt">
                  <Input placeholder="可选 ISO-8601" />
                </Form.Item>
              </CommandCard>
            </CommandDrawer>
            <Dropdown
              trigger={['click']}
              popupRender={() => (
                <div className="wms-more-menu ant-dropdown-menu">
                  <CommandDrawer
                    triggerLabel="追加单位"
                    title="追加单位"
                    hint="分子分母必须是正整数。不在页面换算发运量。"
                    triggerType="default"
                    requireScope="masterdata.write"
                    resourceType="enterprise"
                    disabled={!token}
                    onSubmitted={reload}
                  >
                    <CommandCard
                      embedded
                      requireScope="masterdata.write"
                      resourceType="enterprise"
                      title="追加单位"
                      hint="写入当前策略版本。"
                      operation={`sku-unit:${warehouseId}`}
                      submitLabel="追加单位"
                      disabled={!token}
                      onRun={(key, values) =>
                        api(`/api/wms/v1/skus/${values.skuId}/units`, token, {
                          method: 'POST',
                          idempotencyKey: key,
                          body: {
                            unitCode: values.unitCode,
                            numerator: values.numerator,
                            denominator: values.denominator,
                            sampleQuantity: values.sampleQuantity || undefined,
                            clientOperationId: key,
                          },
                        })
                      }
                    >
                      <Form.Item label="SKU" name="skuId" rules={[{ required: true }]}>
                        <Input />
                      </Form.Item>
                      <Form.Item label="单位" name="unitCode" rules={[{ required: true }]}>
                        <Input />
                      </Form.Item>
                      <Form.Item label="分子" name="numerator" rules={[{ required: true }]}>
                        <Input inputMode="numeric" />
                      </Form.Item>
                      <Form.Item label="分母" name="denominator" rules={[{ required: true }]}>
                        <Input inputMode="numeric" />
                      </Form.Item>
                      <Form.Item label="样例数量" name="sampleQuantity">
                        <Input inputMode="decimal" />
                      </Form.Item>
                    </CommandCard>
                  </CommandDrawer>
                  <CommandDrawer
                    triggerLabel="查看门禁"
                    title="查看库位门禁"
                    hint="只读。没有公开写门禁接口，不会在页面发明关闭。"
                    triggerType="default"
                    requireScope={['masterdata.read', 'masterdata.write']}
                    disabled={!token || !ready}
                  >
                    <CommandCard
                      embedded
                      requireScope={['masterdata.read', 'masterdata.write']}
                      title="查看门禁"
                      hint="按库位查询当前 gate。"
                      operation={`gate-read:${warehouseId}`}
                      submitLabel="查询门禁"
                      disabled={!token || !ready}
                      onRun={(_key, values) =>
                        api(
                          `/api/wms/v1/warehouses/${warehouseId}/locations/${values.locationId}/gate`,
                          token,
                        )
                      }
                    >
                      <Form.Item label="库位" name="locationId" rules={[{ required: true }]}>
                        <Input />
                      </Form.Item>
                    </CommandCard>
                  </CommandDrawer>
                  <CommandDrawer
                    triggerLabel="创建仓库"
                    title="创建仓库"
                    hint="企业级写入。新仓须获得中央仓权限后才会出现在选仓器。"
                    triggerType="default"
                    requireScope="masterdata.write"
                    resourceType="enterprise"
                    disabled={!token}
                    onSubmitted={reload}
                  >
                    <CommandCard
                      embedded
                      requireScope="masterdata.write"
                      resourceType="enterprise"
                      title="创建仓库"
                      hint="时区必须是 IANA 标识。"
                      operation="warehouse-create"
                      submitLabel="创建仓库"
                      disabled={!token}
                      onRun={(key, values) =>
                        api('/api/wms/v1/warehouses', token, {
                          method: 'POST',
                          idempotencyKey: key,
                          body: {
                            code: values.code,
                            name: values.name,
                            timezone: values.timezone || 'Asia/Shanghai',
                            clientOperationId: key,
                          },
                        })
                      }
                    >
                      <Form.Item label="编码" name="code" rules={[{ required: true }]}>
                        <Input />
                      </Form.Item>
                      <Form.Item label="名称" name="name" rules={[{ required: true }]}>
                        <Input />
                      </Form.Item>
                      <Form.Item label="时区" name="timezone" initialValue="Asia/Shanghai">
                        <Input />
                      </Form.Item>
                    </CommandCard>
                  </CommandDrawer>
                </div>
              )}
            >
              <Button>更多</Button>
            </Dropdown>
            <Tooltip title="刷新">
              <Button icon={<ReloadOutlined />} aria-label="刷新" onClick={reload} />
            </Tooltip>
          </div>
        }
      />
      <QueryMeta
        warehouseId={warehouseId}
        warehouseName={warehouseName}
        asOf={meta?.asOf}
        lagSeconds={meta?.lagSeconds}
        stale={meta?.stale}
        rowCount={
          loading
            ? '读取中'
            : error
              ? '不可用'
              : String(sku.rows.length + location.rows.length + lot.rows.length)
        }
      />

      <Card
        title={
          <WmsToolbar
            title="商品"
            count={sku.loading || sku.error ? undefined : String(sku.rows.length)}
          />
        }
        size="small"
      >
        {sku.error ? errorBanner(sku.error) : null}
        <DataTable
          caption="商品"
          rows={sku.rows}
          {...sku.pager}
          loading={sku.loading}
          emptyText={sku.error ? '商品读取失败' : '当前没有商品'}
          hrefFor={(row) => {
            const id = recordId(row);
            return id
              ? `/w/${warehouseId}/catalog/skus/${encodeURIComponent(id)}${pages.suffix}`
              : undefined;
          }}
          columns={[
            { key: 'id', label: 'SKU', keys: ['id', 'skuId'], kind: 'id', copyKind: 'SKU' },
            { key: 'name', label: '名称', keys: ['name'] },
            { key: 'code', label: '编码', keys: ['code'] },
            { key: 'serial', label: '序列号', keys: ['serialEnabled', 'serial_enabled'] },
            { key: 'lot', label: '批次', keys: ['lotEnabled', 'lot_enabled'] },
            { key: 'expiry', label: '效期', keys: ['expiryEnabled', 'expiry_enabled'] },
            { key: 'scale', label: '精度', keys: ['quantityScale', 'quantity_scale'] },
            { key: 'unit', label: '基础单位', keys: ['baseUnit', 'base_unit'] },
            { key: 'status', label: '状态', keys: ['state', 'status'], kind: 'status' },
          ]}
        />
      </Card>
      <Card
        title={
          <WmsToolbar
            title="库位"
            count={location.loading || location.error ? undefined : String(location.rows.length)}
          />
        }
        size="small"
      >
        {location.error ? errorBanner(location.error) : null}
        <DataTable
          caption="库位"
          rows={location.rows}
          {...location.pager}
          loading={location.loading}
          emptyText={
            location.error ? '库位读取失败' : ready ? `当前仓 ${warehouseId} 没有库位` : '尚未选仓'
          }
          hrefFor={(row) => {
            const id = recordId(row);
            return id
              ? `/w/${warehouseId}/catalog/locations/${encodeURIComponent(id)}${pages.suffix}`
              : undefined;
          }}
          columns={[
            { key: 'id', label: '库位', keys: ['id', 'locationId'], kind: 'id', copyKind: '库位' },
            { key: 'code', label: '编码', keys: ['code'] },
            { key: 'zone', label: '库区', keys: ['zoneCode', 'zone_code'] },
            { key: 'type', label: '类型', keys: ['locationType', 'location_type'] },
            { key: 'status', label: '状态', keys: ['state', 'status'], kind: 'status' },
          ]}
        />
      </Card>
      <Card
        title={
          <WmsToolbar
            title="批次"
            count={lot.loading || lot.error ? undefined : String(lot.rows.length)}
          />
        }
        size="small"
      >
        {lot.error ? errorBanner(lot.error) : null}
        <DataTable
          caption="批次"
          rows={lot.rows}
          {...lot.pager}
          loading={lot.loading}
          emptyText={
            lot.error ? '批次读取失败' : ready ? `当前仓 ${warehouseId} 没有批次` : '尚未选仓'
          }
          hrefFor={(row) => {
            const id = recordId(row);
            return id
              ? `/w/${warehouseId}/catalog/lots/${encodeURIComponent(id)}${pages.suffix}`
              : undefined;
          }}
          columns={[
            { key: 'id', label: '批次', keys: ['id', 'lotId'], kind: 'id', copyKind: '批次' },
            { key: 'code', label: '编码', keys: ['code', 'lotCode', 'lot_code'] },
            { key: 'skuId', label: 'SKU', keys: ['skuId', 'sku_id'], kind: 'id', copyKind: 'SKU' },
            {
              key: 'produced',
              label: '生产',
              keys: ['producedAt', 'produced_at'],
              empty: '未绑定',
            },
            { key: 'expires', label: '失效', keys: ['expiresAt', 'expires_at'], empty: '未绑定' },
          ]}
        />
      </Card>
    </Space>
  );
}
