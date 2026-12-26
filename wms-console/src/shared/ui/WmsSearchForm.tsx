import { Button, Card, Input, Space } from 'antd';

/** 列表查询区：已有筛选字段 + 查询 / 重置，不发明新过滤条件。 */
export function WmsSearchForm({
  value,
  applied,
  onChange,
  onSearch,
  onReset,
  placeholder = '筛选已返回字段',
}: {
  value: string;
  applied: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  onReset: () => void;
  placeholder?: string;
}) {
  return (
    <Card size="small" className="wms-search-form">
      <div className="wms-search-form-row">
        <strong>本页筛选</strong>
        <Input
          aria-label="筛选本页显示的字段"
          allowClear
          onClear={onReset}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onPressEnter={(event) => {
            if (!event.nativeEvent.isComposing) onSearch();
          }}
        />
        <Space className="wms-search-form-actions">
          <Button type="primary" onClick={onSearch}>
            查询
          </Button>
          <Button onClick={onReset}>重置</Button>
        </Space>
      </div>
      <div className="wms-filter-info" role="status">
        {applied ? `已应用“${applied}”。` : ''}只匹配当前页显示的字段，翻页后按相同条件筛选。
      </div>
    </Card>
  );
}
