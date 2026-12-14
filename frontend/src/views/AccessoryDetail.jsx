import { useState, useEffect, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Card, Table, Button, Tag, Modal, Tabs } from 'antd'
import { request, showError, showSuccess } from '../api'
import { getStatusLabel, formatDateTime, resolveCpuArchitectureLabel } from '../utils/format'
import { ACCESSORY_CONFIG, ACCESSORY_TYPES } from '../config/accessory'
import AccessoryFormDialog from '../components/AccessoryFormDialog'
import ReduceAccessoryDialog from '../components/ReduceAccessoryDialog'

/** 将配件配置 key 映射为备件大类 type */
const CONFIG_KEY_TO_SPARE_TYPE = {
  cpus: 'cpu',
  memories: 'memory',
  'hard-disks': 'hard-disk',
  'network-cards': 'network-card',
  'hba-cards': 'hba-card',
  'raid-sas-cards': 'raid-sas-card',
  'power-modules': 'power-module',
}

export default function AccessoryDetail() {
  const { id: serverId } = useParams()
  const [server, setServer] = useState(null)
  const [cpuArchitectures, setCpuArchitectures] = useState([])
  const [pageTitle, setPageTitle] = useState('服务器配件详情')
  const [currentType, setCurrentType] = useState('cpus')
  const [accessories, setAccessories] = useState([])
  const [loading, setLoading] = useState(false)
  const [dialogVisible, setDialogVisible] = useState(false)
  const [editingId, setEditingId] = useState(null)

  // 删减配件对话框
  const [reduceVisible, setReduceVisible] = useState(false)
  const [reducingAccessory, setReducingAccessory] = useState(null)

  // 备件出库列表（当前服务器已出库的备件）
  const [spareParts, setSpareParts] = useState([])
  const [sparePartsLoading, setSparePartsLoading] = useState(false)

  // 配件变更记录
  const [changeLogs, setChangeLogs] = useState([])
  const [logsLoading, setLogsLoading] = useState(false)

  const config = useMemo(() => ACCESSORY_CONFIG[currentType], [currentType])

  const statusTagType = (status) => {
    const map = { RUNNING: 'success', STOPPED: 'default', MAINTENANCE: 'warning' }
    return map[status] || 'default'
  }

  const loadServerInfo = async () => {
    try {
      const data = await request(`/api/servers/${serverId}`)
      setServer(data)
      setPageTitle(`${data.serverName} - 配件详情`)
    } catch (e) { showError(e) }
  }

  const loadAccessories = async () => {
    setLoading(true)
    try { setAccessories(await request(`${config.apiPath}?serverId=${serverId}`) || []) }
    catch (e) { showError(e); setAccessories([]) }
    finally { setLoading(false) }
  }

  const loadSpareParts = async () => {
    setSparePartsLoading(true)
    try {
      const spareType = CONFIG_KEY_TO_SPARE_TYPE[currentType]
      if (!spareType) { setSpareParts([]); return }
      const parts = await request(`/api/spare-parts/items/by-server/${serverId}/type/${spareType}`) || []
      setSpareParts(parts)
    } catch (e) {
      showError(e)
      setSpareParts([])
    } finally {
      setSparePartsLoading(false)
    }
  }

  const loadChangeLogs = async () => {
    setLogsLoading(true)
    try {
      const data = await request(`/api/accessory-change-logs?serverId=${serverId}`) || []
      setChangeLogs(data)
    } catch (e) {
      showError(e)
      setChangeLogs([])
    } finally {
      setLogsLoading(false)
    }
  }

  useEffect(() => {
    request('/api/cpu-architectures')
      .then((d) => setCpuArchitectures(d || []))
      .catch((e) => showError(e))
    loadServerInfo()
    loadChangeLogs()
  }, [serverId])

  useEffect(() => {
    loadAccessories()
    loadSpareParts()
  }, [currentType])

  const handleDelete = (id) => {
    Modal.confirm({
      title: '提示', content: '确认移除此配件？',
      onOk: async () => {
        try {
          await request(`${config.apiPath}/${id}`, { method: 'DELETE' })
          showSuccess('移除成功')
          loadAccessories()
          loadChangeLogs()
        } catch (e) { showError(e) }
      }
    })
  }

  const handleReduceClick = (accessory) => {
    setReducingAccessory(accessory)
    setReduceVisible(true)
  }

  const handleReduced = () => {
    loadAccessories()
    loadSpareParts()
    loadChangeLogs()
  }

  const tableColumns = config.columns.map((col) => ({
    title: col.label,
    dataIndex: col.key,
    render: (v) => {
      const field = config.fields.find((f) => f.key === col.key)
      if (col.render) return col.render(v)
      return v ?? '-'
    }
  }))

  tableColumns.push({
    title: '操作', width: 200, fixed: 'right',
    render: (_, row) => (
      <span>
        <Button type="link" onClick={() => { setEditingId(row.id); setDialogVisible(true) }}>编辑</Button>
        <Button type="link" danger onClick={() => handleReduceClick(row)}>删减</Button>
      </span>
    )
  })

  // 备件出库表格列
  const sparePartColumns = [
    { title: '种类', dataIndex: 'categoryName', width: 120 },
    { title: '序列号', dataIndex: 'serialNumber', width: 140 },
    { title: '厂商', dataIndex: 'manufacturer', width: 120 },
    { title: '规格摘要', dataIndex: 'specSummary', ellipsis: true },
    { title: '状态', dataIndex: 'status', width: 80,
      render: (s) => {
        const map = { IN_STOCK: '在库', RESERVED: '预留', OUT: '已出库' }
        const colorMap = { IN_STOCK: 'default', RESERVED: 'warning', OUT: 'success' }
        return <Tag color={colorMap[s] || 'default'}>{map[s] || s}</Tag>
      }
    },
    { title: '来源服务器', dataIndex: 'sourceServerName', width: 130,
      render: (v, row) => v || row.sourceServerSerial || '-'
    },
  ]

  // 变更记录表格列
  const changeLogColumns = [
    { title: '时间', dataIndex: 'createdAt', width: 170,
      render: (v) => formatDateTime(v)
    },
    { title: '配件类型', dataIndex: 'accessoryType', width: 100 },
    { title: '操作', dataIndex: 'operation', width: 80,
      render: (v) => <Tag color={v === 'ADD' ? 'success' : 'error'}>{v === 'ADD' ? '新增' : '删减'}</Tag>
    },
    { title: '详情', dataIndex: 'detail', ellipsis: true },
    { title: '原因', dataIndex: 'reason', width: 150, ellipsis: true, render: (v) => v || '-' },
    { title: '操作人', dataIndex: 'operatorName', width: 100 },
  ]

  const tabItems = ACCESSORY_TYPES.map((type) => ({
    key: type,
    label: ACCESSORY_CONFIG[type].title
  }))

  return (
    <div>
      <header style={{ marginBottom: 20 }}>
        <Link to="/servers" style={{ color: '#1677ff', fontSize: 14 }}>← 返回服务器列表</Link>
        <h1 style={{ margin: '12px 0', fontSize: 24 }}>{pageTitle}</h1>
        {server && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, color: '#606266', fontSize: 14 }}>
            <span>Region：<strong>{server.region || '-'}</strong></span>
            <span>IP：<strong>{server.ipAddress || '-'}</strong></span>
            <span>机架：<strong>{server.rackLocation || '-'}</strong></span>
            <span>型号：<strong>{server.serverModel || '-'}</strong></span>
            <span>CPU架构：<strong>{resolveCpuArchitectureLabel(server.cpuArchitecture, cpuArchitectures)}</strong></span>
            <span>厂商：<strong>{server.manufacturer || '-'}</strong></span>
            <span>
              状态：<Tag color={statusTagType(server.status)}>{getStatusLabel(server.status)}</Tag>
            </span>
          </div>
        )}
      </header>

      <Tabs activeKey={currentType} onChange={(key) => setCurrentType(key)} items={tabItems} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '16px 0' }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>{config.title} 配件</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button type="primary" onClick={() => { setEditingId(null); setDialogVisible(true) }}>+ 新增配件</Button>
          <Button danger onClick={() => {
            const logSection = document.querySelector('[data-section="change-logs"]')
            if (logSection) logSection.scrollIntoView({ behavior: 'smooth' })
          }}>删减配件</Button>
        </div>
      </div>

      <Card>
        <Table dataSource={accessories} columns={tableColumns} rowKey="id" loading={loading} pagination={false} scroll={{ x: 1000 }} size="middle" />
      </Card>

      {/* 备件出库区域 */}
      <Card title={`已出库到该服务器的${config.title}备件`} style={{ marginTop: 24 }}>
        <Table
          dataSource={spareParts}
          columns={sparePartColumns}
          rowKey="id"
          loading={sparePartsLoading}
          pagination={false}
          scroll={{ x: 800 }}
          size="middle"
          locale={{ emptyText: '暂无出库到此服务器的备件' }}
        />
      </Card>

      {/* 配件变更记录 */}
      <Card title="配件变更记录" style={{ marginTop: 24 }} data-section="change-logs">
        <Table
          dataSource={changeLogs}
          columns={changeLogColumns}
          rowKey="id"
          loading={logsLoading}
          pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条` }}
          scroll={{ x: 800 }}
          size="middle"
          locale={{ emptyText: '暂无变更记录' }}
        />
      </Card>

      <AccessoryFormDialog
        open={dialogVisible}
        onClose={() => setDialogVisible(false)}
        config={config}
        serverId={serverId}
        editingId={editingId}
        onSaved={() => { loadAccessories(); loadChangeLogs() }}
      />

      <ReduceAccessoryDialog
        open={reduceVisible}
        onClose={() => setReduceVisible(false)}
        config={config}
        accessory={reducingAccessory}
        serverId={serverId}
        onReduced={handleReduced}
      />
    </div>
  )
}
